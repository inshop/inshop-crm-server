import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { afterEach, describe, expect, it } from 'vitest';
import { inheritedEnvironment } from '../support/child-env.js';
import { runCommand } from '../support/command.js';
import { type Answer, type Exchange, type Fake, startFake } from '../support/legacy.js';

// The coverage spec of the platform area, run as a child vitest on fake services and a temporary
// coverage folder. Its names come from the fakes, and its rows from the files of each test.
const ROOT = resolve(import.meta.dirname, '../..');
const BIN = join(ROOT, 'node_modules/.bin');
const PARITY_CONFIG = 'test/parity/vitest.config.mjs';
const SPEC_DIR = 'test/parity/platform';
const TEST_TIMEOUT_MS = 120_000;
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
const ROUTES = ['api_countries_get_collection', 'api_clients_get_item'];
const COMMANDS = ['cache:clear'];
const TABLES = ['country', 'client', 'client_label'];

interface Row {
  file: string;
  id: string;
  entry: string;
}
// One row for every name the fakes list, each in the file of its own area.
const FULL_ROWS: Row[] = [
  {
    file: 'dictionaries',
    id: 'dictionaries-route-countries',
    entry: 'api_countries_get_collection',
  },
  { file: 'clients', id: 'clients-route-client', entry: 'api_clients_get_item' },
  { file: 'platform', id: 'platform-command-cache', entry: 'cache:clear' },
  { file: 'dictionaries', id: 'dictionaries-table-country', entry: 'country' },
  { file: 'clients', id: 'clients-table-client', entry: 'client' },
  { file: 'clients', id: 'clients-table-client-label', entry: 'client_label' },
];

const fakes: Fake[] = [];
const folders: string[] = [];

afterEach(async () => {
  await Promise.all(fakes.splice(0).map((fake) => fake.close()));
  for (const folder of folders.splice(0)) {
    rmSync(folder, { recursive: true, force: true });
  }
});

// Answers the services call as the old API does for the platform spec: the router and command
// listings, the table query, and exit code 0 for the restore of the snapshot.
async function listings(names: { routes: string[]; commands: string[]; tables: string[] }) {
  const fake = await startFake((exchange: Exchange): Answer => {
    const args = (exchange.body as { args: string[] }).args;
    const answer = (stdout: string) => ({
      body: { stdout, stderr: '', exitCode: 0, timedOut: false },
    });
    if (args.includes('debug:router')) {
      const routes = Object.fromEntries(names.routes.map((name) => [name, { method: 'GET' }]));
      return answer(JSON.stringify(routes));
    }
    if (args.includes('list')) {
      return answer(JSON.stringify({ commands: names.commands.map((name) => ({ name })) }));
    }
    if (args.includes('-c')) {
      return answer(JSON.stringify(names.tables.map((table_name) => ({ table_name }))));
    }
    return answer('');
  });
  fakes.push(fake);
  return fake;
}

// The coverage folder of a test: one file per area, each with the rows given for it.
function coverageFolder(rows: Row[]): string {
  const folder = mkdtempSync(join(tmpdir(), 'coverage-'));
  folders.push(folder);
  for (const area of AREAS) {
    const own = rows.filter((row) => row.file === area);
    writeFileSync(join(folder, `${area}.md`), coverageFile(area, own));
  }
  return folder;
}

function coverageFile(area: string, rows: Row[]): string {
  return [
    `# Coverage of ${area}`,
    '',
    '| id | group | entry | behavior | owner | status | reason |',
    '| --- | --- | --- | --- | --- | --- | --- |',
    ...rows.map((row) => `| ${row.id} | api | ${row.entry} | the answer | ${area} | pending |  |`),
    '',
    '| kind | break | noticed by | reason |',
    '| --- | --- | --- | --- |',
    '',
  ].join('\n');
}

// Runs the platform coverage spec in its own vitest run, with the fake as the services call and
// the folder as the coverage folder.
function runSpec(fake: Fake, folder: string) {
  return runCommand(
    join(BIN, 'vitest'),
    ['run', '--config', PARITY_CONFIG, '--dir', SPEC_DIR, 'coverage'],
    ROOT,
    {
      ...inheritedEnvironment(),
      SWARMLOOP_SERVICES_URL: fake.url,
      PARITY_COVERAGE: folder,
      PARITY_REPORT_DIR: join(folder, 'report'),
    },
  );
}

describe('the coverage spec of platform', () => {
  it(
    'passes when every route, command and table has a row',
    async () => {
      const fake = await listings({ routes: ROUTES, commands: COMMANDS, tables: TABLES });
      const run = await runSpec(fake, coverageFolder(FULL_ROWS));
      expect(run.code, run.output).toBe(0);
    },
    TEST_TIMEOUT_MS,
  );

  it(
    'fails and names a route with no row',
    async () => {
      const fake = await listings({
        routes: [...ROUTES, 'api_orphan_route'],
        commands: COMMANDS,
        tables: TABLES,
      });
      const run = await runSpec(fake, coverageFolder(FULL_ROWS));
      expect(run.code).not.toBe(0);
      expect(run.output).toContain('api_orphan_route');
    },
    TEST_TIMEOUT_MS,
  );

  it(
    'fails and names a command with no row',
    async () => {
      const fake = await listings({
        routes: ROUTES,
        commands: [...COMMANDS, 'cache:warmup'],
        tables: TABLES,
      });
      const run = await runSpec(fake, coverageFolder(FULL_ROWS));
      expect(run.code).not.toBe(0);
      expect(run.output).toContain('cache:warmup');
    },
    TEST_TIMEOUT_MS,
  );

  it(
    'fails on a table whose name is only part of a longer listed name',
    async () => {
      const fake = await listings({ routes: ROUTES, commands: COMMANDS, tables: TABLES });
      const rows = FULL_ROWS.filter((row) => row.id !== 'clients-table-client');
      const run = await runSpec(fake, coverageFolder(rows));
      expect(run.code).not.toBe(0);
      expect(run.output).toContain('"client"');
    },
    TEST_TIMEOUT_MS,
  );

  it(
    'refuses a row whose id has another area prefix',
    async () => {
      const fake = await listings({ routes: ROUTES, commands: COMMANDS, tables: TABLES });
      const rows = [...FULL_ROWS, { file: 'clients', id: 'accounts-route-wrong', entry: 'none' }];
      const run = await runSpec(fake, coverageFolder(rows));
      expect(run.code).not.toBe(0);
      expect(run.output).toContain('does not start with clients-');
    },
    TEST_TIMEOUT_MS,
  );
});
