import { rows, runSql } from '../harness/database.mjs';
import type { Rule } from '../harness/normalise.mjs';
import { timeRule } from './session.js';

// The helpers the write specs share: the headers that ask for plain JSON answers, the id of an
// answer, the backdating that makes a write's new time show, the reads of what a write changed, and
// the time rules of the answer bodies.

// Asks the old API for plain JSON, so an error answer is read as its own fields.
export const JSON_HEADERS = { accept: 'application/json' };

// The highest id of the snapshot's history rows: a row above it was written by the scenario.
const SNAPSHOT_HISTORY_MAX = 427;

// The date that updated_at is set to before a write, so a write that sets it shows in the reads.
const BACKDATED = '2000-01-01';

export function idOf(response: { body: unknown }): string {
  return String((response.body as { id: number }).id);
}

// Sets updated_at of every row of the tables to the backdated date.
export async function backdate(tables: string[]): Promise<void> {
  await runSql(tables.map((table) => `UPDATE ${table} SET updated_at = '${BACKDATED}'`).join('; '));
}

// The rows of a table that a write changed: those whose updated_at is no longer backdated.
export function changedRows(table: string, columns = '*') {
  return rows(`SELECT ${columns} FROM ${table} WHERE updated_at <> '${BACKDATED}' ORDER BY id`);
}

// The old API's user writes check the account they are signed in as, not only the user they name:
// POST /users answers the signed-in user and writes no user, and PUT /users/{id} validates the
// signed-in account. The demo account's username is not an email, so it gets one here, and a write
// that acts on it passes the username rule.
export const ADMIN_EMAIL = 'admin@example.test';

export function giveDemoAnEmail() {
  return runSql(
    `UPDATE "user" SET username = '${ADMIN_EMAIL}', email = '${ADMIN_EMAIL}' WHERE username = 'demo'`,
  );
}

// The history rows that a scenario added, above the snapshot's highest id. Their version is the time
// they were logged in seconds, which moves with the fake clock, so the record keeps whether it is
// the logged time instead. The time of day of a refresh token's expiry moves the same way, so the
// read keeps its day and shows its time as <time>.
export function addedHistory() {
  return rows(`
SELECT id, action, logged_at, object_id, object_class,
  regexp_replace(data, '(s:5:"valid";s:19:"[0-9-]+ )[0-9:]+', '\\1<time>') AS data, username,
  version = extract(epoch FROM logged_at)::bigint AS version_is_logged_at
FROM history WHERE id > ${String(SNAPSHOT_HISTORY_MAX)} ORDER BY id`);
}

// The rules of the added history rows at `path`: their logged time, and the refresh token of a
// refresh token's data, which is random. Its expiry is read as <time> by addedHistory.
export function historyRules(path: string): Rule[] {
  return [
    timeRule(`${path}.*.logged_at`),
    {
      field: `${path}.*.data`,
      form: 'random',
      pattern: '(?<="refreshToken";s:128:")[0-9a-f]{128}',
    },
  ];
}

// The host of a URL, which is the old system's address in a run and differs on each target. A
// message or a trace may hold it in the middle of its text, so a pattern replaces it wherever it is.
export const ADDRESS_PATTERN = 'https?://[^/"\\s]+';

// The rules of the framework's error trace at the answer `at`: the ids of its cache keys and debug
// traces are random, so each is replaced, the host of each request's URI is the target's address, so
// it is replaced too, and the rest of the trace is kept as it is.
export function traceRules(at: string): Rule[] {
  return [
    { field: `${at}.body.trace.*.args.*.*.cache_key.*`, form: 'random', pattern: '[0-9a-f]{32}' },
    {
      field: `${at}.body.trace.*.args.*.*.debug_trace_id.*`,
      form: 'random',
      pattern: '[0-9a-f]{13}',
    },
    { field: `${at}.body.trace.*.args.*.*.uri.*`, form: 'random', pattern: ADDRESS_PATTERN },
  ];
}

// The rules of the cookie of the answer at `path`: its redirect cookie holds the token of the
// request, which is random, and the rest of the cookie is kept.
export function cookieRules(path: string): Rule[] {
  return [
    {
      field: `${path}.headers.set-cookie`,
      form: 'random',
      pattern: '(?<=%22token%22%3A%22)[0-9a-f]+(?=%22)',
    },
  ];
}

// The time rules of an answer body at each path: its own createdAt and updatedAt, and those of the
// objects it carries (a module of a role, the roles of a group, the groups of a user). The fake
// clock moves, so a time of the day is not the same on two runs, and each one is replaced.
export function bodyTimes(bodies: string[]): Rule[] {
  const prefixes = bodies.flatMap((body) => [
    body,
    `${body}.module`,
    `${body}.groups.*`,
    `${body}.roles.*`,
    `${body}.roles.*.module`,
  ]);
  return prefixes.flatMap((prefix) => [
    timeRule(`${prefix}.createdAt`),
    timeRule(`${prefix}.updatedAt`),
  ]);
}
