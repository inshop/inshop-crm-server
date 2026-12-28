import { cpSync, existsSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { join, relative, resolve } from 'node:path';
import { afterEach, describe, expect, it } from 'vitest';
import { commits } from '../parity/settings.mjs';
import { runCommand } from '../support/command.js';
import { type Fake, startFake } from '../support/legacy.js';
import { jwt } from '../support/token.js';

// row() end to end. Each test copies the fixtures, runs the sample spec in its own vitest run, and
// answers the target and the services call of the restore from a fake. The run's task.meta.parity
// is read from the JSON reporter.
const ROOT = resolve(import.meta.dirname, '../..');
const BIN = join(ROOT, 'node_modules/.bin');
const FIXTURES = resolve(import.meta.dirname, 'fixtures');
const PARITY_CONFIG = 'test/parity/vitest.config.mjs';
const TEST_TIMEOUT_MS = 120_000;
// The variables a child run must not inherit from this run: its own variables are set per run.
const PARITY_VARIABLE = /^(VITEST|PARITY_)|^(GITHUB_SHA|SWARMLOOP_SERVICES_URL)$/;

interface Difference {
  path: string;
  expected?: unknown;
  actual?: unknown;
}
interface Pair<T> {
  expected: T | null;
  actual: T;
}
interface Parity {
  id: string;
  group: string;
  area: string;
  target: string;
  expected: unknown;
  actual: unknown;
  differences: Difference[];
  replaced: Pair<Record<string, number>>;
  commit: Pair<string>;
  recordedAt: Pair<string>;
  milliseconds: Pair<number>;
}
interface Assertion {
  status: string;
  failureMessages: string[];
  meta: { parity?: Parity };
}
interface Run {
  code: number;
  output: string;
  assertion?: Assertion;
}
// The sample row answers this body, with a fresh token on each request.
interface Variant {
  reversed?: boolean;
  salt?: string;
  total?: number;
  omitTotal?: boolean;
}

const roots: string[] = [];
const fakes: Fake[] = [];
let answer: Variant = {};
let issued = 1000;

afterEach(async () => {
  await Promise.all(fakes.splice(0).map((fake) => fake.close()));
  for (const root of roots.splice(0)) {
    rmSync(root, { recursive: true, force: true });
  }
  answer = {};
});

function sampleBody(address: string, at: number, variant: Variant): Record<string, unknown> {
  const { reversed = false, salt = 'A', total = 100, omitTotal = false } = variant;
  const people = [
    { name: 'ann', password: `$2b$12$${salt}ann` },
    { name: 'ben', password: `$2b$12$${salt}ben` },
  ];
  const body: Record<string, unknown> = {
    token: jwt({ sub: 'demo', iat: at, exp: at + 3600 }, `sig${String(at)}`),
    link: `${address}/reset?code=7`,
    items: reversed ? people.reverse() : people,
  };
  if (!omitTotal) {
    body.total = total;
  }
  return body;
}

// The target's sample and the services call of the restore, which answers exit code 0.
async function serveSample(): Promise<Fake> {
  const fake = await startFake((exchange) => {
    if (exchange.path === '/exec') {
      return { body: { stdout: '', stderr: '', exitCode: 0, timedOut: false } };
    }
    issued += 1;
    return { body: sampleBody(fake.url, issued, answer) };
  });
  fakes.push(fake);
  return fake;
}

// A copy of the fixtures, so a record run changes no tracked file.
function copyFixture(): string {
  const root = mkdtempSync(join(FIXTURES, 'replay-'));
  roots.push(root);
  cpSync(join(FIXTURES, 'replay/area'), join(root, 'area'), { recursive: true });
  cpSync(join(FIXTURES, 'replay/coverage'), join(root, 'coverage'), { recursive: true });
  return root;
}

// Runs the sample spec of the copy in its own vitest run, with the fake as target and services.
async function runRow(root: string, fake: Fake, env: Record<string, string> = {}): Promise<Run> {
  const inherited = Object.fromEntries(
    Object.entries(process.env).filter(([key]) => !PARITY_VARIABLE.test(key)),
  );
  const result = join(root, 'result.json');
  const run = await runCommand(
    join(BIN, 'vitest'),
    [
      'run',
      '--config',
      PARITY_CONFIG,
      '--dir',
      relative(ROOT, root),
      '--reporter=json',
      `--outputFile=${result}`,
    ],
    ROOT,
    {
      ...inherited,
      PARITY_URL: fake.url,
      SWARMLOOP_SERVICES_URL: fake.url,
      PARITY_COVERAGE: join(root, 'coverage'),
      ...env,
    },
  );
  const report = JSON.parse(readFileSync(result, 'utf8')) as {
    testResults: { assertionResults: Assertion[] }[];
  };
  return {
    code: run.code,
    output: run.output,
    assertion: report.testResults[0]?.assertionResults[0],
  };
}

const RECORD = (root: string) => join(root, 'area/records/area-sample.json');
const REPLAYED_FIELDS = [
  'actual',
  'area',
  'commit',
  'differences',
  'expected',
  'group',
  'id',
  'milliseconds',
  'recordedAt',
  'replaced',
  'target',
];
const REPLACED = { 'token:body.token': 1, 'address:body.link': 1, 'hash:body.items.*.password': 2 };

describe('row() end to end', () => {
  it(
    'records a row, then replays it green with a new token and a reordered list',
    async () => {
      const root = copyFixture();
      const fake = await serveSample();
      const recorded = await runRow(root, fake, { PARITY_RECORD: '1' });
      expect(recorded.code, recorded.output).toBe(0);
      const record = JSON.parse(readFileSync(RECORD(root), 'utf8')) as Record<string, unknown>;
      expect(Object.keys(record).sort()).toStrictEqual([
        'commit',
        'milliseconds',
        'recordedAt',
        'replaced',
        'value',
      ]);
      expect(record.commit).toBe(commits().legacy);

      answer = { reversed: true, salt: 'B' };
      const replayed = await runRow(root, fake);
      expect(replayed.code, replayed.output).toBe(0);
      const parity = replayed.assertion?.meta.parity;
      expect(parity === undefined ? [] : Object.keys(parity).sort()).toStrictEqual(REPLAYED_FIELDS);
      expect(parity).toMatchObject({
        id: 'area-sample',
        group: 'api',
        area: 'area',
        target: 'legacy',
        differences: [],
        replaced: { expected: REPLACED, actual: REPLACED },
        commit: { expected: commits().legacy, actual: commits().legacy },
      });
    },
    TEST_TIMEOUT_MS,
  );

  it(
    'fails on a changed value and names its path',
    async () => {
      const root = copyFixture();
      const fake = await serveSample();
      await runRow(root, fake, { PARITY_RECORD: '1' });

      answer = { total: 101 };
      const replayed = await runRow(root, fake);
      expect(replayed.code).not.toBe(0);
      expect(replayed.assertion?.meta.parity?.differences).toStrictEqual([
        { path: 'value.body.total', expected: 100, actual: 101 },
      ]);
    },
    TEST_TIMEOUT_MS,
  );

  it(
    'fails on a removed value, with no actual side',
    async () => {
      const root = copyFixture();
      const fake = await serveSample();
      await runRow(root, fake, { PARITY_RECORD: '1' });

      answer = { omitTotal: true };
      const replayed = await runRow(root, fake);
      expect(replayed.code).not.toBe(0);
      expect(replayed.assertion?.meta.parity?.differences).toStrictEqual([
        { path: 'value.body.total', expected: 100 },
      ]);
    },
    TEST_TIMEOUT_MS,
  );

  it(
    'fails on a removed record, always',
    async () => {
      const root = copyFixture();
      const fake = await serveSample();
      await runRow(root, fake, { PARITY_RECORD: '1' });
      rmSync(RECORD(root));

      const replayed = await runRow(root, fake);
      expect(replayed.code).not.toBe(0);
      expect(replayed.assertion?.failureMessages.join('\n')).toContain('has no record');
      expect(replayed.assertion?.meta.parity?.expected).toBeNull();
    },
    TEST_TIMEOUT_MS,
  );

  it(
    'passes a difference on a named-difference row, and still fails its removed record',
    async () => {
      const root = copyFixture();
      const fake = await serveSample();
      await runRow(root, fake, { PARITY_RECORD: '1' });
      const coverageFile = join(root, 'coverage/area.md');
      writeFileSync(
        coverageFile,
        readFileSync(coverageFile, 'utf8').replace(
          '| holds |  |',
          '| named difference | closed by the new code |',
        ),
      );

      answer = { total: 101 };
      const replayed = await runRow(root, fake);
      expect(replayed.code, replayed.output).toBe(0);
      expect(replayed.assertion?.meta.parity?.differences).toHaveLength(1);

      rmSync(RECORD(root));
      const removed = await runRow(root, fake);
      expect(removed.code).not.toBe(0);
      expect(removed.assertion?.failureMessages.join('\n')).toContain('has no record');
    },
    TEST_TIMEOUT_MS,
  );

  it(
    'refuses an id with no row in the coverage list',
    async () => {
      const root = copyFixture();
      const spec = join(root, 'area/sample.spec.ts');
      writeFileSync(spec, readFileSync(spec, 'utf8').replace("'area-sample'", "'area-other'"));
      const fake = await serveSample();

      const run = await runRow(root, fake, { PARITY_RECORD: '1' });
      expect(run.code).not.toBe(0);
      expect(run.assertion?.failureMessages.join('\n')).toContain('no row in the coverage list');
    },
    TEST_TIMEOUT_MS,
  );

  it(
    'refuses a second row in the same test',
    async () => {
      const root = copyFixture();
      writeFileSync(
        join(root, 'area/sample.spec.ts'),
        [
          "import { it } from 'vitest';",
          "import { row } from '../../../../parity/harness/row.mjs';",
          "it('calls row twice', async () => {",
          "  await row('area-sample', () => ({ ok: true }));",
          "  await row('area-sample', () => ({ ok: true }));",
          '});',
          '',
        ].join('\n'),
      );
      const fake = await serveSample();

      const run = await runRow(root, fake, { PARITY_RECORD: '1' });
      expect(run.code).not.toBe(0);
      expect(run.assertion?.failureMessages.join('\n')).toContain('a test has one row');
    },
    TEST_TIMEOUT_MS,
  );

  it(
    'refuses record mode on the new target',
    async () => {
      const root = copyFixture();
      writeFileSync(join(root, 'area/target'), 'new\n');
      const fake = await serveSample();

      const run = await runRow(root, fake, { PARITY_RECORD: '1' });
      expect(run.code).not.toBe(0);
      expect(run.assertion?.failureMessages.join('\n')).toContain(
        'record mode runs only on the legacy target, not on new',
      );
      expect(existsSync(RECORD(root))).toBe(false);
    },
    TEST_TIMEOUT_MS,
  );

  it(
    'records on the legacy target when PARITY_TARGET overrides a new marker',
    async () => {
      const root = copyFixture();
      writeFileSync(join(root, 'area/target'), 'new\n');
      const fake = await serveSample();

      const run = await runRow(root, fake, { PARITY_RECORD: '1', PARITY_TARGET: 'legacy' });
      expect(run.code, run.output).toBe(0);
      expect(existsSync(RECORD(root))).toBe(true);
      expect(run.assertion?.meta.parity?.target).toBe('legacy');
    },
    TEST_TIMEOUT_MS,
  );
});
