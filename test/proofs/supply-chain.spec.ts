import { randomBytes } from 'node:crypto';
import { mkdtemp, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { auditProblems } from '../../scripts/checks/audit.mjs';
import { checkSecrets } from '../../scripts/checks/secrets.mjs';

// The proofs need no network: the audit reports are written here, and the
// secret is planted in a temporary tree.

function report(severity: string, fixAvailable: boolean | object): string {
  return JSON.stringify({
    auditReportVersion: 2,
    vulnerabilities: { 'some-package': { name: 'some-package', severity, fixAvailable } },
    metadata: {},
  });
}

describe('the secrets check', () => {
  let dir: string;

  beforeEach(async () => {
    dir = await mkdtemp(join(tmpdir(), 'supply-'));
  });

  afterEach(async () => {
    await rm(dir, { recursive: true, force: true });
  });

  it('fails a tree that has no lockfile', async () => {
    expect(await checkSecrets(dir)).toContain('package-lock.json is missing');
  });

  it('fails a planted token and passes a tree without one', async () => {
    await writeFile(join(dir, 'package-lock.json'), '{}\n');
    await writeFile(join(dir, 'notes.txt'), 'nothing secret here\n');
    expect(await checkSecrets(dir)).toStrictEqual([]);

    // The password is generated at test time, so no file holds the whole secret.
    const password = randomBytes(12).toString('hex');
    const url = ['postgres://app:', password, '@db.internal:5432/app'].join('');
    await writeFile(join(dir, 'config.txt'), `database = ${url}\n`);

    const problems = await checkSecrets(dir);
    expect(problems.join('\n')).toContain('secretlint found a secret');
  }, 120_000);
});

describe('the dependencies check', () => {
  it('fails a high hole that has a fixed version', () => {
    expect(auditProblems(report('high', true))).toHaveLength(1);
  });

  it('fails a critical hole that has a fixed version', () => {
    expect(
      auditProblems(report('critical', { name: 'some-package', version: '2.0.0' })),
    ).toHaveLength(1);
  });

  it('passes a hole that has no fixed version', () => {
    expect(auditProblems(report('critical', false))).toStrictEqual([]);
  });

  it('passes a moderate hole', () => {
    expect(auditProblems(report('moderate', true))).toStrictEqual([]);
  });

  it('fails when npm gives no answer', () => {
    expect(auditProblems('')).toHaveLength(1);
    expect(auditProblems('{"error":{"code":"ENOTFOUND","summary":"no network"}}')).toHaveLength(1);
  });
});
