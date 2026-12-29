import { readdirSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import { checksToRun, needsServices } from '../../scripts/checks/all.mjs';
import { jobBlock } from '../support/workflow.js';

// Every declared check runs in some CI job: either its own step with its exact command, or
// the all.mjs step, which runs the checks that need no services. The checks and the workflow
// are read from the repository, and the cases edit a copy of the workflow text.
const ROOT = resolve(import.meta.dirname, '../..');
const ALL = 'scripts/checks/all.mjs';
const SMOKE_STEP = 'run: npm run legacy-smoke';
const MATRIX_AREA = '${{ matrix.area }}';
const AREAS = [
  'dictionaries',
  'accounts',
  'clients',
  'portal',
  'work',
  'documents',
  'activity',
  'platform',
];
const SERVICES = ['legacy-db', 'legacy-php', 'legacy-web', 'legacy-mail'];
// The files that define the old system and the script that proves it, with what the script imports.
const LEGACY_SMOKE_PATHS = [
  'compose.yaml',
  'test/parity/legacy/',
  'legacy-pins.json',
  '.swarmloop.json',
  '.swarmloop/Dockerfile',
  'package.json',
  'scripts/checks/legacy-smoke.mjs',
  'scripts/checks/cli.mjs',
  'scripts/checks/server.mjs',
  'test/parity/clock.mjs',
  'test/parity/http.mjs',
  'test/parity/services.mjs',
  'test/parity/settings.mjs',
  'test/parity/snapshot.mjs',
  'test/parity/snapshot.sql',
  'test/parity/harness/mail.mjs',
];

interface Check {
  name: string;
  run: string;
  cores?: number;
  services?: string[];
  paths?: string[];
}

// The names of the jobs: the lines of two spaces and a name, under `jobs:`.
function jobNames(workflow: string): string[] {
  const jobs = workflow.split('\njobs:\n')[1] ?? '';
  return [...jobs.matchAll(/^ {2}([\w-]+):\s*$/gm)].map((match) => match[1]);
}

// The values of a job's `area:` matrix; a job with no matrix has none.
function matrixAreas(block: string): string[] {
  const list = /^\s*area:\s*\[([^\]]*)\]/m.exec(block)?.[1];
  return list === undefined ? [] : list.split(',').map((area) => area.trim());
}

// The run commands of every job. In a job with a matrix, each run line is read once per value,
// with `${{ matrix.area }}` expanded; the other lines stay as they are written.
function runCommands(workflow: string): Set<string> {
  const commands = new Set<string>();
  for (const job of jobNames(workflow)) {
    const block = jobBlock(workflow, job);
    const areas = matrixAreas(block);
    for (const match of block.matchAll(/^\s*run:\s*(.+?)\s*$/gm)) {
      const command = match[1];
      const variants =
        areas.length === 0 ? [command] : areas.map((area) => command.replaceAll(MATRIX_AREA, area));
      for (const variant of variants) {
        commands.add(variant);
      }
    }
  }
  return commands;
}

function unrunChecks(checks: Check[], workflow: string): string[] {
  const commands = runCommands(workflow);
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

function parityEntry(area: string): Check | undefined {
  return checks.find((check) => check.name === `parity-${area}`);
}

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

  it('names the parity check of an area that the matrix drops', () => {
    const without = workflow.replace('dictionaries, ', '');
    expect(unrunChecks(checks, without)).toStrictEqual(['parity-dictionaries']);
  });

  it('needs the services for legacy-smoke and the eight parity checks, and checksToRun leaves out just those', () => {
    const kept = checksToRun(checks).map((check: Check) => check.name);
    const needing = checks.filter(needsServices).map((check) => check.name);
    expect(needing).toStrictEqual(['legacy-smoke', ...AREAS.map((area) => `parity-${area}`)]);
    expect(checks.map((check) => check.name).filter((name) => !kept.includes(name))).toStrictEqual(
      needing,
    );
  });

  it('runs the smoke twice in the legacy job', () => {
    const legacy = jobBlock(workflow, 'legacy');
    expect(legacy.match(/run: npm run legacy-smoke$/gm)?.length).toBe(2);
  });
});

describe('needsServices', () => {
  it('needs the services of an entry with no services key', () => {
    expect(needsServices({ name: 'legacy-entry' })).toBe(true);
  });

  it('needs the services of an entry with a non-empty list', () => {
    expect(needsServices({ name: 'legacy-entry', services: ['legacy-db'] })).toBe(true);
  });

  it('needs none for an entry with an empty list', () => {
    expect(needsServices({ name: 'legacy-entry', services: [] })).toBe(false);
  });
});

describe('the legacy-smoke check', () => {
  it('lists every file that defines the old system and the script, so none of them can drop out of its paths', () => {
    const entry = checks.find((check) => check.name === 'legacy-smoke');
    expect(entry?.paths).toEqual(expect.arrayContaining(LEGACY_SMOKE_PATHS));
  });
});

describe('the parity checks', () => {
  it('runs one area each, on two cores, with the four old-API services', () => {
    for (const area of AREAS) {
      expect(parityEntry(area)).toMatchObject({
        run: `npm run parity -- --dir test/parity/${area}`,
        cores: 2,
        services: SERVICES,
        artifacts: 'coverage/parity-report/',
      });
    }
  });

  it('lists the area folder, its docs, the shared parts and each file of the suite folder', () => {
    const files = readdirSync(resolve(ROOT, 'test/parity'), { withFileTypes: true })
      .filter((entry) => entry.isFile())
      .map((entry) => `test/parity/${entry.name}`);
    for (const area of AREAS) {
      const docs =
        area === 'platform' ? ['docs/parity/', 'docs/PARITY.md'] : [`docs/parity/${area}.md`];
      const expected = [
        `test/parity/${area}/`,
        ...docs,
        'src/shared/',
        `src/modules/${area}/`,
        'test/parity/harness/',
        'test/parity/legacy/',
        ...files,
      ];
      expect([...(parityEntry(area)?.paths ?? [])].sort()).toStrictEqual([...expected].sort());
    }
  });

  it('starts each area on a target marker that reads legacy or new', () => {
    for (const area of AREAS) {
      const target = readFileSync(resolve(ROOT, `test/parity/${area}/target`), 'utf8').trim();
      expect(['legacy', 'new']).toContain(target);
    }
  });
});
