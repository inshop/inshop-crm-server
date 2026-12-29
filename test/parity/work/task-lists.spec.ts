import { beforeAll, describe, it } from 'vitest';
import { execute } from '../harness/database.mjs';
import { row } from '../harness/row.mjs';
import { principalWith } from '../harness/session.mjs';
import { capture, rules } from './capture.mjs';

// Paging of the task list. The tests only read: 20 extra tasks make 110 in all, so a page of 100 is
// more than the default 30 and the paging has more than one page to show.
const EXTRA_TASKS = `
  insert into task (id, project_id, assignee_id, status_id, name, description, deadline,
    time_estimated, time_spent, google_event_id, created_at, updated_at, created_by, updated_by,
    is_active)
  select nextval('task_id_seq'), 1, 1, 1, 'Extra task ' || g, null, '2026-02-01', 60, 30, null,
    '2026-01-15 12:00:01', '2026-01-15 12:00:01', null, null, true
  from generate_series(1, 20) g;
`;

const CASES = [
  ['work-task-page-default-30', '/tasks'],
  ['work-task-page-client-size', '/tasks?itemsPerPage=5'],
  ['work-task-page-client-size-above-default', '/tasks?itemsPerPage=100'],
  ['work-task-page-second', '/tasks?page=2&itemsPerPage=5'],
  ['work-task-page-past-end', '/tasks?page=50'],
  ['work-task-pagination-off', '/tasks?pagination=false'],
  ['work-task-items-per-page-invalid', '/tasks?itemsPerPage=abc'],
];

const options = { rules };

describe('work task lists', () => {
  let token: string;

  beforeAll(async () => {
    await execute(EXTRA_TASKS);
    token = await principalWith(['ROLE_TASK_LIST']);
  });

  it.each(CASES)('%s', async (id, path) => {
    await row(id, () => capture(path, { token }), options);
  });
});
