import { copyFileSync, mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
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

  it('ends a server that exits at once, naming its exit code and the end of its errors', async () => {
    const entry = resolve(FIXTURES, 'exits-at-once.mjs');
    const started = Date.now();
    const problems = await checkSmoke(entry, DOCKERFILE);
    expect(Date.now() - started).toBeLessThan(15_000);
    expect(problems).toHaveLength(1);
    const [problem] = problems;
    expect(problem).toContain('the server does not answer');
    expect(problem).toContain('exit code 3');
    expect(problem).toContain('fatal-marker-9b3e');
    expect(problem).toContain('to see all of it');
    expect(problem).toContain(`node ${entry}`);
    expect(problem).not.toContain('plain-stdout-marker');
    expect(problem).not.toContain('SIGTERM');
  });

  it('ends the errors check of a server that exits at once quickly, with its exit code', async () => {
    const started = Date.now();
    const problems = await checkErrors(resolve(FIXTURES, 'exits-at-once.mjs'));
    expect(Date.now() - started).toBeLessThan(15_000);
    expect(problems).toHaveLength(1);
    expect(problems[0]).toContain('the server does not answer');
    expect(problems[0]).toContain('exit code 3');
  });

  it('names the signal that ends a server', async () => {
    const problems = await checkSmoke(resolve(FIXTURES, 'killed-at-once.mjs'), DOCKERFILE);
    expect(problems).toHaveLength(1);
    expect(problems[0]).toContain('signal SIGKILL');
    expect(problems[0]).toContain('killed-stdout-marker-2f8d');
    expect(problems[0]).not.toContain('to see all of it');
  });

  it('starts a server again on another port when its port was taken', async () => {
    const dir = mkdtempSync(join(tmpdir(), 'port-taken-'));
    try {
      const entry = join(dir, 'port-taken-once.mjs');
      copyFileSync(resolve(FIXTURES, 'port-taken-once.mjs'), entry);
      const problems = await checkErrors(entry);
      expect(problems.join('\n')).not.toContain('does not answer');
      expect(problems.join('\n')).toContain('health answers 200');
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  });

  it('keeps how an earlier start ended when the last start is cut off by the deadline', async () => {
    const dir = mkdtempSync(join(tmpdir(), 'port-taken-hangs-'));
    try {
      const entry = join(dir, 'port-taken-then-hangs.mjs');
      copyFileSync(resolve(FIXTURES, 'port-taken-then-hangs.mjs'), entry);
      const problems = await checkErrors(entry);
      expect(problems).toHaveLength(1);
      expect(problems[0]).toContain('the server does not answer');
      expect(problems[0]).toContain('exit code 1');
      expect(problems[0]).toContain('EADDRINUSE');
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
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
