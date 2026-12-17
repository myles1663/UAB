import test from 'node:test';
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { once } from 'node:events';
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { createServer } from 'node:http';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createInterface } from 'node:readline';

// Signed using Lancelot's Python json.dumps(sort_keys=True, separators=(',', ':')).
const grant = JSON.parse(readFileSync(new URL('./fixtures/python-window-grant.json', import.meta.url)));

test('loopback daemon checks a Python grant, performs one direct action and denies replay', { timeout: 10000 }, async t => {
  const cwd = mkdtempSync(join(tmpdir(), 'uab-rpc-'));
  t.after(() => rmSync(cwd, { recursive: true, force: true }));
  const actions = [];
  const stub = createServer(async (req, res) => {
    const chunks = [];
    for await (const chunk of req) chunks.push(chunk);
    if (req.url === '/act') actions.push(JSON.parse(Buffer.concat(chunks).toString()));
    res.end(req.url === '/enumerate' ? '[]' : '{"success":true}');
  });
  stub.listen(0, '127.0.0.1');
  await once(stub, 'listening');
  t.after(() => stub.close());
  const dir = join(cwd, 'data', 'uab-profiles');
  mkdirSync(dir, { recursive: true });
  const profile = {
    executable: 'test.exe', path: 'test.exe', name: grant.app_name, pid: grant.app_pid,
    framework: 'unknown', confidence: 1,
    connectionInfo: { directApi: { baseUrl: `http://127.0.0.1:${stub.address().port}` } },
  };
  writeFileSync(join(dir, 'registry.json'), JSON.stringify({ version: 1, apps: { 'test.exe': profile } }));
  const bin = fileURLToPath(new URL('../dist/daemon.js', import.meta.url));
  const child = spawn(process.execPath, [bin, '--port', '0'], {
    cwd, env: { ...process.env, UAB_LOG_LEVEL: 'info', UAB_AUTHORITY_GRANT_SECRET: 'test-only',
      UAB_ENABLE_EXTENSION_BRIDGE: '0' }, stdio: ['ignore', 'pipe', 'inherit'],
  });
  t.after(() => { child.kill(); });
  const lines = createInterface({ input: child.stdout });
  let url;
  for await (const line of lines) {
    if (line.includes('uab_daemon_listening')) {
      url = JSON.parse(line.slice(line.indexOf('{'))).url;
      break;
    }
  }
  assert.match(url, /^http:\/\/127\.0\.0\.1:\d+$/);
  assert.equal((await (await fetch(url + '/health')).json()).running, true);
  const rpc = async (method, params) => {
    const response = await fetch(url, {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ jsonrpc: '2.0', method, params, id: 1 }),
    });
    const payload = await response.json();
    assert.equal(payload.error, undefined, JSON.stringify(payload.error));
    return payload.result;
  };
  const params = { pid: profile.pid, x: 10, y: 20 };
  assert.match((await rpc('moveWindow', params)).error, /grant required/);
  params.uabAuthorityGrant = grant;
  assert.equal((await rpc('moveWindow', params)).success, true);
  assert.match((await rpc('moveWindow', params)).error, /replayed_nonce/);
  assert.deepEqual(actions.map(a => [a.action, a.params.x, a.params.y]), [['move', 10, 20]]);
});
