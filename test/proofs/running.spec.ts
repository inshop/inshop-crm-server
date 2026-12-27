import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import { checkErrors } from '../../scripts/checks/errors.mjs';
import { checkDockerfile, checkSmoke } from '../../scripts/checks/smoke.mjs';

// The running checks take a server entry and a Dockerfile, so a proof points them at
// fixtures that break one rule each. Both checks pass on the built app in the checks run.
const ROOT = resolve(import.meta.dirname, '../..');
const FIXTURES = resolve(import.meta.dirname, 'fixtures');
const DOCKERFILE = resolve(ROOT, 'Dockerfile');

describe('the running checks refuse a bad server', { timeout: 120_000 }, () => {
  it('refuses a server with no health answer', async () => {
    const problems = await checkSmoke(resolve(FIXTURES, 'no-health.mjs'), DOCKERFILE);
    expect(problems.join('\n')).toContain('health answers 404');
  });

  it('refuses a server that ignores SIGTERM', async () => {
    const problems = await checkSmoke(resolve(FIXTURES, 'ignores-sigterm.mjs'), DOCKERFILE);
    expect(problems.join('\n')).toContain('does not stop on SIGTERM');
  });

  it('refuses a failed start that writes a plain stack', async () => {
    const problems = await checkSmoke(resolve(FIXTURES, 'plain-start-failure.mjs'), DOCKERFILE);
    expect(problems.join('\n')).toContain('a bad PORT start writes a line that is not JSON');
  });

  it('refuses a failed start that writes a JSON line with a stack', async () => {
    const problems = await checkSmoke(resolve(FIXTURES, 'stack-start-failure.mjs'), DOCKERFILE);
    expect(problems.join('\n')).toContain('a bad PORT start writes a stack');
  });

  it('refuses a server that leaks a stack', async () => {
    const problems = await checkErrors(resolve(FIXTURES, 'leaking-stack.mjs'));
    expect(problems.join('\n')).toContain('the answer has a stack');
  });

  it('refuses a Dockerfile without a non-root USER', () => {
    expect(
      checkDockerfile('FROM node:26-bookworm-slim\nCMD ["node", "dist/main.js"]\n'),
    ).toHaveLength(1);
  });

  it('passes the Dockerfile that sets a non-root USER', () => {
    expect(checkDockerfile(readFileSync(DOCKERFILE, 'utf8'))).toStrictEqual([]);
  });
});
