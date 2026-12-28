import {
  cpSync,
  existsSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  rmSync,
  writeFileSync,
} from 'node:fs';
import { join, relative, resolve } from 'node:path';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { reportFolder } from '../parity/settings.mjs';
import { inheritedEnvironment } from '../support/child-env.js';
import { runCommand } from '../support/command.js';
import { type Exchange, type Fake, startFake } from '../support/legacy.js';

// The parity report, run on small fixture records against fake services. A run is the parity
// config on a copy of the fixtures, so no tracked file changes. The fake answers the target, the
// services call of the restore, the database reads and the Mailpit calls of the joint row.
const ROOT = resolve(import.meta.dirname, '../..');
const BIN = join(ROOT, 'node_modules/.bin');
const FIXTURES = resolve(import.meta.dirname, 'fixtures');
const PARITY_CONFIG = 'test/parity/vitest.config.mjs';
const TEST_TIMEOUT_MS = 120_000;
const GROUPS = [
  'api',
  'pages',
  'access',
  'commands',
  'background',
  'data',
  'files',
  'outbound',
  'scenarios',
  'settings',
  'speed',
];
const ROW = /<details class="row" data-id="([^"]+)"[^>]*data-status="([^"]+)"/g;

interface Message {
  ID: string;
  From: { Address: string };
  To: { Address: string }[];
  Subject: string;
  Text: string;
  HTML: string;
  Attachments: [];
}
// What the fake old system answers: the answers of the group rows, the joint action, its rows and
// its mail. A test changes one of them and runs again.
interface State {
  changed: string;
  overrides: Record<string, unknown>;
  total: number;
  invoices: { id: number; name: string; total: number }[];
  recipient: string;
  mail: Message[];
}
interface Run {
  code: number;
  output: string;
  html?: string;
  reportDir: string;
}

const roots: string[] = [];
let state: State = initialState();
let fake: Fake;
let recorded: string;

function initialState(): State {
  return {
    changed: '',
    overrides: {},
    total: 100,
    invoices: [{ id: 1, name: 'ann', total: 100 }],
    recipient: 'ann@example.test',
    mail: [],
  };
}

function answer({ body, path, method }: Exchange): { body?: unknown } {
  if (path === '/exec') {
    return { body: execAnswer(body as { args: string[] }) };
  }
  if (path === '/together' && method === 'POST') {
    state.mail.push(messageOf());
    return { body: { total: state.total } };
  }
  if (path in state.overrides) {
    return { body: state.overrides[path] };
  }
  return { body: { group: path.slice(1), value: path === state.changed ? 101 : 100 } };
}

// The services call: the restore and the psql calls answer, the Mailpit calls read the mail.
function execAnswer({ args }: { args: string[] }) {
  const ok = (stdout: string) => ({ stdout, stderr: '', exitCode: 0, timedOut: false });
  if (args.includes('-c')) {
    return ok(JSON.stringify(state.invoices));
  }
  const url = args.at(-1) ?? '';
  if (url.includes('/api/v1/message/')) {
    const id = url.split('/').at(-1);
    return ok(JSON.stringify(state.mail.find((message) => message.ID === id)));
  }
  if (url.includes('/api/v1/messages?')) {
    const messages = state.mail.map(({ ID, To }) => ({ ID, To }));
    return ok(JSON.stringify({ messages }));
  }
  return ok('');
}

function messageOf(): Message {
  return {
    ID: `m-${String(state.mail.length + 1)}`,
    From: { Address: 'noreply@test.pl' },
    To: [{ Address: state.recipient }],
    Subject: 'Invoice created',
    Text: 'invoice created',
    HTML: '<p>invoice created</p>',
    Attachments: [],
  };
}

// A copy of the fixtures, with the records of a recording when one is given.
function copyOf(records?: string): string {
  const root = mkdtempSync(join(FIXTURES, 'report-'));
  roots.push(root);
  cpSync(join(FIXTURES, 'report/area'), join(root, 'area'), { recursive: true });
  cpSync(join(FIXTURES, 'report/coverage'), join(root, 'coverage'), { recursive: true });
  if (records !== undefined) {
    cpSync(join(records, 'area/records'), join(root, 'area/records'), { recursive: true });
  }
  return root;
}

// Runs the parity config on one folder of a copy, against the fake, with its own report folder.
async function runParity(
  root: string,
  area: string,
  env: Record<string, string> = {},
): Promise<Run> {
  const reportDir = mkdtempSync(join(FIXTURES, 'report-out-'));
  roots.push(reportDir);
  const run = await runCommand(
    join(BIN, 'vitest'),
    ['run', '--config', PARITY_CONFIG, '--dir', relative(ROOT, join(root, area))],
    ROOT,
    {
      ...inheritedEnvironment(),
      PARITY_URL: fake.url,
      SWARMLOOP_SERVICES_URL: fake.url,
      PARITY_COVERAGE: join(root, 'coverage'),
      PARITY_REPORT_DIR: reportDir,
      ...env,
    },
  );
  const page = join(reportDir, 'index.html');
  return {
    code: run.code,
    output: run.output,
    html: existsSync(page) ? readFileSync(page, 'utf8') : undefined,
    reportDir,
  };
}

// Every row of a page as [id, status], read from its data-id and data-status. A row is marked by its
// data-status only.
function statusesOf(html: string | undefined): [string, string][] {
  return [...(html ?? '').matchAll(ROW)].map(([, id, status]): [string, string] => [id, status]);
}

// The rows of a page that turn the run red, as [id, status].
function problemsOf(html: string | undefined): [string, string][] {
  return statusesOf(html).filter(([, status]) =>
    ['differs', 'missing', 'unsteady'].includes(status),
  );
}

// Sets the status and the reason of one row of a copy's coverage file, which holds every row as holds.
function setRowStatus(root: string, id: string, status: string, reason = ''): void {
  const file = join(root, 'coverage/area.md');
  const lines = readFileSync(file, 'utf8')
    .split('\n')
    .map((line) =>
      line.startsWith(`| ${id} |`)
        ? line.replace(/\| holds \| {2}\|$/, `| ${status} | ${reason} |`)
        : line,
    );
  writeFileSync(file, lines.join('\n'));
}

beforeAll(async () => {
  fake = await startFake(answer);
  recorded = copyOf();
  const run = await runParity(recorded, 'area', { PARITY_RECORD: '1' });
  expect(run.code, run.output).toBe(0);
}, TEST_TIMEOUT_MS);

beforeEach(() => {
  state = initialState();
});

afterAll(async () => {
  await fake.close();
  for (const root of roots.splice(0)) {
    rmSync(root, { recursive: true, force: true });
  }
});

describe('the report of a run', () => {
  it('uses coverage/parity-report by default, and PARITY_REPORT_DIR replaces it', () => {
    expect(reportFolder({})).toBe(join(ROOT, 'coverage/parity-report'));
    expect(reportFolder({ PARITY_REPORT_DIR: '/tmp/report' })).toBe('/tmp/report');
  });

  it(
    'keeps unchanged records green, with every row holding and the default summary printed',
    async () => {
      const run = await runParity(copyOf(recorded), 'area');
      expect(run.code, run.output).toBe(0);
      expect(run.output).toContain('Test Files');
      const statuses = statusesOf(run.html);
      expect(statuses).toHaveLength(GROUPS.length + 1);
      expect(problemsOf(run.html)).toStrictEqual([]);
    },
    TEST_TIMEOUT_MS,
  );

  it(
    'writes GitHub Actions annotations for a failing row when the run is in GitHub Actions',
    async () => {
      state.changed = '/api';
      const run = await runParity(copyOf(recorded), 'area', { GITHUB_ACTIONS: 'true' });
      expect(run.code).not.toBe(0);
      expect(run.output).toContain('::error');
    },
    TEST_TIMEOUT_MS,
  );

  for (const group of GROUPS) {
    it(
      `turns red on a changed value and on a removed record of the ${group} row, and no other row`,
      async () => {
        state.changed = `/${group}`;
        const changed = await runParity(copyOf(recorded), 'area');
        expect(changed.code).not.toBe(0);
        expect(problemsOf(changed.html)).toStrictEqual([[`area-${group}`, 'differs']]);

        state = initialState();
        const root = copyOf(recorded);
        rmSync(join(root, `area/records/area-${group}.json`));
        const removed = await runParity(root, 'area');
        expect(removed.code).not.toBe(0);
        expect(problemsOf(removed.html)).toStrictEqual([[`area-${group}`, 'missing']]);
      },
      TEST_TIMEOUT_MS,
    );
  }

  it(
    'turns red on an unnoticed break with no reason',
    async () => {
      const root = copyOf(recorded);
      const coverage = join(root, 'coverage/area.md');
      writeFileSync(coverage, `${readFileSync(coverage, 'utf8')}| effect | drops the mail | | |\n`);
      const run = await runParity(root, 'area');
      expect(run.code).not.toBe(0);
      expect(run.output).toContain('noticed by no record and has no reason');
      expect(problemsOf(run.html)).toStrictEqual([]);
    },
    TEST_TIMEOUT_MS,
  );

  it(
    'turns red on a record that names no row of the coverage list, and names the record',
    async () => {
      const root = copyOf(recorded);
      writeFileSync(join(root, 'area/records/area-ghost.json'), '{}\n');
      const run = await runParity(root, 'area');
      expect(run.code).not.toBe(0);
      expect(run.output).toContain('records/area-ghost.json in area names no row');
      expect(problemsOf(run.html)).toStrictEqual([]);
    },
    TEST_TIMEOUT_MS,
  );

  it(
    'writes a page with the pending rows of an area with no spec, and exits green',
    async () => {
      const root = copyOf();
      mkdirSync(join(root, 'empty'));
      writeFileSync(join(root, 'empty/target'), 'legacy\n');
      writeFileSync(
        join(root, 'coverage/empty.md'),
        [
          '# Coverage of empty',
          '',
          '| id | group | entry | behavior | owner | status | reason |',
          '| --- | --- | --- | --- | --- | --- | --- |',
          '| empty-one | api | GET /one | the first answer | accounts | pending |  |',
          '| empty-two | pages | GET /two | the second answer | accounts | pending |  |',
          '',
          '| kind | break | noticed by | reason |',
          '| --- | --- | --- | --- |',
          '',
        ].join('\n'),
      );
      const run = await runParity(root, 'empty');
      expect(run.code, run.output).toBe(0);
      expect(statusesOf(run.html)).toStrictEqual([
        ['empty-one', 'pending'],
        ['empty-two', 'pending'],
      ]);
    },
    TEST_TIMEOUT_MS,
  );

  it(
    'turns red on an unsteady row, and only that row is marked',
    async () => {
      const root = copyOf(recorded);
      setRowStatus(root, 'area-api', 'unsteady');
      const run = await runParity(root, 'area');
      expect(run.code).not.toBe(0);
      expect(problemsOf(run.html)).toStrictEqual([['area-api', 'unsteady']]);
    },
    TEST_TIMEOUT_MS,
  );

  it(
    'keeps a named difference green while its values differ, with its reason shown',
    async () => {
      state.changed = '/pages';
      const root = copyOf(recorded);
      setRowStatus(root, 'area-pages', 'named difference', 'requirement 7, kind value');
      const run = await runParity(root, 'area');
      expect(run.code, run.output).toBe(0);
      expect(statusesOf(run.html)).toContainEqual(['area-pages', 'named difference']);
      expect(problemsOf(run.html)).toStrictEqual([]);
      expect(run.html).toContain('requirement 7, kind value');
    },
    TEST_TIMEOUT_MS,
  );

  it(
    'keeps absent and not provable rows green and apart, even when they ran and matched',
    async () => {
      const root = copyOf(recorded);
      setRowStatus(root, 'area-access', 'absent', 'the legacy has the route in name only');
      setRowStatus(
        root,
        'area-commands',
        'not provable',
        'the command needs a binary the copy lacks',
      );
      const run = await runParity(root, 'area');
      expect(run.code, run.output).toBe(0);
      expect(statusesOf(run.html)).toContainEqual(['area-access', 'absent']);
      expect(statusesOf(run.html)).toContainEqual(['area-commands', 'not provable']);
      expect(problemsOf(run.html)).toStrictEqual([]);
      expect(run.html).toContain('the legacy has the route in name only');
    },
    TEST_TIMEOUT_MS,
  );

  describe('the joint row of an answer, a database row and a mail', () => {
    it(
      'replays green after the recording',
      async () => {
        const run = await runParity(copyOf(recorded), 'area');
        expect(run.code, run.output).toBe(0);
        expect(statusesOf(run.html)).toContainEqual(['area-together', 'holds']);
        expect(problemsOf(run.html)).toStrictEqual([]);
      },
      TEST_TIMEOUT_MS,
    );

    it(
      'turns red on a changed answer, and only that row is marked',
      async () => {
        state.total = 101;
        const run = await runParity(copyOf(recorded), 'area');
        expect(run.code).not.toBe(0);
        expect(problemsOf(run.html)).toStrictEqual([['area-together', 'differs']]);
        expect(run.html).toContain('value.answer.body.total');
      },
      TEST_TIMEOUT_MS,
    );

    it(
      'turns red on a changed database row, and shows its path',
      async () => {
        state.invoices[0] = { id: 1, name: 'ann', total: 101 };
        const run = await runParity(copyOf(recorded), 'area');
        expect(run.code).not.toBe(0);
        expect(problemsOf(run.html)).toStrictEqual([['area-together', 'differs']]);
        expect(run.html).toContain('value.rows.0.total');
      },
      TEST_TIMEOUT_MS,
    );

    it(
      'turns red on a changed mail recipient, and shows its path',
      async () => {
        state.recipient = 'other@example.test';
        const run = await runParity(copyOf(recorded), 'area');
        expect(run.code).not.toBe(0);
        expect(problemsOf(run.html)).toStrictEqual([['area-together', 'differs']]);
        expect(run.html).toContain('value.mails.0.recipients.0');
      },
      TEST_TIMEOUT_MS,
    );
  });
});
