import { targetOf } from '../settings.mjs';
import { runIn } from '../services.mjs';

// Runs SQL in legacy-db through one psql call and returns its output. A failed call throws with
// psql's error output. The new target has no database yet, so it is refused before any command.
/**
 * @param {string} sql
 * @returns {Promise<string>}
 */
async function psql(sql) {
  if (targetOf() === 'new') {
    throw new Error(
      'PARITY_TARGET=new has no database yet: a database read needs the legacy target',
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

// Reads rows of the old API's database through legacy-db, in one psql call. PostgreSQL answers the
// rows as one JSON array, so each row is an object, and a date or a timestamp comes back as a string.
/**
 * @param {string} sql one query, with or without a trailing semicolon
 * @returns {Promise<Record<string, unknown>[]>}
 */
export async function rows(sql) {
  // The query ends on its own line, so a trailing `--` comment in sql cannot swallow the `) q`.
  const body = sql.trim().replace(/;$/, '');
  const query = `select coalesce(json_agg(q), '[]') from (\n${body}\n) q`;
  return JSON.parse(await psql(query));
}

// Runs one or more statements of the old API's database in one psql call. PostgreSQL runs the
// statements of one call as one transaction, and the answer holds no rows.
/**
 * @param {string} sql
 * @returns {Promise<void>}
 */
export async function execute(sql) {
  await psql(sql);
}
