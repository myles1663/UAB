#!/usr/bin/env node
import { execFileSync, execSync } from 'node:child_process';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');

function run(command, args, cwd = root) {
  console.log(`$ ${[command, ...args].join(' ')}`);
  try {
    const output = process.platform === 'win32' && command === 'npm'
      ? execSync([command, ...args].join(' '), {
          cwd,
          encoding: 'utf8',
          stdio: ['ignore', 'pipe', 'pipe'],
          windowsHide: true,
        })
      : execFileSync(command, args, {
          cwd,
          encoding: 'utf8',
          stdio: ['ignore', 'pipe', 'pipe'],
          windowsHide: true,
        });
    process.stdout.write(output);
    if (!output.endsWith('\n')) process.stdout.write('\n');
    return output;
  } catch (error) {
    const output = `${error.stdout || ''}${error.stderr || ''}`;
    process.stdout.write(output);
    throw error;
  }
}

function gitValue(args) {
  try {
    return execFileSync('git', args, {
      cwd: root,
      encoding: 'utf8',
      stdio: ['ignore', 'pipe', 'ignore'],
      windowsHide: true,
    }).trim();
  } catch {
    return '';
  }
}


function parseNodeSummary(output) {
  const summary = {};
  const fields = [
    ['tests', 'tests'],
    ['pass', 'passed'],
    ['fail', 'failed'],
    ['cancelled', 'cancelled'],
    ['skipped', 'skipped'],
    ['todo', 'todo'],
  ];

  for (const [source, target] of fields) {
    const matches = [...output.matchAll(new RegExp(`^\\s*(?:[^\\w\\s]\\s*)?${source}\\s+(\\d+)\\s*$`, 'gmu'))];
    if (matches.length) summary[target] = Number(matches.at(-1)[1]);
  }

  const durationMatches = [...output.matchAll(/^\s*(?:[^\w\s]\s*)?duration_ms\s+([0-9.]+)\s*$/gmu)];
  if (durationMatches.length) summary.duration_ms = Math.round(Number(durationMatches.at(-1)[1]));

  const build = output.match(/Verified\s+(\d+)\s+required outputs across\s+(\d+)\s+dist entries/);
  if (build) {
    summary.build_required_outputs = Number(build[1]);
    summary.dist_entries = Number(build[2]);
  }

  if (typeof summary.tests !== 'number' || typeof summary.passed !== 'number') {
    throw new Error('Could not parse Node test summary.');
  }
  return summary;
}

function countTestFiles() {
  const output = run('git', ['ls-files', 'tests/*.test.mjs']);
  return output.trim() ? output.trim().split(/\r?\n/).length : 0;
}

function parseArgs() {
  const args = process.argv.slice(2);
  const outputIndex = args.indexOf('--output');
  return {
    output: outputIndex === -1 ? 'docs/test-metrics.json' : args[outputIndex + 1],
  };
}

const args = parseArgs();
const packageJson = JSON.parse(readFileSync(resolve(root, 'package.json'), 'utf8'));
const testOutput = run('npm', ['test']);
const node = parseNodeSummary(testOutput);
const testFiles = countTestFiles();

const metrics = {
  schema_version: 1,
  project: 'uab',
  generated_at: new Date().toISOString().replace(/\.\d{3}Z$/, 'Z'),
  branch: gitValue(['rev-parse', '--abbrev-ref', 'HEAD']),
  commit: gitValue(['rev-parse', '--short', 'HEAD']),
  version: packageJson.version,
  metrics: {
    node: {
      ...node,
      test_files: testFiles,
      command: 'npm test',
      status: node.failed === 0 ? 'passed' : 'failed',
    },
    totals: {
      passing_tests: node.passed,
      tracked_tests: node.tests,
      test_files: testFiles,
    },
  },
  display: {
    headline_tests: node.passed,
    headline_label: 'Tests passing',
    test_files: testFiles,
    dist_entries: node.dist_entries ?? null,
  },
};

const outputPath = resolve(root, args.output);
mkdirSync(dirname(outputPath), { recursive: true });
writeFileSync(outputPath, `${JSON.stringify(metrics, null, 2)}\n`);
console.log(`Wrote ${outputPath}`);
