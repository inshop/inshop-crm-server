import { randomBytes } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { mkdtemp, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { auditProblems } from '../../scripts/checks/audit.mjs';
import { checkSecrets } from '../../scripts/checks/secrets.mjs';
import { jobBlock, stepsOf } from '../support/workflow.js';

// The proofs need no network: the audit reports are written here, and the
// secret is planted in a temporary tree.
const ROOT = resolve(import.meta.dirname, '../..');
const CI = readFileSync(resolve(ROOT, '.github/workflows/ci.yml'), 'utf8');

function report(severity: string, fixAvailable: boolean | object): string {
  return JSON.stringify({
    auditReportVersion: 2,
    vulnerabilities: { 'some-package': { name: 'some-package', severity, fixAvailable } },
    metadata: {},
  });
}

// Whether the checks job of a workflow runs `npm run audit` in a step with no continue-on-error.
function runsAuditBlocking(workflow: string): boolean {
  const step = stepsOf(jobBlock(workflow, 'checks')).find((text) => text.includes('npm run audit'));
  return step !== undefined && !step.includes('continue-on-error');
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

describe('the audit, which runs in CI', () => {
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

  it('names the error npm gives when it gives no report', () => {
    expect(auditProblems('', 'npm ERR! network request failed')[0]).toContain(
      'npm ERR! network request failed',
    );
    expect(auditProblems('{"error":{"code":"ENOTFOUND","summary":"no network"}}')[0]).toContain(
      'no network',
    );
  });

  it('runs npm run audit in the checks job with no continue-on-error', () => {
    expect(runsAuditBlocking(CI)).toBe(true);
  });

  it('refuses a checks job that runs no audit', () => {
    expect(runsAuditBlocking(CI.replaceAll('npm run audit', 'npm run secrets'))).toBe(false);
  });

  it('refuses an audit step that continues on error', () => {
    const soft = CI.replace(
      '- name: Audit the dependencies on a copy of the checkout',
      '- name: Audit the dependencies on a copy of the checkout\n        continue-on-error: true',
    );
    expect(runsAuditBlocking(soft)).toBe(false);
  });
});
