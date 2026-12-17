// Run after building each package. The argument points to Lancelot's packages/uab directory.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import * as standalone from '../dist/concerto.js';

if (!process.argv[2]) throw new Error('Usage: node scripts/compare-lancelot.mjs <built packages/uab>');
const reference = pathToFileURL(resolve(process.argv[2]) + '/');
const embedded = await import(new URL('dist/concerto.js', reference));
const readJSON = url => JSON.parse(readFileSync(url, 'utf8'));
const risks = readJSON(new URL('../data/action-risk.json', import.meta.url));
assert.deepEqual(risks, readJSON(new URL('data/action-risk.json', reference)));
const methods = standalone.getConcertoMethodInventory();
assert.deepEqual(methods, embedded.getConcertoMethodInventory());

const actions = [...risks.read_only, ...risks.mutating, ...risks.destructive, 'describe'];
const routes = methods.filter(method => method.role === 'connection').map(method => method.id);
const contexts = [
  {},
  { runtime: { mode: 'desktop', hasDesktop: true, visionAvailable: true, connectionHealthy: true } },
  { runtime: { mode: 'server', needsBridge: true, visionAvailable: false, healthFailures: 2,
    connectionHealthy: false, reconnectAttempts: 1 }, weights: { cost: 3 } },
];
let checked = 0;
for (const route of routes) {
  const fallbacks = ['win-uia', 'vision'].filter(id => id !== route);
  for (const action of actions) {
    for (const context of contexts) {
      const args = [route, action, fallbacks, context];
      const expected = embedded.planOperation(...args);
      assert.deepEqual(standalone.planOperation(...args), expected, JSON.stringify(args));
      checked++;
    }
  }
}
console.log('Risk manifest and method inventory match.');
console.log(`${checked} matching plans (${routes.length} routes × ${actions.length} operations × ${contexts.length} contexts).`);
