import { spawnSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { runIfMain } from './cli.mjs';

// Runs every check declared in .swarmloop.json, in order, and fails when one fails.
// CI runs it, so the list of checks is written only once. A check that needs the services
// is left out: the checks of the legacy services are named `legacy-*`, and CI runs them in the
// job that has the services up.
const ROOT = resolve(import.meta.dirname, '../..');

// Whether a check needs the services, by its name.
/**
 * @param {{ name: string }} check
 * @returns {boolean}
 */
export function needsServices(check) {
  return check.name.startsWith('legacy-');
}

// The checks this script runs: those that need no services.
/**
 * @param {{ name: string, run: string }[]} checks
 * @returns {{ name: string, run: string }[]}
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
