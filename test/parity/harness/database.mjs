import { targetOf } from '../settings.mjs';
import { runIn } from '../services.mjs';

// The one path to the old API's database: reads and writes run through legacy-db, one psql call each.
// The new target is refused before any command runs.

/**
 * Reads rows of the old API's database. PostgreSQL answers the rows as one JSON array (`json_agg`, so
 * no row gives `[]`), and a date or a timestamp comes back as a string.
 * @param {string} sql one query, with or without a trailing semicolon
 * @returns {Promise<Record<string, unknown>[]>}
 */
export async function rows(sql) {
  // The query ends on its own line, so a trailing `--` comment in sql cannot swallow the `) q`.
  const body = sql.trim().replace(/;$/, '');
  const wrapped = `select coalesce(json_agg(q), '[]') from (\n${body}\n) q`;
  return JSON.parse(await psql(wrapped, ['-tA']));
}

/**
 * Runs data-changing statements of the old API's database, one psql call.
 * @param {string} sql one or more statements, separated by semicolons
 * @returns {Promise<string>} what the statements print, such as the ids of a RETURNING clause
 */
export async function write(sql) {
  return (await psql(sql, ['-q', '-tA'])).trim();
}

// The name the portal's fixtures were written with: the same call as write, so they need no change.
export { write as execute };

/**
 * @param {string} sql
 * @param {string[]} flags psql flags, before the statement
 * @returns {Promise<string>} the output of psql
 */
async function psql(sql, flags) {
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
    ...flags,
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
