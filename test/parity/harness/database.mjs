import { targetOf } from '../settings.mjs';
import { runIn } from '../services.mjs';

// Reads rows of the old API's database through legacy-db, in one psql call. PostgreSQL answers the
// rows as one JSON array, so each row is an object, and a date or a timestamp comes back as a string.
/**
 * @param {string} sql one query, with or without a trailing semicolon
 * @returns {Promise<Record<string, unknown>[]>}
 */
export async function rows(sql) {
  if (targetOf() === 'new') {
    throw new Error(
      'PARITY_TARGET=new has no database yet: a database read needs the legacy target',
    );
  }
  // The query ends on its own line, so a trailing `--` comment in sql cannot swallow the `) q`.
  const body = sql.trim().replace(/;$/, '');
  const query = `select coalesce(json_agg(q), '[]') from (\n${body}\n) q`;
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
    query,
  ]);
  if (result.exitCode !== 0) {
    throw new Error(`psql exited ${String(result.exitCode)}: ${result.stderr.trim()}`);
  }
  return JSON.parse(result.stdout);
}
