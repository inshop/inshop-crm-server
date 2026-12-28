import { existsSync, readdirSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import { coverage } from '../harness/coverage.mjs';
import { rows } from '../harness/database.mjs';
import { runIn } from '../services.mjs';

// The coverage list against the old API: every route, command and table of the old system is
// named by the entry of some row. It reads the old system only and records nothing. The reads
// run once each, at the top of the file, so runIn's own time limit bounds them.
process.env.PARITY_TARGET = 'legacy';

const PARITY = resolve(import.meta.dirname, '..');
const TABLES_SQL =
  "select table_name from information_schema.tables where table_schema = 'public' and table_type = 'BASE TABLE'";

// The stdout of a listing, which fails when the command exits non-zero, times out or prints nothing.
async function listing(args: string[]): Promise<string> {
  const result = await runIn('legacy-php', args);
  if (result.timedOut || result.exitCode !== 0) {
    throw new Error(
      `${args.join(' ')} exited ${String(result.exitCode)}${result.timedOut ? ' (timed out)' : ''}: ${result.stderr.trim()}`,
    );
  }
  if (result.stdout.trim() === '') {
    throw new Error(`${args.join(' ')} printed no listing`);
  }
  return result.stdout;
}

const areas = readdirSync(PARITY).filter((name) => existsSync(join(PARITY, name, 'target')));

// An entry is a comma-separated list of names, each optionally in backticks. Names match whole.
const named = new Set(
  areas.flatMap((area) =>
    [...coverage(area).rows.values()].flatMap((row) =>
      row.entry
        .replaceAll('`', '')
        .split(',')
        .map((name) => name.trim()),
    ),
  ),
);

const routes = Object.keys(
  JSON.parse(await listing(['php', 'bin/console', 'debug:router', '--format=json'])) as object,
);
const commands = (
  JSON.parse(await listing(['php', 'bin/console', 'list', '--format=json'])) as {
    commands: { name: string }[];
  }
).commands.map((command) => command.name);
const tables = (await rows(TABLES_SQL)).map((row) => String(row.table_name));

describe('coverage of the old API', () => {
  it('names every route of the router in some row', () => {
    expect(routes.length).toBeGreaterThan(0);
    expect(routes.filter((name) => !named.has(name))).toStrictEqual([]);
  });

  it('names every command of the command list in some row', () => {
    expect(commands.length).toBeGreaterThan(0);
    expect(commands.filter((name) => !named.has(name))).toStrictEqual([]);
  });

  it('names every table of the database in some row', () => {
    expect(tables.length).toBeGreaterThan(0);
    expect(tables.filter((name) => !named.has(name))).toStrictEqual([]);
  });
});
