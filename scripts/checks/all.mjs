import { spawnSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { runIfMain } from './cli.mjs';

// Runs every check declared in .swarmloop.json, in order, and fails when one fails.
// CI runs it, so the list of checks is written only once. A check needs the services unless its
// entry says `"services": []`; those checks are left out, and CI runs them in the jobs that have
// the services up.
const ROOT = resolve(import.meta.dirname, '../..');

// Whether a check needs the services: an entry needs them unless it says `"services": []`.
/**
 * @param {{ name: string, services?: string[] }} check
 * @returns {boolean}
 */
export function needsServices(check) {
  return check.services?.length !== 0;
}

// The checks this script runs: those that need no services.
/**
 * @param {{ name: string, run: string, services?: string[] }[]} checks
 * @returns {{ name: string, run: string, services?: string[] }[]}
 */
export function checksToRun(checks) {
  return checks.filter((check) => !needsServices(check));
}

function runChecks(checks) {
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
}

runIfMain(import.meta.url, () => {
  const { checks } = JSON.parse(readFileSync(resolve(ROOT, '.swarmloop.json'), 'utf8'));
  const left = checks.filter(needsServices).map((check) => check.name);
  if (left.length > 0) {
    process.stdout.write(`left out, they need the services: ${left.join(', ')}\n`);
  }
  runChecks(checksToRun(checks));
});
