import { beforeEach, describe, it } from 'vitest';
import { execute } from '../harness/database.mjs';
import { row } from '../harness/row.mjs';
import { principalWith } from '../harness/session.mjs';
import { restoreSnapshot } from '../snapshot.mjs';
import { capture, rules } from './capture.mjs';
import { EDITED, userLikeDemoSql } from './task-fixtures.mjs';
import { nestedRules } from './task-rules.mjs';
import { withoutStamps } from './task-stamps.mjs';

// The five task rights. A refusal principal holds the other four, so only the tested right is missing.
const TASK_ROLES = [
  'ROLE_TASK_LIST',
  'ROLE_TASK_CREATE',
  'ROLE_TASK_SHOW',
  'ROLE_TASK_UPDATE',
  'ROLE_TASK_DELETE',
];

// A second user, with a task that user created and is assigned to. The task takes the next id of
// the sequence, which is 91 after the snapshot.
const OTHER_TASK = 91;
const ARRANGE_OTHER_USER = `
  ${userLikeDemoSql({ username: 'parity-other', name: 'Other Parity', stamp: '2026-01-15 12:00:00' })}
  insert into task (id, project_id, assignee_id, status_id, name, description, deadline,
    time_estimated, time_spent, google_event_id, created_at, updated_at, created_by, updated_by,
    is_active)
  select nextval('task_id_seq'), 1, u.id, 1, 'Other user task', null, '2026-02-01', 60, 30, null,
    '2026-01-15 12:00:00', '2026-01-15 12:00:00', 'parity-other', null, true
  from "user" u where u.username = 'parity-other';
`;

const options = { rules: [...rules, ...nestedRules(rules)] };

// The principal of every test is the one of its own rights, so the arrangement below runs for each.
function withoutRole(role: string): string[] {
  return TASK_ROLES.filter((name) => name !== role);
}

describe('work task rights', () => {
  beforeEach(async () => {
    await restoreSnapshot();
    await execute(ARRANGE_OTHER_USER);
  });

  it('work-task-anonymous-refused', async () => {
    await row(
      'work-task-anonymous-refused',
      async () => ({
        list: await capture('/tasks'),
        create: withoutStamps(
          await capture('/tasks', {
            method: 'POST',
            body: { name: 'Anonymous', project: '/projects/1', deadline: '2026-02-01' },
            tables: ['task'],
          }),
        ),
        show: await capture('/tasks/1'),
        update: withoutStamps(
          await capture('/tasks/1', { method: 'PUT', body: EDITED, tables: ['task'] }),
        ),
        remove: withoutStamps(await capture('/tasks/1', { method: 'DELETE', tables: ['task'] })),
      }),
      options,
    );
  });

  it('work-task-role-list-refused', async () => {
    const token = await principalWith(withoutRole('ROLE_TASK_LIST'));
    await row('work-task-role-list-refused', () => capture('/tasks', { token }), options);
  });

  it('work-task-role-create-refused', async () => {
    const token = await principalWith(withoutRole('ROLE_TASK_CREATE'));
    await row(
      'work-task-role-create-refused',
      () =>
        capture('/tasks', {
          method: 'POST',
          body: { name: 'Refused', project: '/projects/1', deadline: '2026-02-01' },
          token,
          tables: ['task'],
        }),
      options,
    );
  });

  it('work-task-role-show-refused', async () => {
    const token = await principalWith(withoutRole('ROLE_TASK_SHOW'));
    await row('work-task-role-show-refused', () => capture('/tasks/1', { token }), options);
  });

  it('work-task-role-update-refused', async () => {
    const token = await principalWith(withoutRole('ROLE_TASK_UPDATE'));
    await row(
      'work-task-role-update-refused',
      () => capture('/tasks/1', { method: 'PUT', body: EDITED, token, tables: ['task'] }),
      options,
    );
  });

  it('work-task-role-delete-refused', async () => {
    const token = await principalWith(withoutRole('ROLE_TASK_DELETE'));
    await row(
      'work-task-role-delete-refused',
      () => capture('/tasks/1', { method: 'DELETE', token, tables: ['task'] }),
      options,
    );
  });

  it('work-task-other-user-read', async () => {
    const token = await principalWith(['ROLE_TASK_SHOW']);
    await row(
      'work-task-other-user-read',
      () => capture(`/tasks/${String(OTHER_TASK)}`, { token }),
      options,
    );
  });

  it('work-task-other-user-update', async () => {
    const token = await principalWith(['ROLE_TASK_UPDATE']);
    await row(
      'work-task-other-user-update',
      () =>
        capture(`/tasks/${String(OTHER_TASK)}`, {
          method: 'PUT',
          body: EDITED,
          token,
          tables: ['task'],
        }),
      options,
    );
  });

  it('work-task-other-user-delete', async () => {
    const token = await principalWith(['ROLE_TASK_DELETE']);
    await row(
      'work-task-other-user-delete',
      () => capture(`/tasks/${String(OTHER_TASK)}`, { method: 'DELETE', token, tables: ['task'] }),
      options,
    );
  });
});
