import { beforeAll, describe, it } from 'vitest';
import { execute } from '../harness/database.mjs';
import { row } from '../harness/row.mjs';
import { principalWith } from '../harness/session.mjs';
import { capture, rules } from './capture.mjs';
import { userLikeDemoSql } from './task-fixtures.mjs';
import { nestedRules } from './task-rules.mjs';

// Order of the task list. The tests only read. The sort rows use three tasks with one name marker,
// A (the lowest id), B and C. Their name order is B, C, A and their id order is A, B, C. Every other
// sort key orders them differently from both: statuses, projects, client names, assignees (C has
// none), times, deadlines and stamps. The tie row uses its own marker: two tasks with one equal
// deadline, which the old code does not order among themselves.
const SEED_STAMP = '2026-01-15 12:00:01';

const ARRANGE = `
  insert into client (id, name, description, username, password, token, token_created_at,
    created_at, updated_at, created_by, updated_by, is_active)
  values (nextval('client_id_seq'), 'Ash Client', null, 'ash@example.test', 'x', null, null,
      '${SEED_STAMP}', '${SEED_STAMP}', null, null, true),
    (nextval('client_id_seq'), 'Birch Client', null, 'birch@example.test', 'x', null, null,
      '${SEED_STAMP}', '${SEED_STAMP}', null, null, true),
    (nextval('client_id_seq'), 'Cedar Client', null, 'cedar@example.test', 'x', null, null,
      '${SEED_STAMP}', '${SEED_STAMP}', null, null, true);
  insert into project (id, client_id, status_id, type_id, name, description, created_at,
    updated_at, created_by, updated_by, is_active)
  values (nextval('project_id_seq'), (select id from client where name = 'Cedar Client'), 1, 1,
      'Ash Project', null, '${SEED_STAMP}', '${SEED_STAMP}', null, null, true),
    (nextval('project_id_seq'), (select id from client where name = 'Ash Client'), 1, 1,
      'Birch Project', null, '${SEED_STAMP}', '${SEED_STAMP}', null, null, true),
    (nextval('project_id_seq'), (select id from client where name = 'Birch Client'), 1, 1,
      'Cedar Project', null, '${SEED_STAMP}', '${SEED_STAMP}', null, null, true);
  ${userLikeDemoSql({ username: 'otto', name: 'Otto Order', stamp: SEED_STAMP })}
  insert into task (id, project_id, assignee_id, status_id, name, description, deadline,
    time_estimated, time_spent, google_event_id, created_at, updated_at, created_by, updated_by,
    is_active)
  values (nextval('task_id_seq'), (select id from project where name = 'Cedar Project'),
      (select id from "user" where username = 'otto'), 2, 'Orderprobe Charlie', null, '2026-03-12',
      180, 300, null, '2026-02-12 08:00:00', '2026-02-01 08:00:00', null, null, true),
    (nextval('task_id_seq'), (select id from project where name = 'Birch Project'),
      (select id from "user" where username = 'demo'), 3, 'Orderprobe Alpha', null, '2026-03-20',
      300, 120, null, '2026-02-05 08:00:00', '2026-02-28 08:00:00', null, null, true),
    (nextval('task_id_seq'), (select id from project where name = 'Ash Project'),
      null, 1, 'Orderprobe Bravo', null, '2026-03-05', 60, 30, null,
      '2026-02-20 08:00:00', '2026-02-12 08:00:00', null, null, true),
    (nextval('task_id_seq'), (select id from project where name = 'Ash Project'),
      (select id from "user" where username = 'demo'), 1, 'Ordertie One', null, '2026-04-01',
      60, 30, null, '${SEED_STAMP}', '${SEED_STAMP}', null, null, true),
    (nextval('task_id_seq'), (select id from project where name = 'Birch Project'),
      (select id from "user" where username = 'demo'), 1, 'Ordertie Two', null, '2026-04-01',
      90, 30, null, '${SEED_STAMP}', '${SEED_STAMP}', null, null, true),
    (nextval('task_id_seq'), (select id from project where name = 'Cedar Project'),
      (select id from "user" where username = 'demo'), 1, 'Ordertie Three', null, '2026-04-09',
      120, 30, null, '${SEED_STAMP}', '${SEED_STAMP}', null, null, true);
`;

// The sort rows: each sorts the three markers ascending and descending, by the field named.
const SORTS = [
  ['work-task-order-id', 'id'],
  ['work-task-order-name', 'name'],
  ['work-task-order-status-id', 'status.id'],
  ['work-task-order-project-name', 'project.name'],
  ['work-task-order-project-client-name', 'project.client.name'],
  ['work-task-order-assignee-name', 'assignee.name'],
  ['work-task-order-time-estimated', 'timeEstimated'],
  ['work-task-order-time-spent', 'timeSpent'],
  ['work-task-order-deadline', 'deadline'],
  ['work-task-order-created-at', 'createdAt'],
  ['work-task-order-updated-at', 'updatedAt'],
];

const options = { rules: [...rules, ...nestedRules(rules)] };
const unordered = { ...options, unordered: ['body.hydra:member'] };

describe('work task list order', () => {
  let token: string;

  beforeAll(async () => {
    await execute(ARRANGE);
    token = await principalWith(['ROLE_TASK_LIST']);
  });

  it('work-task-order-default-id-desc', async () => {
    await row('work-task-order-default-id-desc', () => capture('/tasks', { token }), options);
  });

  it.each(SORTS)('%s', async (id, field) => {
    await row(
      id,
      async () => ({
        asc: await capture(`/tasks?name=orderprobe&order[${field}]=asc`, { token }),
        desc: await capture(`/tasks?name=orderprobe&order[${field}]=desc`, { token }),
      }),
      options,
    );
  });

  it('work-task-order-direction-invalid-ignored', async () => {
    await row(
      'work-task-order-direction-invalid-ignored',
      () => capture('/tasks?order[id]=sideways', { token }),
      options,
    );
  });

  // The members are compared as a set, but the deadlines are kept in the order they were answered,
  // so the sort itself is still proven.
  it('work-task-order-ties-unordered', async () => {
    await row(
      'work-task-order-ties-unordered',
      async () => {
        const answer = await capture('/tasks?name=ordertie&order[deadline]=asc', { token });
        const members = (answer.body as { 'hydra:member': { deadline: string }[] })['hydra:member'];
        return { ...answer, sortKeys: members.map((member) => member.deadline) };
      },
      unordered,
    );
  });
});
