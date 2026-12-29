import { beforeEach, describe, it } from 'vitest';
import { rows } from '../harness/database.mjs';
import type { Rule } from '../harness/normalise.mjs';
import { row } from '../harness/row.mjs';
import { send } from '../http.mjs';
import { restoreSnapshot } from '../snapshot.mjs';
import { makeAccount, signIn, timeRule } from './session.js';
import { ADMIN_EMAIL, backdate, giveDemoAnEmail, idOf, JSON_HEADERS } from './writes.js';

// A sign-in writes rows, so each test starts from the restored snapshot.
beforeEach(async () => {
  await restoreSnapshot();
});

// The statuses of the requests of one scenario, in order.
type Statuses = { label: string; status: number }[];

// One scenario, run by each test: it makes the users, then modules, roles, groups, updates them and
// removes links, then deletes what the old API accepts and asks for the refused deletes. The users
// are made by makeAccount, as the old API's create of a user writes no user (see writes.ts). The
// demo account gets an email as its username only after that, and the scenario signs in again.
async function scenario(): Promise<Statuses> {
  // One after the other, so the sequences hand out the same ids on every run.
  const userA = await makeAccount({ roles: [], active: true });
  const userB = await makeAccount({ roles: [], active: true });
  const userC = await makeAccount({ roles: [], active: true });
  const userD = await makeAccount({ roles: [], active: true });
  await giveDemoAnEmail();
  const signed = await signIn(ADMIN_EMAIL, 'demo');
  const token = (signed.body as { token: string }).token;

  const statuses: Statuses = [];
  const call = async (
    label: string,
    method: 'POST' | 'PUT' | 'DELETE',
    path: string,
    body?: unknown,
  ) => {
    const response = await send(path, { method, body, token, headers: JSON_HEADERS });
    statuses.push({ label, status: response.status });
    return response;
  };
  const ids = {
    userA: userA.userId,
    userB: userB.userId,
    userC: userC.userId,
    userD: userD.userId,
    groupD: userD.groupId,
  };

  const modA = idOf(await call('create module A', 'POST', '/modules', { name: 'Scenario module' }));
  const modC = idOf(
    await call('create module C', 'POST', '/modules', { name: 'Scenario empty module' }),
  );
  const role = (name: string, code: string) => ({ name, role: code, module: `/modules/${modA}` });
  const roleA = idOf(
    await call('create role A', 'POST', '/roles', role('Scenario list', 'ROLE_SCENARIO_LIST')),
  );
  const roleB = idOf(
    await call('create role B', 'POST', '/roles', role('Scenario show', 'ROLE_SCENARIO_SHOW')),
  );
  const roleC = idOf(
    await call('create role C', 'POST', '/roles', role('Scenario update', 'ROLE_SCENARIO_UPDATE')),
  );
  const groupA = idOf(
    await call('create group A', 'POST', '/groups', {
      name: 'Scenario group',
      roles: [`/roles/${roleA}`, `/roles/${roleB}`],
    }),
  );
  const groupB = idOf(
    await call('create group B', 'POST', '/groups', {
      name: 'Scenario roles group',
      roles: [`/roles/${roleC}`],
    }),
  );

  await backdate(['"user"', '"group"', 'module', 'role']);
  await call('rename module A', 'PUT', `/modules/${modA}`, { name: 'Scenario module renamed' });
  await call('rename role A', 'PUT', `/roles/${roleA}`, { name: 'Scenario list renamed' });
  await call('remove role B from group A', 'PUT', `/groups/${groupA}`, {
    roles: [`/roles/${roleA}`],
  });
  await call('link user A to groups A and B', 'PUT', `/users/${ids.userA}`, {
    groups: [`/groups/${groupA}`, `/groups/${groupB}`],
  });
  await call('remove every group from user B', 'PUT', `/users/${ids.userB}`, { groups: [] });
  await call('remove every group from user C', 'PUT', `/users/${ids.userC}`, { groups: [] });
  await call('rename group D', 'PUT', `/groups/${ids.groupD}`, { name: 'Scenario users renamed' });

  await call('delete user B without groups', 'DELETE', `/users/${ids.userB}`);
  await call('delete user C without groups', 'DELETE', `/users/${ids.userC}`);
  await call('delete module C without roles', 'DELETE', `/modules/${modC}`);
  await call('delete role C in group B', 'DELETE', `/roles/${roleC}`);
  await call('delete group D with user D and no roles', 'DELETE', `/groups/${ids.groupD}`);

  await call('delete user A with groups', 'DELETE', `/users/${ids.userA}`);
  await call('delete group A with roles', 'DELETE', `/groups/${groupA}`);
  await call('delete module A with roles', 'DELETE', `/modules/${modA}`);
  return statuses;
}

// The users' stored hash is replaced, and the times of the rows are replaced where the clock day is.
const RULES: Rule[] = [
  { field: 'rows.*.password', form: 'hash' },
  timeRule('rows.*.created_at'),
  timeRule('rows.*.updated_at'),
];

// Each table is recorded by its own test: the statuses of the scenario, and the rows of that table.
const TABLES: [id: string, query: string][] = [
  ['accounts-table-group', 'SELECT * FROM "group" ORDER BY id'],
  ['accounts-table-group-role', 'SELECT * FROM group_role ORDER BY group_id, role_id'],
  ['accounts-table-module', 'SELECT * FROM module ORDER BY id'],
  ['accounts-table-role', 'SELECT * FROM role ORDER BY id'],
  [
    'accounts-table-user',
    'SELECT id, language_id, username, password, name, email, is_active, created_at, updated_at, created_by, updated_by FROM "user" ORDER BY id',
  ],
  ['accounts-table-user-group', 'SELECT * FROM user_group ORDER BY user_id, group_id'],
];

describe('the tables of the accounts after a scenario of creates, updates and deletes', () => {
  for (const [id, query] of TABLES) {
    it(`records the rows of ${id} and the statuses of the scenario`, async () => {
      await row(id, async () => ({ statuses: await scenario(), rows: await rows(query) }), {
        rules: RULES,
      });
    });
  }
});
