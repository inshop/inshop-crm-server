import { beforeEach, describe, it } from 'vitest';
import { row } from '../harness/row.mjs';
import { signIn } from '../harness/session.mjs';
import { restoreSnapshot } from '../snapshot.mjs';
import { capture, rules } from './capture.mjs';

// A task has no collection of its own, so a delete has no child rows to remove: the rows shown are
// the task itself and its project, which must not change.
const options = { rules };

describe('work task deletes', () => {
  let token: string;

  beforeEach(async () => {
    await restoreSnapshot();
    token = await signIn('demo', 'demo');
  });

  it('work-task-delete-success', async () => {
    await row(
      'work-task-delete-success',
      () => capture('/tasks/1', { method: 'DELETE', token, tables: ['task'] }),
      options,
    );
  });

  it('work-task-delete-not-found', async () => {
    await row(
      'work-task-delete-not-found',
      () => capture('/tasks/999999', { method: 'DELETE', token, tables: ['task'] }),
      options,
    );
  });

  it('work-task-delete-leaves-project', async () => {
    await row(
      'work-task-delete-leaves-project',
      () => capture('/tasks/1', { method: 'DELETE', token, tables: ['project', 'task'] }),
      options,
    );
  });

  it('work-task-table-delete-state', async () => {
    await row(
      'work-task-table-delete-state',
      () => capture('/tasks/2', { method: 'DELETE', token, tables: ['task'] }),
      options,
    );
  });
});
