import { clockNow } from '../clock.mjs';
import { runSql } from '../harness/database.mjs';
import type { Rule } from '../harness/normalise.mjs';
import { joinPath } from '../harness/values.mjs';
import { send } from '../http.mjs';
import { baseUrl } from '../settings.mjs';

// The one shared helper of the accounts specs: it signs in, makes the accounts a scenario needs,
// and gives the plain data and the normaliser rules of a sign-in answer. A spec adds its own rules.

type Sent = Awaited<ReturnType<typeof send>>;

// The headers an answer keeps: its type, caching, redirects, cookies, authentication and CORS.
const KEPT_HEADER =
  /^(content-type|cache-control|location|set-cookie|www-authenticate|access-control-.+)$/;

// The refresh token as the old code makes it: 128 lowercase hex digits.
export const REFRESH_TOKEN = '[0-9a-f]{128}';
// The target's address as a regular expression. Its error pages print it in their text, and it is
// whatever PARITY_URL or the target's default names, so the pattern is built from baseUrl().
export const ADDRESS_PATTERN = baseUrl().replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
// The old admin asks for JSON, so an error answer is asked for as JSON too: the HTML page of the
// dev build prints a log whose times of day move with the clock, which no rule can hold.
export const JSON_ACCEPT = { accept: 'application/json' };
// The stored refresh tokens, with the columns a refresh spec compares.
export const STORED_REFRESH_TOKENS = `select username, refresh_token, valid::date::text as valid from refresh_tokens order by id`;

export function signIn(username: string, password: string): Promise<Sent> {
  return send('/login', { method: 'POST', body: { username, password } });
}

// The answer as plain data: its status, the headers it keeps as an object, and its body.
export function answer(response: Sent) {
  const headers: Record<string, string> = {};
  response.headers.forEach((value, name) => {
    if (KEPT_HEADER.test(name)) {
      headers[name] = value;
    }
  });
  return { status: response.status, headers, body: response.body };
}

// The rules of a sign-in answer at path `at`: its token, whose claims and lifetime stay recorded,
// and its refresh token, which is random.
export function loginRules(at: string): Rule[] {
  const body = joinPath(at, 'body');
  return [
    { field: joinPath(body, 'token'), form: 'token' },
    { field: joinPath(body, 'refresh_token'), form: 'random', pattern: REFRESH_TOKEN },
  ];
}

// A date-time of this field on the clock day is replaced by `<time>`.
export function timeRule(field: string): Rule {
  return { field, form: 'time', day: clockNow().toISOString().slice(0, 10) };
}

// The rules of a user list answer at path `at`: its times on the clock day, and its password hashes.
export function userListRules(at: string): Rule[] {
  const member = `${at}.body.hydra:member.*`;
  return [
    timeRule(`${member}.createdAt`),
    timeRule(`${member}.updatedAt`),
    timeRule(`${member}.groups.*.createdAt`),
    timeRule(`${member}.groups.*.updatedAt`),
    { field: `${member}.password`, form: 'hash' },
  ];
}

// Makes one user, one group, their link and one group_role row for each role named, in one
// statement. The ids come from the sequences, and the user copies the demo user's language and
// password hash, so the account signs in with the password demo. Names come from the ids.
export async function makeAccount({
  roles,
  active,
}: {
  roles: string[];
  active: boolean;
}): Promise<{ userId: string; groupId: string; username: string }> {
  const list = roles.length > 0 ? roles.map(quote).join(', ') : 'NULL';
  const output = (await runSql(accountStatement(list, active))).trim();
  const [userId, username, groupId, linked] = output.split('|');
  // A missing count reads as NaN, which differs from every role count.
  if (Number(linked) !== roles.length) {
    throw new Error(`the account was not made with ${String(roles.length)} roles: ${output}`);
  }
  return { userId, groupId, username };
}

function quote(value: string): string {
  return `'${value.replaceAll("'", "''")}'`;
}

// `list` is the SQL list of role names, or NULL, which matches no role.
function accountStatement(list: string, active: boolean): string {
  return `
WITH
  uid AS (SELECT nextval('user_id_seq') AS id),
  gid AS (SELECT nextval('group_id_seq') AS id),
  demo AS (SELECT language_id, password FROM "user" WHERE username = 'demo'),
  u AS (
    INSERT INTO "user" (id, username, email, name, password, language_id, is_active, created_at, updated_at)
    SELECT uid.id, 'user' || uid.id, 'user' || uid.id || '@example.test', 'User ' || uid.id,
      demo.password, demo.language_id, ${String(active)}, now(), now()
    FROM uid, demo
    RETURNING id, username
  ),
  g AS (
    INSERT INTO "group" (id, name, is_active, created_at, updated_at)
    SELECT gid.id, 'group' || gid.id, ${String(active)}, now(), now() FROM gid
    RETURNING id
  ),
  ug AS (
    INSERT INTO user_group (user_id, group_id) SELECT u.id, g.id FROM u, g RETURNING 1
  ),
  gr AS (
    INSERT INTO group_role (group_id, role_id)
    SELECT g.id, role.id FROM g JOIN role ON role.role IN (${list}) RETURNING 1
  )
SELECT u.id, u.username, g.id, (SELECT count(*) FROM gr) FROM u, g;`;
}
