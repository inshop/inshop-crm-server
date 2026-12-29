import { targetOf } from '../settings.mjs';
import { runIn } from '../services.mjs';

// The one psql call of the old API's database, through legacy-db. It returns the output of one
// statement, and throws with the error output when psql fails. It refuses the new target before
// any command runs, so reads and writes alike need the legacy target.
/**
 * @param {string} sql one statement, with or without a trailing semicolon
 * @returns {Promise<string>}
 */
export async function runSql(sql) {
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

// Reads rows of the old API's database through runSql, in one psql call. PostgreSQL answers the
// rows as one JSON array, so each row is an object, and a date or a timestamp comes back as a string.
/**
 * @param {string} sql one query, with or without a trailing semicolon
 * @returns {Promise<Record<string, unknown>[]>}
 */
export async function rows(sql) {
  // The query ends on its own line, so a trailing `--` comment in sql cannot swallow the `) q`.
  const body = sql.trim().replace(/;$/, '');
  return JSON.parse(await runSql(`select coalesce(json_agg(q), '[]') from (\n${body}\n) q`));
}
