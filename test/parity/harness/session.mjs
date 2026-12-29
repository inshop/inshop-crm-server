import { createHash } from 'node:crypto';
import { send } from '../http.mjs';
import { execute, rows } from './database.mjs';

// Sign-in and principals of the parity suite. A principal is a group with exactly some roles and a
// user in it, made in the old database, so a test signs in with the password of demo.
const FIXED_TIME = '2026-01-15 12:00:00';
const DEMO = 'demo';

/**
 * Signs in at /login and returns the token. A refusal throws, naming its status.
 * @param {string} username
 * @param {string} password
 * @returns {Promise<string>}
 */
export async function signIn(username, password) {
  const answer = await send('/login', { method: 'POST', body: { username, password } });
  if (answer.status !== 200) {
    throw new Error(`POST /login answered ${String(answer.status)}`);
  }
  const token = answer.body?.token;
  if (typeof token !== 'string' || token === '') {
    throw new Error('the answer holds no token');
  }
  return token;
}

/**
 * Returns the token of a user whose group holds exactly these roles. The group and the user are
 * named after the roles, so a repeated call finds them and writes nothing new.
 * @param {string[]} roleNames
 * @returns {Promise<string>}
 */
export async function principalWith(roleNames) {
  const names = [...new Set(roleNames)].sort();
  const roleIds = await roleIdsOf(names);
  const name = principalNameOf(names);
  await execute(principalSql(name, roleIds));
  return signIn(name, DEMO);
}

// The ids of the named roles, read with one query; an empty list reads nothing. An unknown name
// throws before anything is written.
async function roleIdsOf(names) {
  if (names.length === 0) {
    return [];
  }
  const found = await rows(
    `select id, role from role where role in (${names.map(literal).join(', ')})`,
  );
  const known = new Set(found.map((row) => row.role));
  const unknown = names.filter((name) => !known.has(name));
  if (unknown.length > 0) {
    throw new Error(`unknown role: ${unknown.join(', ')}`);
  }
  return found.map((row) => row.id);
}

function principalNameOf(names) {
  const digest = createHash('sha256').update(names.join(',')).digest('hex');
  return `p-${digest.slice(0, 16)}`;
}

// The inserts of one principal, each idempotent. The user copies the password and language of demo.
function principalSql(name, roleIds) {
  const statements = [
    `insert into "group" (id, name, created_at, updated_at, is_active)
     values (nextval('group_id_seq'), ${literal(name)}, '${FIXED_TIME}', '${FIXED_TIME}', true)
     on conflict (name) do nothing`,
  ];
  if (roleIds.length > 0) {
    const values = roleIds.map((id) => `(${String(id)})`).join(', ');
    statements.push(
      `insert into group_role (group_id, role_id)
       select g.id, r.role_id from "group" g cross join (values ${values}) r(role_id)
       where g.name = ${literal(name)}
       on conflict do nothing`,
    );
  }
  statements.push(
    `insert into "user" (id, username, name, email, password, language_id, created_at, updated_at, is_active)
     select nextval('user_id_seq'), ${literal(name)}, ${literal(name)}, ${literal(`${name}@example.test`)},
       d.password, d.language_id, '${FIXED_TIME}', '${FIXED_TIME}', true
     from "user" d where d.username = ${literal(DEMO)}
     on conflict (username) do nothing`,
    `insert into user_group (user_id, group_id)
     select u.id, g.id from "user" u cross join "group" g
     where u.username = ${literal(name)} and g.name = ${literal(name)}
     on conflict do nothing`,
  );
  return statements.map((statement) => `${statement};`).join('\n');
}

// A SQL string literal, with each quote doubled.
function literal(text) {
  return `'${text.replaceAll("'", "''")}'`;
}
