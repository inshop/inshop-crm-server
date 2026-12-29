import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { afterEach, describe, expect, it } from 'vitest';
import { clockNow } from '../parity/clock.mjs';
import { compare } from '../parity/harness/compare.mjs';
import { coverage } from '../parity/harness/coverage.mjs';
import { normalise, timeRules } from '../parity/harness/normalise.mjs';
import { applyMarker, baseUrl, commits, recordMode, targetOf } from '../parity/settings.mjs';
import { runCommand } from '../support/command.js';
import { jwt } from '../support/token.js';

// The harness of the replay of a row, on plain inputs: the settings, the coverage parser, the
// normaliser, the compare and the format check. row() end to end is in replay-row.spec.ts.
const ROOT = resolve(import.meta.dirname, '../..');
const BIN = join(ROOT, 'node_modules/.bin');
const PINS = join(ROOT, 'legacy-pins.json');
const ADDRESS = 'http://127.0.0.1:9999';

const folders: string[] = [];

afterEach(() => {
  for (const folder of folders.splice(0)) {
    rmSync(folder, { recursive: true, force: true });
  }
  delete process.env.PARITY_COVERAGE;
});

function folderWith(marker?: string, file = 'target'): string {
  const dir = mkdtempSync(join(tmpdir(), 'replay-proof-'));
  folders.push(dir);
  if (marker !== undefined) {
    writeFileSync(join(dir, file), marker);
  }
  return dir;
}

describe('the target, the marker and the commits', () => {
  it('takes the target from the marker beside the spec', () => {
    applyMarker(join(folderWith('new\n'), 'x.spec.ts'));
    expect(targetOf({})).toBe('new');
    expect(() => baseUrl({})).toThrow('needs PARITY_URL');
  });

  it('lets PARITY_TARGET override the marker', () => {
    applyMarker(join(folderWith('new\n'), 'x.spec.ts'));
    expect(targetOf({ PARITY_TARGET: 'legacy' })).toBe('legacy');
  });

  it('refuses another marker value, naming the file', () => {
    const dir = folderWith('staging\n');
    expect(() => {
      applyMarker(join(dir, 'x.spec.ts'));
    }).toThrow(`${join(dir, 'target')} must hold legacy or new, not staging`);
  });

  it('gives legacy when the folder has no marker', () => {
    applyMarker(join(folderWith('new\n'), 'x.spec.ts'));
    applyMarker(join(folderWith(), 'x.spec.ts'));
    expect(targetOf({})).toBe('legacy');
  });

  it('gives the pinned commit of the old API and unknown for the new side', () => {
    const pins = JSON.parse(readFileSync(PINS, 'utf8')) as Record<string, { commit: string }>;
    expect(commits({})).toStrictEqual({ legacy: pins['inshop-crm-api'].commit, new: 'unknown' });
    expect(commits({ GITHUB_SHA: 'abc123' }).new).toBe('abc123');
  });

  it('reads record mode from PARITY_RECORD=1 only', () => {
    expect(recordMode({ PARITY_RECORD: '1' })).toBe(true);
    expect(recordMode({ PARITY_RECORD: 'yes' })).toBe(false);
  });
});

describe('the coverage parser', () => {
  const GOOD = `# Coverage of area

| id | group | entry | behavior | owner | status | reason |
| --- | --- | --- | --- | --- | --- | --- |
| area-first | api | GET /first | shows a \\| b | owner | holds |  |
| area-second | pages | /second | the page | owner | named difference | the new code closes it |

| kind | break | noticed by | reason |
| --- | --- | --- | --- |
| condition | the limit | area-first |  |
`;

  function coverageOf(text?: string) {
    const dir = folderWith();
    if (text !== undefined) {
      writeFileSync(join(dir, 'area.md'), text);
    }
    process.env.PARITY_COVERAGE = dir;
    return coverage('area');
  }

  it('parses the rows, with an escaped bar in a cell, and the breaks', () => {
    const { rows, breaks } = coverageOf(GOOD);
    expect(rows.get('area-first')).toStrictEqual({
      id: 'area-first',
      group: 'api',
      entry: 'GET /first',
      behavior: 'shows a | b',
      owner: 'owner',
      status: 'holds',
      reason: '',
    });
    expect(breaks).toStrictEqual([
      { kind: 'condition', break: 'the limit', noticedBy: 'area-first', reason: '' },
    ]);
  });

  it('refuses a row after a blank line, which belongs to no table', () => {
    expect(() => coverageOf(GOOD.replace('| area-second', '\n| area-second'))).toThrow(
      'a table line belongs to no table',
    );
  });

  it('refuses a rows table with no separator line', () => {
    const noSeparator = GOOD.replace('| --- | --- | --- | --- | --- | --- | --- |\n', '');
    expect(() => coverageOf(noSeparator)).toThrow('the table has no separator line');
  });

  it('refuses a table line after the breaks table that belongs to no table', () => {
    expect(() => coverageOf(`${GOOD}\n| stray | line |\n`)).toThrow(
      'a table line belongs to no table',
    );
  });

  it('refuses a missing file', () => {
    expect(() => coverageOf()).toThrow('the coverage file of area is missing');
  });

  it.each([
    [
      'a rows table that is not there',
      (text: string) => text.replace('| id | group', '| ident | group'),
      'the rows table is missing',
    ],
    [
      'a row with a wrong cell count',
      (text: string) => text.replace('| owner | holds |  |', '| owner | holds |'),
      'has 6 cells, not 7',
    ],
    [
      'a duplicate id',
      (text: string) => text.replace('area-second', 'area-first'),
      'the id area-first is listed twice',
    ],
    [
      'an id outside the area',
      (text: string) => text.replace('area-second', 'other-second'),
      'does not start with area-',
    ],
    [
      'a group outside the list',
      (text: string) => text.replace('| pages |', '| screens |'),
      'the group screens is not one of',
    ],
    [
      'a status outside the list',
      (text: string) => text.replace('| holds |', '| maybe |'),
      'the status maybe is not one of',
    ],
    [
      'a break kind outside the list',
      (text: string) => text.replace('| condition |', '| hazard |'),
      'the break kind hazard is not one of',
    ],
    [
      'a named difference with no reason',
      (text: string) => text.replace('the new code closes it', ''),
      'needs a reason',
    ],
    [
      'an absent row with no reason',
      (text: string) => text.replace('named difference | the new code closes it', 'absent | '),
      'needs a reason',
    ],
    [
      'a not provable row with no reason',
      (text: string) =>
        text.replace('named difference | the new code closes it', 'not provable | '),
      'needs a reason',
    ],
  ])('refuses %s', (_name, change, message) => {
    expect(() => coverageOf(change(GOOD))).toThrow(message);
  });
});

describe('the normaliser', () => {
  it('gives equal tokens one number and different tokens their own', () => {
    const claims = { sub: 'demo', iat: 1000, exp: 4600 };
    const { value } = normalise(
      { a: jwt(claims, 'one'), b: jwt(claims, 'one'), c: jwt(claims, 'two') },
      { rules: [{ field: '*', form: 'token' }] },
      ADDRESS,
    );
    expect(value).toMatchObject({
      a: { token: '<token:1>' },
      b: { token: '<token:1>' },
      c: { token: '<token:2>' },
    });
  });

  it('compares a token by its claims and lifetime, not by its issue time', () => {
    const rules = [{ field: 'a', form: 'token' as const }];
    const base = normalise({ a: jwt({ sub: 'demo', iat: 1000, exp: 4600 }) }, { rules }, ADDRESS);
    const later = normalise(
      { a: jwt({ sub: 'demo', iat: 1005, exp: 4605 }, 'x') },
      { rules },
      ADDRESS,
    );
    const otherClaim = normalise(
      { a: jwt({ sub: 'admin', iat: 1000, exp: 4600 }) },
      { rules },
      ADDRESS,
    );
    const otherLifetime = normalise(
      { a: jwt({ sub: 'demo', iat: 1000, exp: 9000 }) },
      { rules },
      ADDRESS,
    );
    expect(later.value).toStrictEqual(base.value);
    expect(otherClaim.value).not.toStrictEqual(base.value);
    expect(otherLifetime.value).not.toStrictEqual(base.value);
  });

  it('leaves a value of another form and an empty value as they are', () => {
    const seen = { a: 'not-a-token', b: '', c: jwt({ sub: 'demo' }) };
    const rules = [
      { field: '*', form: 'token' as const },
      { field: '*', form: 'hash' as const },
    ];
    const { value, replaced } = normalise(seen, { rules }, ADDRESS);
    expect(value).toMatchObject({ a: 'not-a-token', b: '' });
    expect(replaced).toStrictEqual({ 'token:*': 1, 'hash:*': 0 });
  });

  it('gives reordered unordered lists with hashes inside equal output', () => {
    const options = {
      rules: [{ field: 'users.*.password', form: 'hash' as const }],
      unordered: ['users'],
    };
    const first = {
      users: [
        { name: 'ann', password: '$2b$12$AAA' },
        { name: 'ben', password: '$2b$12$BBB' },
      ],
    };
    const second = {
      users: [
        { name: 'ben', password: '$2b$12$CCC' },
        { name: 'ann', password: '$2b$12$DDD' },
      ],
    };
    const expected = {
      users: [
        { name: 'ann', password: '<hash:1>' },
        { name: 'ben', password: '<hash:2>' },
      ],
    };
    expect(normalise(first, options, ADDRESS).value).toStrictEqual(expected);
    expect(normalise(second, options, ADDRESS).value).toStrictEqual(expected);
  });

  it('orders an unordered list of links by their paths, so a reordered set is equal', () => {
    const options = {
      rules: [{ field: 'files.*.url', form: 'address' as const }],
      unordered: ['files'],
    };
    const first = { files: [{ url: `${ADDRESS}/f/1` }, { url: `${ADDRESS}/f/2` }] };
    const second = { files: [{ url: `${ADDRESS}/f/2` }, { url: `${ADDRESS}/f/1` }] };
    const expected = { files: [{ url: '<address:1>/f/1' }, { url: '<address:1>/f/2' }] };
    expect(normalise(first, options, ADDRESS).value).toStrictEqual(expected);
    expect(normalise(second, options, ADDRESS).value).toStrictEqual(expected);
  });

  it('orders an unordered list of tokens by their claims, so a reordered set is equal', () => {
    const options = {
      rules: [{ field: 'tokens.*', form: 'token' as const }],
      unordered: ['tokens'],
    };
    const first = { tokens: [jwt({ sub: 'b' }, 'x'), jwt({ sub: 'a' }, 'y')] };
    const second = { tokens: [jwt({ sub: 'a' }, 'z'), jwt({ sub: 'b' }, 'w')] };
    expect(normalise(first, options, ADDRESS).value).toStrictEqual(
      normalise(second, options, ADDRESS).value,
    );
  });

  it('keeps dates and ids as they are', () => {
    const seen = { at: new Date('2026-01-15T12:00:00Z'), id: 'accounts-42' };
    const { value } = normalise(seen, { rules: [{ field: '*', form: 'token' }] }, ADDRESS);
    expect(value).toStrictEqual({ at: '2026-01-15T12:00:00.000Z', id: 'accounts-42' });
  });

  it('replaces the address of the target and keeps the rest of a link', () => {
    const seen = { link: `${ADDRESS}/reset?code=7`, other: `${ADDRESS}-x` };
    const { value, replaced } = normalise(
      seen,
      { rules: [{ field: '*', form: 'address' }] },
      ADDRESS,
    );
    expect(value).toStrictEqual({ link: '<address:1>/reset?code=7', other: `${ADDRESS}-x` });
    expect(replaced).toStrictEqual({ 'address:*': 1 });
  });

  it('replaces the address of the target inside an error text, and keeps the text around it', () => {
    const seen = { exception: `No route found for "GET ${ADDRESS}/frontend/login"` };
    const { value, replaced } = normalise(
      seen,
      { rules: [{ field: 'exception', form: 'address' }] },
      ADDRESS,
    );
    expect(value).toStrictEqual({
      exception: 'No route found for "GET <address:1>/frontend/login"',
    });
    expect(replaced).toStrictEqual({ 'address:exception': 1 });
  });

  it('replaces an opaque random token of its field, also inside a mail link, with one number', () => {
    const seen = {
      row: { code: '12345678' },
      mails: [{ html: '<a href="https://legacy.test/confirm?token=12345678">confirm</a>' }],
      other: { code: '12345678' },
    };
    const rules = [
      { field: 'row.code', form: 'random' as const, pattern: '^[0-9]{8}$' },
      { field: 'mails.*.html', form: 'random' as const, pattern: '(?<=token=)[0-9]{8}' },
    ];
    const { value, replaced } = normalise(seen, { rules }, ADDRESS);
    expect(value).toStrictEqual({
      row: { code: '<random:1>' },
      mails: [{ html: '<a href="https://legacy.test/confirm?token=<random:1>">confirm</a>' }],
      other: { code: '12345678' },
    });
    expect(replaced).toStrictEqual({ 'random:row.code': 1, 'random:mails.*.html': 1 });
  });

  it('leaves an empty value, and a value the random pattern does not match, as they are', () => {
    const rules = [{ field: '*', form: 'random' as const, pattern: '^[0-9]{8}$' }];
    const { value, replaced } = normalise({ a: '', b: 'not-a-code' }, { rules }, ADDRESS);
    expect(value).toStrictEqual({ a: '', b: 'not-a-code' });
    expect(replaced).toStrictEqual({ 'random:*': 0 });
  });

  it('refuses a random rule with no pattern, naming its field', () => {
    expect(() =>
      normalise({ a: 'x' }, { rules: [{ field: 'a', form: 'random' }] }, ADDRESS),
    ).toThrow('the rule of a is random and names no pattern');
  });

  it('refuses a clock rule with no pattern, naming its field', () => {
    expect(() =>
      normalise({ a: 'x' }, { rules: [{ field: 'a', form: 'clock' }] }, ADDRESS),
    ).toThrow('the rule of a is clock and names no pattern');
  });

  it.each([
    ['a Headers object', { h: new Headers({ a: 'b' }) }, 'the value at "h"'],
    ['an undefined value', { u: undefined }, 'the value at "u"'],
    ['a non-finite number', { n: Number.NaN }, 'the value at "n"'],
    ['a Map', { m: new Map() }, 'the value at "m"'],
  ])('refuses %s, naming its path', (_name, seen, path) => {
    expect(() => normalise(seen, {}, ADDRESS)).toThrow(path);
  });
});

describe('the clock rules of the time fields', () => {
  const day = clockNow().toISOString().slice(0, 10);

  it('gives two times of day on the clock day equal values', () => {
    const first = normalise(
      { createdAt: `${day}T09:00:00+00:00` },
      { rules: timeRules() },
      ADDRESS,
    );
    const second = normalise(
      { createdAt: `${day}T17:30:00+00:00` },
      { rules: timeRules() },
      ADDRESS,
    );
    expect(first.value).toStrictEqual({ createdAt: `${day}T<clock>+00:00` });
    expect(second.value).toStrictEqual(first.value);
    expect(first.replaced).toMatchObject({ 'clock:createdAt': 1 });
  });

  it('keeps a time on the next day exact, so it differs from one on the clock day', () => {
    const today = normalise(
      { updatedAt: `${day}T09:00:00+00:00` },
      { rules: timeRules() },
      ADDRESS,
    );
    const nextDay = normalise(
      { updatedAt: '2026-01-16T09:00:00+00:00' },
      { rules: timeRules() },
      ADDRESS,
    );
    expect(nextDay.value).not.toStrictEqual(today.value);
    expect(nextDay.value).toStrictEqual({ updatedAt: '2026-01-16T09:00:00+00:00' });
  });

  it('keeps the exact time of a seeded record on an earlier day', () => {
    const seeded = normalise({ createdAt: '2020-01-01 10:00:00' }, { rules: timeRules() }, ADDRESS);
    const other = normalise({ createdAt: '2020-01-01 11:00:00' }, { rules: timeRules() }, ADDRESS);
    expect(seeded.value).toStrictEqual({ createdAt: '2020-01-01 10:00:00' });
    expect(other.value).not.toStrictEqual(seeded.value);
  });

  it('covers a time field inside a list item', () => {
    const { value } = normalise(
      { rows: [{ version: `${day} 08:15:00` }] },
      { rules: timeRules() },
      ADDRESS,
    );
    expect(value).toStrictEqual({ rows: [{ version: `${day} <clock>` }] });
  });
});

describe('the compare', () => {
  it('gives no difference for equal values', () => {
    expect(compare({ a: [1, { b: null }] }, { a: [1, { b: null }] })).toStrictEqual([]);
  });

  it('gives one difference for a changed value, with its path, and lists by position', () => {
    expect(compare({ a: { b: 100 } }, { a: { b: 101 } })).toStrictEqual([
      { path: 'a.b', expected: 100, actual: 101 },
    ]);
    expect(compare([1, 2], [1, 3])).toStrictEqual([{ path: '1', expected: 2, actual: 3 }]);
  });

  it('gives one difference for an added value and one for a removed value', () => {
    expect(compare({}, { a: 1 })).toStrictEqual([{ path: 'a', actual: 1 }]);
    expect(compare({ a: 1 }, {})).toStrictEqual([{ path: 'a', expected: 1 }]);
  });

  it('tells null from a missing value', () => {
    expect(compare({ a: null }, {})).toStrictEqual([{ path: 'a', expected: null }]);
    expect(compare({ a: null }, { a: null })).toStrictEqual([]);
  });
});

describe('the records of a recording', () => {
  it('are ignored by the format check', async () => {
    const result = await runCommand(
      join(BIN, 'prettier'),
      ['--file-info', 'test/parity/area/records/x.json'],
      ROOT,
    );
    expect(JSON.parse(result.output)).toMatchObject({ ignored: true });
  });
});
