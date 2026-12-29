import { beforeAll, describe, it } from 'vitest';
import { execute } from '../harness/database.mjs';
import { row } from '../harness/row.mjs';
import { principalWith } from '../harness/session.mjs';
import { capture, rules } from './capture.mjs';
import { userLikeDemoSql } from './task-fixtures.mjs';

// Filters of the task list. The tests only read. Each date filter has tasks just before, exactly on
// and just after its boundary, so each operator shows which side it includes. The created and updated
// boundaries sit on 2026-02, away from the seed's 2026-01-15 stamps. All of them are in one client,
// one project and for one assignee, with names no seed task has.
const DEADLINE_DATE = '2026-03-10';
const CREATED_DATE = '2026-02-20';
const UPDATED_DATE = '2026-02-25';
const SEED_STAMP = '2026-01-15 12:00:01';

// name, deadline, created_at, updated_at. The ids are 91 to 99, in this order.
const BOUNDARY_TASKS: [string, string, string, string][] = [
  ['Filter deadline before', '2026-03-09', SEED_STAMP, SEED_STAMP],
  ['Filter deadline on', DEADLINE_DATE, SEED_STAMP, SEED_STAMP],
  ['Filter deadline after', '2026-03-11', SEED_STAMP, SEED_STAMP],
  ['Filter created before', '2026-02-01', '2026-02-19 12:00:00', SEED_STAMP],
  ['Filter created on', '2026-02-01', `${CREATED_DATE} 00:00:00`, SEED_STAMP],
  ['Filter created after', '2026-02-01', '2026-02-21 12:00:00', SEED_STAMP],
  ['Filter updated before', '2026-02-01', SEED_STAMP, '2026-02-24 12:00:00'],
  ['Filter updated on', '2026-02-01', SEED_STAMP, `${UPDATED_DATE} 00:00:00`],
  ['Filter updated after', '2026-02-01', SEED_STAMP, '2026-02-26 12:00:00'],
];

const ARRANGE = `
  insert into client (id, name, description, username, password, token, token_created_at,
    created_at, updated_at, created_by, updated_by, is_active)
  values (nextval('client_id_seq'), 'Vesper Client', null, 'vesper@example.test', 'x', null, null,
    '${SEED_STAMP}', '${SEED_STAMP}', null, null, true);
  insert into project (id, client_id, status_id, type_id, name, description, created_at,
    updated_at, created_by, updated_by, is_active)
  values (nextval('project_id_seq'), (select id from client where name = 'Vesper Client'), 1, 1,
    'Quartz Project', null, '${SEED_STAMP}', '${SEED_STAMP}', null, null, true);
  ${userLikeDemoSql({ username: 'harriet', name: 'Harriet Quill', stamp: SEED_STAMP })}
  insert into task (id, project_id, assignee_id, status_id, name, description, deadline,
    time_estimated, time_spent, google_event_id, created_at, updated_at, created_by, updated_by,
    is_active)
  values ${BOUNDARY_TASKS.map(
    ([name, deadline, created, updated]) =>
      `(nextval('task_id_seq'), (select id from project where name = 'Quartz Project'),
        (select id from "user" where username = 'harriet'), 2, '${name}', null, '${deadline}',
        60, 30, null, '${created}', '${updated}', null, null, true)`,
  ).join(',\n')};
`;

const CASES = [
  ['work-task-filter-id', '/tasks?id=95'],
  ['work-task-filter-name', '/tasks?name=filter'],
  ['work-task-filter-status-id', '/tasks?status.id=2'],
  ['work-task-filter-project-name', '/tasks?project.name=quartz'],
  ['work-task-filter-project-client-name', '/tasks?project.client.name=vesper'],
  ['work-task-filter-assignee-name', '/tasks?assignee.name=harriet'],
  ['work-task-filter-deadline-before', `/tasks?deadline[before]=${DEADLINE_DATE}`],
  [
    'work-task-filter-deadline-strictly-before',
    `/tasks?deadline[strictly_before]=${DEADLINE_DATE}`,
  ],
  ['work-task-filter-deadline-after', `/tasks?deadline[after]=${DEADLINE_DATE}`],
  ['work-task-filter-deadline-strictly-after', `/tasks?deadline[strictly_after]=${DEADLINE_DATE}`],
  ['work-task-filter-created-before', `/tasks?createdAt[before]=${CREATED_DATE}`],
  ['work-task-filter-created-strictly-before', `/tasks?createdAt[strictly_before]=${CREATED_DATE}`],
  ['work-task-filter-created-after', `/tasks?createdAt[after]=${CREATED_DATE}`],
  ['work-task-filter-created-strictly-after', `/tasks?createdAt[strictly_after]=${CREATED_DATE}`],
  ['work-task-filter-updated-before', `/tasks?updatedAt[before]=${UPDATED_DATE}`],
  ['work-task-filter-updated-strictly-before', `/tasks?updatedAt[strictly_before]=${UPDATED_DATE}`],
  ['work-task-filter-updated-after', `/tasks?updatedAt[after]=${UPDATED_DATE}`],
  ['work-task-filter-updated-strictly-after', `/tasks?updatedAt[strictly_after]=${UPDATED_DATE}`],
  ['work-task-filter-date-bare-ignored', `/tasks?deadline=${DEADLINE_DATE}`],
  ['work-task-filter-unknown-ignored', '/tasks?unknownFilter=1'],
];

const options = { rules };

describe('work task list filters', () => {
  let token: string;

  beforeAll(async () => {
    await execute(ARRANGE);
    token = await principalWith(['ROLE_TASK_LIST']);
  });

  it.each(CASES)('%s', async (id, path) => {
    await row(id, () => capture(path, { token }), options);
  });
});
