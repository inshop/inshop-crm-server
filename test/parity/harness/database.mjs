import { targetOf } from '../settings.mjs';
import { runIn } from '../services.mjs';

// Reads rows of the old API's database through legacy-db, in one psql call. PostgreSQL answers the
// rows as one JSON array, so each row is an object, and a date or a timestamp comes back as a string.
/**
 * @param {string} sql one query, with or without a trailing semicolon
 * @returns {Promise<Record<string, unknown>[]>}
 */
export async function rows(sql) {
  // The query ends on its own line, so a trailing `--` comment in sql cannot swallow the `) q`.
  const body = sql.trim().replace(/;$/, '');
  return JSON.parse(await psql(`select coalesce(json_agg(q), '[]') from (\n${body}\n) q`));
}

// Sends one write or statement to the old API's database, for a scenario's setup, through the same
// psql call as rows. It throws with psql's error output when the statement fails.
/**
 * @param {string} sql one statement, with or without a trailing semicolon
 * @returns {Promise<void>}
 */
export async function execute(sql) {
  await psql(sql);
}

// Runs one statement through psql in legacy-db and returns its output, and refuses the new target
// before any command runs.
async function psql(sql) {
  if (targetOf() === 'new') {
    throw new Error(
      'PARITY_TARGET=new has no database yet: a database query needs the legacy target',
    );
  }
  const result = await runIn('legacy-db', [
    'psql',
    '-U',
    'api',
    '-d',
    'api',
    '-tA',
    '-v',
    'ON_ERROR_STOP=1',
    '-c',
    sql,
  ]);
  if (result.exitCode !== 0) {
    throw new Error(`psql exited ${String(result.exitCode)}: ${result.stderr.trim()}`);
  }
  return result.stdout;
}
