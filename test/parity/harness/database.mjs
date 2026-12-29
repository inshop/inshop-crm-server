import { targetOf } from '../settings.mjs';
import { runIn } from '../services.mjs';

// The one path to the old API's database through legacy-db, in one psql call per statement. Each call
// stops at its first error, and a failure throws with the error output.
/**
 * @param {string} sql one statement or script, run as one psql command
 * @returns {Promise<string>} what psql printed
 */
export async function execute(sql) {
  if (targetOf() === 'new') {
    throw new Error(
      'PARITY_TARGET=new has no database yet: a database call needs the legacy target',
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

// Reads rows of the old API's database. PostgreSQL answers the rows as one JSON array, so each row
// is an object, and a date or a timestamp comes back as a string.
/**
 * @param {string} sql one query, with or without a trailing semicolon
 * @returns {Promise<Record<string, unknown>[]>}
 */
export async function rows(sql) {
  // The query ends on its own line, so a trailing `--` comment in sql cannot swallow the `) q`.
  const body = sql.trim().replace(/;$/, '');
  return JSON.parse(await execute(`select coalesce(json_agg(q), '[]') from (\n${body}\n) q`));
}
