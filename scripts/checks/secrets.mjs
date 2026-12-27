import { execFile } from 'node:child_process';
import { existsSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { promisify } from 'node:util';
import { finish, runIfMain } from './cli.mjs';

const run = promisify(execFile);
const SECRETLINT = resolve(import.meta.dirname, '../../node_modules/.bin/secretlint');
const CONFIG = resolve(import.meta.dirname, '../../.secretlintrc.json');

// Fails when the lockfile is missing, and when secretlint finds a secret in the tree.
export async function checkSecrets(root) {
  const problems = [];
  if (!existsSync(join(root, 'package-lock.json'))) {
    problems.push('package-lock.json is missing');
  }
  try {
    await run(SECRETLINT, ['--secretlintrc', CONFIG, '**/*'], { cwd: root });
  } catch (error) {
    const output = `${error.stdout ?? ''}${error.stderr ?? ''}`.trim();
    problems.push(`secretlint found a secret${output === '' ? '' : `: ${output}`}`);
  }
  return problems;
}

runIfMain(import.meta.url, async () => {
  finish('secrets', await checkSecrets(process.argv[2] ?? '.'));
});
