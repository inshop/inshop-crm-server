import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import { checksToRun, needsServices } from '../../scripts/checks/all.mjs';
import { jobBlock } from '../support/workflow.js';

// Every declared check runs in some CI job: either its own step with its exact command, or
// the all.mjs step, which runs the checks that need no services. The checks and the workflow
// are read from the repository, and the cases edit a copy of the workflow text.
const ROOT = resolve(import.meta.dirname, '../..');
const ALL = 'scripts/checks/all.mjs';
const SMOKE_STEP = 'run: node scripts/checks/legacy-smoke.mjs';

interface Check {
  name: string;
  run: string;
}

function unrunChecks(checks: Check[], workflow: string): string[] {
  const commands = new Set(
    [...workflow.matchAll(/^\s*run:\s*(.+?)\s*$/gm)].map((match) => match[1]),
  );
  const viaAll = workflow.includes(ALL)
    ? new Set<string>(checksToRun(checks).map((check: Check) => check.name))
    : new Set<string>();
  return checks
    .filter((check) => !commands.has(check.run) && !viaAll.has(check.name))
    .map((check) => check.name);
}

const config = JSON.parse(readFileSync(resolve(ROOT, '.swarmloop.json'), 'utf8')) as {
  checks: Check[];
};
const checks = config.checks;
const workflow = readFileSync(resolve(ROOT, '.github/workflows/ci.yml'), 'utf8');

describe('the CI jobs run every declared check', () => {
  it('names no check that no CI job runs', () => {
    expect(unrunChecks(checks, workflow)).toStrictEqual([]);
  });

  it('names legacy-smoke when its steps are removed', () => {
    const without = workflow.replaceAll(SMOKE_STEP, '');
    expect(unrunChecks(checks, without)).toStrictEqual(['legacy-smoke']);
  });

  it('names the checks that all.mjs runs when its step is removed', () => {
    const without = workflow.replace(ALL, '');
    const expected = checksToRun(checks).map((check: Check) => check.name);
    expect(unrunChecks(checks, without)).toStrictEqual(expected);
  });

  it('needs the services for legacy-smoke only, and checksToRun leaves out just that one', () => {
    const kept = checksToRun(checks).map((check: Check) => check.name);
    const needing = checks.filter(needsServices).map((check) => check.name);
    expect(needing).toStrictEqual(['legacy-smoke']);
    expect(checks.map((check) => check.name).filter((name) => !kept.includes(name))).toStrictEqual(
      needing,
    );
  });

  it('runs the smoke twice in the legacy job', () => {
    const legacy = jobBlock(workflow, 'legacy');
    expect(legacy.match(/run: node scripts\/checks\/legacy-smoke\.mjs/g)?.length).toBe(2);
  });
});
