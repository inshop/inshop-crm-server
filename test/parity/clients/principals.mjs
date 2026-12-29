import { write } from '../harness/database.mjs';
import { send } from '../http.mjs';

// The principals of a clients spec: demo, who holds every role of the snapshot, and users that
// hold exactly the roles a spec names. Each signs in through POST /login.
const DEMO_PASSWORD = 'demo';
const NAME = /^[a-z][a-z0-9-]{2,30}$/;
const ROLE = /^ROLE_[A-Z_]+$/;

/**
 * Signs in and returns the bearer token; a refused sign-in throws.
 * @param {string} username
 * @param {string} [password]
 * @returns {Promise<string>}
 */
export async function signIn(username, password = DEMO_PASSWORD) {
  const answer = await send('/login', { method: 'POST', body: { username, password } });
  if (answer.status !== 200 || typeof answer.body?.token !== 'string') {
    throw new Error(`sign-in of ${username} answered ${String(answer.status)}`);
  }
  return answer.body.token;
}

/**
 * Makes users, each with a group of exactly its roles and the password of demo, in one psql call,
 * then signs each one in.
 * @param {[string, string[]][]} specs a lower-case user name and its role names, e.g. ROLE_CLIENT_LIST
 * @returns {Promise<string[]>} the bearer token of each user, in the order given
 */
export async function principalsWith(specs) {
  for (const [name, roles] of specs) {
    if (!NAME.test(name)) {
      throw new Error(`the user name ${name} is not lower-case letters, digits or dashes`);
    }
    for (const role of roles) {
      if (!ROLE.test(role)) {
        throw new Error(`${role} is not a role name`);
      }
    }
  }
  await write(specs.map(([name, roles]) => insertSql(name, roles)).join(';\n'));
  return Promise.all(specs.map(([name]) => signIn(name)));
}

/**
 * Makes one user with exactly these roles, and signs it in.
 * @param {string} name a lower-case user name
 * @param {string[]} roles role names, each as the snapshot names it
 * @returns {Promise<string>} the bearer token
 */
export async function principalWith(name, roles) {
  const [token] = await principalsWith([[name, roles]]);
  return token;
}

// One statement: the group, its roles and the user, joined in order by data-modifying CTEs.
function insertSql(name, roles) {
  const list = roles.map((role) => `'${role}'`).join(', ');
  return `with g as (
  insert into "group" (id, name, created_at, updated_at, is_active) values (nextval('group_id_seq'), '${name}', now(), now(), true) returning id
), gr as (
  insert into group_role (group_id, role_id) select g.id, r.id from g, role r where r.role = any(array[${list}]::text[]) returning group_id
), u as (
  insert into "user" (id, language_id, username, password, name, email, is_google_sync_enabled, created_at, updated_at, is_active)
  select nextval('user_id_seq'), language_id, '${name}', password, '${name}', '${name}@example.test', false, now(), now(), true
  from "user" where username = 'demo' returning id
)
insert into user_group (user_id, group_id) select u.id, g.id from u, g`;
}
