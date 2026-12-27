import { spawnSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';

// Runs every check declared in .swarmloop.json, in order, and fails when one fails.
// CI runs it, so the list of checks is written only once.
const ROOT = resolve(import.meta.dirname, '../..');
const { checks } = JSON.parse(readFileSync(resolve(ROOT, '.swarmloop.json'), 'utf8'));

const failed = [];
for (const check of checks) {
  process.stdout.write(`\n== ${check.name}: ${check.run}\n`);
  const result = spawnSync('/bin/sh', ['-c', check.run], { cwd: ROOT, stdio: 'inherit' });
  if (result.status !== 0) {
    failed.push(check);
  }
}

if (failed.length > 0) {
  process.stderr.write(`failed checks: ${failed.map((check) => check.name).join(', ')}\n`);
  process.exitCode = 1;
}
