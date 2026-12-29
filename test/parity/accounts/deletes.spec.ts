import { beforeEach, describe, it } from 'vitest';
import { rows, runSql } from '../harness/database.mjs';
import type { Rule } from '../harness/normalise.mjs';
import { row } from '../harness/row.mjs';
import { send } from '../http.mjs';
import { restoreSnapshot } from '../snapshot.mjs';
import { answer, makeAccount, signIn, timeRule } from './session.js';

// A delete of a record with items in one of its collection associations is sent for each such
// association, and a delete of a record with none is sent for each resource. The old code decides
// which deletes are refused and which remove the record with its links; the record shows which.
// Each delete works on its own records, so no later delete removes a link that an earlier one kept.

// A bcrypt hash, as the history rows of a user hold it inside their data.
const BCRYPT = '\\$2[aby]\\$\\d{2}\\$[./A-Za-z0-9]{53}';
const OLD = "timestamp '2010-01-01'";

interface Ids {
  userWithGroups: string;
  groupOfUser: string;
  userOfGroup: string;
  groupOfOtherUser: string;
  bareUser: string;
  bareGroup: string;
  rolesGroup: string;
  bareModule: string;
  rolesModule: string;
  bareRole: string;
  inGroupRole: string;
  moduleRole: string;
  linkedRole: string;
  taskOwner: string;
  taskItem: string;
}

let ids: Ids;

// Seeds the records with no link, and the links the refused deletes need. The statement returns the
// ids of the records, in the order of the destructuring in beforeEach.
const SEED_SQL = `
WITH
  demo AS (SELECT language_id, password FROM "user" WHERE username = 'demo'),
  bare_user AS (SELECT nextval('user_id_seq') AS id),
  bare_group AS (SELECT nextval('group_id_seq') AS id),
  roles_group AS (SELECT nextval('group_id_seq') AS id),
  bare_module AS (SELECT nextval('module_id_seq') AS id),
  roles_module AS (SELECT nextval('module_id_seq') AS id),
  bare_role AS (SELECT nextval('role_id_seq') AS id),
  in_group_role AS (SELECT nextval('role_id_seq') AS id),
  module_role AS (SELECT nextval('role_id_seq') AS id),
  linked_role AS (SELECT nextval('role_id_seq') AS id),
  new_user AS (
    INSERT INTO "user" (id, language_id, username, password, name, email, created_at, updated_at, is_active)
    SELECT bare_user.id, demo.language_id, 'bare-user-' || bare_user.id, demo.password,
      'bare user ' || bare_user.id, 'bare-user-' || bare_user.id || '@example.test', ${OLD}, ${OLD}, true
    FROM bare_user, demo RETURNING 1
  ),
  new_groups AS (
    INSERT INTO "group" (id, name, created_at, updated_at, is_active)
    SELECT bare_group.id, 'bare group ' || bare_group.id, ${OLD}, ${OLD}, true FROM bare_group
    UNION ALL
    SELECT roles_group.id, 'roles group ' || roles_group.id, ${OLD}, ${OLD}, true FROM roles_group
    RETURNING 1
  ),
  new_modules AS (
    INSERT INTO module (id, name, created_at, updated_at, is_active)
    SELECT bare_module.id, 'bare module ' || bare_module.id, ${OLD}, ${OLD}, true FROM bare_module
    UNION ALL
    SELECT roles_module.id, 'roles module ' || roles_module.id, ${OLD}, ${OLD}, true FROM roles_module
    RETURNING 1
  ),
  new_roles AS (
    INSERT INTO role (id, module_id, name, role, created_at, updated_at, is_active)
    SELECT bare_role.id, NULL::integer, 'bare role ' || bare_role.id, 'ROLE_BARE_' || bare_role.id, ${OLD}, ${OLD}, true
    FROM bare_role
    UNION ALL
    SELECT in_group_role.id, NULL::integer, 'in group role ' || in_group_role.id,
      'ROLE_IN_GROUP_' || in_group_role.id, ${OLD}, ${OLD}, true FROM in_group_role
    UNION ALL
    SELECT module_role.id, roles_module.id, 'module role ' || module_role.id,
      'ROLE_IN_MODULE_' || module_role.id, ${OLD}, ${OLD}, true FROM module_role, roles_module
    UNION ALL
    SELECT linked_role.id, NULL::integer, 'linked role ' || linked_role.id, 'ROLE_LINKED_' || linked_role.id,
      ${OLD}, ${OLD}, true FROM linked_role
    RETURNING 1
  ),
  new_group_roles AS (
    INSERT INTO group_role (group_id, role_id)
    SELECT roles_group.id, in_group_role.id FROM roles_group, in_group_role
    UNION ALL
    SELECT roles_group.id, linked_role.id FROM roles_group, linked_role
    RETURNING 1
  ),
  task_owner AS (SELECT nextval('user_id_seq') AS id),
  task_item AS (SELECT nextval('task_id_seq') AS id),
  new_task_owner AS (
    INSERT INTO "user" (id, language_id, username, password, name, email, created_at, updated_at, is_active)
    SELECT task_owner.id, demo.language_id, 'task-owner-' || task_owner.id, demo.password,
      'task owner ' || task_owner.id, 'task-owner-' || task_owner.id || '@example.test', ${OLD}, ${OLD}, true
    FROM task_owner, demo RETURNING 1
  ),
  new_task AS (
    INSERT INTO task (id, project_id, assignee_id, status_id, name, deadline, time_estimated, time_spent,
      created_at, updated_at, is_active)
    SELECT task_item.id, 1, task_owner.id, 1, 'task ' || task_item.id, ${OLD}, 60, 0, ${OLD}, ${OLD}, true
    FROM task_item, task_owner RETURNING 1
  )
SELECT concat_ws('|', (SELECT id FROM bare_user), (SELECT id FROM bare_group), (SELECT id FROM roles_group),
  (SELECT id FROM bare_module), (SELECT id FROM roles_module), (SELECT id FROM bare_role),
  (SELECT id FROM in_group_role), (SELECT id FROM module_role), (SELECT id FROM linked_role),
  (SELECT id FROM task_owner), (SELECT id FROM task_item));`;

// The deletes, each named for the association it tests: "with" holds items of that association,
// "without" holds none. Each one works on records that no other delete of this test touches.
function deleteRequests(from: Ids): [string, string][] {
  return [
    ['users-with-groups', `/users/${from.userWithGroups}`],
    ['users-without-groups', `/users/${from.bareUser}`],
    ['groups-with-users', `/groups/${from.groupOfOtherUser}`],
    ['groups-with-roles', `/groups/${from.rolesGroup}`],
    ['groups-without-links', `/groups/${from.bareGroup}`],
    ['modules-with-roles', `/modules/${from.rolesModule}`],
    ['modules-without-roles', `/modules/${from.bareModule}`],
    ['roles-with-groups', `/roles/${from.linkedRole}`],
    ['roles-without-groups', `/roles/${from.bareRole}`],
    ['users-with-tasks', `/users/${from.taskOwner}`],
  ];
}

// A refused delete answers its error with the old server's stack trace. Its files and lines change
// with any edit of the old code and say nothing of the behavior, so only the rest of the error is kept.
function withoutTrace(seen: ReturnType<typeof answer>): ReturnType<typeof answer> {
  if (typeof seen.body !== 'object' || seen.body === null) {
    return seen;
  }
  const body: Record<string, unknown> = { ...seen.body };
  delete body.trace;
  return { ...seen, body };
}

// The rows of the four resources, their join tables and the task of the user with tasks, read after
// the deletes and limited to the ids the test made. The history rows are those the deletes added,
// after the last id before them.
async function rowsAfter(from: Ids, cutoff: number): Promise<Record<string, unknown>> {
  const users = [from.userWithGroups, from.userOfGroup, from.bareUser, from.taskOwner].join(', ');
  const tasks = from.taskItem;
  const groups = [from.groupOfUser, from.groupOfOtherUser, from.rolesGroup, from.bareGroup].join(
    ', ',
  );
  const modules = [from.rolesModule, from.bareModule].join(', ');
  const roles = [from.inGroupRole, from.moduleRole, from.linkedRole, from.bareRole].join(', ');
  return {
    'rows-user': await rows(
      `SELECT id, username, name, email, is_active, created_at, updated_at FROM "user" WHERE id IN (${users}) ORDER BY id`,
    ),
    'rows-group': await rows(
      `SELECT id, name, is_active, created_at, updated_at FROM "group" WHERE id IN (${groups}) ORDER BY id`,
    ),
    'rows-module': await rows(
      `SELECT id, name, is_active, created_at, updated_at FROM module WHERE id IN (${modules}) ORDER BY id`,
    ),
    'rows-role': await rows(
      `SELECT id, module_id, role, name, is_active, created_at, updated_at FROM role WHERE id IN (${roles}) ORDER BY id`,
    ),
    'rows-task': await rows(
      `SELECT id, project_id, assignee_id, status_id, name, is_active, created_at, updated_at FROM task WHERE id IN (${tasks}) ORDER BY id`,
    ),
    'rows-user-group': await rows(
      `SELECT user_id, group_id FROM user_group WHERE user_id IN (${users}) AND group_id IN (${groups}) ORDER BY user_id, group_id`,
    ),
    'rows-group-role': await rows(
      `SELECT group_id, role_id FROM group_role WHERE group_id IN (${groups}) AND role_id IN (${roles}) ORDER BY group_id, role_id`,
    ),
    'rows-history': await rows(
      `SELECT id, action, logged_at, object_id, object_class, data, username FROM history WHERE id > ${String(cutoff)} ORDER BY id`,
    ),
  };
}

async function capture(): Promise<Record<string, unknown>> {
  const signed = await signIn('demo', 'demo');
  const { token } = signed.body as { token: string };
  const [{ id: cutoff }] = (await rows('SELECT coalesce(max(id), 0) AS id FROM history')) as {
    id: number;
  }[];
  const flat: Record<string, unknown> = {};
  for (const [name, path] of deleteRequests(ids)) {
    flat[name] = withoutTrace(answer(await send(path, { method: 'DELETE', token })));
  }
  return { ...flat, ...(await rowsAfter(ids, cutoff)) };
}

const rules: Rule[] = [
  timeRule('rows-user.*.created_at'),
  timeRule('rows-user.*.updated_at'),
  timeRule('rows-group.*.created_at'),
  timeRule('rows-group.*.updated_at'),
  timeRule('rows-module.*.created_at'),
  timeRule('rows-module.*.updated_at'),
  timeRule('rows-role.*.created_at'),
  timeRule('rows-role.*.updated_at'),
  timeRule('rows-history.*.logged_at'),
  { field: 'rows-history.*.data', form: 'random', pattern: BCRYPT },
];

describe('the accounts deletes', () => {
  beforeEach(async () => {
    await restoreSnapshot();
    // Two linked users, each through makeAccount with its own group. The rest is seeded here.
    const withGroup = await makeAccount({ roles: [], active: true });
    const otherGroup = await makeAccount({ roles: [], active: true });
    const [
      bareUser,
      bareGroup,
      rolesGroup,
      bareModule,
      rolesModule,
      bareRole,
      inGroupRole,
      moduleRole,
      linkedRole,
      taskOwner,
      taskItem,
    ] = (await runSql(SEED_SQL)).trim().split('|');
    ids = {
      userWithGroups: withGroup.userId,
      groupOfUser: withGroup.groupId,
      userOfGroup: otherGroup.userId,
      groupOfOtherUser: otherGroup.groupId,
      bareUser,
      bareGroup,
      rolesGroup,
      bareModule,
      rolesModule,
      bareRole,
      inGroupRole,
      moduleRole,
      linkedRole,
      taskOwner,
      taskItem,
    };
  });

  it('answers each delete, then reads the rows and history the deletes leave', async () => {
    await row('accounts-deletes', capture, { rules });
  });
});
