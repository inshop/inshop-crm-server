import { beforeEach, describe, it } from 'vitest';
import { execute } from '../harness/database.mjs';
import { row } from '../harness/row.mjs';
import { principalWith } from '../harness/session.mjs';
import { restoreSnapshot } from '../snapshot.mjs';
import { capture, rules } from './capture.mjs';
import { openTasks, tasksSql } from './deadline-fixtures.mjs';

// The cap of 20 on the deadline list, on three data states. Each test restores the snapshot, and
// its describe arranges its state before it: the demo tasks are closed, so only the state's tasks
// can reach the list. The 21 tasks are dated day(-20) to day(0), so the one left out is the latest.
beforeEach(async () => {
  await restoreSnapshot();
});

describe('deadline list with no open task due', () => {
  let token = '';

  beforeEach(async () => {
    await execute(tasksSql([]));
    token = await principalWith(['ROLE_TASK_DEADLINE']);
  });

  it('answers an empty list', async () => {
    await row('work-deadline-empty', () => capture('/tasks/deadline', { token }), { rules });
  });
});

describe('deadline list with exactly 20 open tasks due', () => {
  let token = '';

  beforeEach(async () => {
    await execute(tasksSql(openTasks(-19, 0)));
    token = await principalWith(['ROLE_TASK_DEADLINE']);
  });

  it('lists all 20 tasks', async () => {
    await row('work-deadline-limit-20-exact', () => capture('/tasks/deadline', { token }), {
      rules,
    });
  });
});

describe('deadline list with 21 open tasks due', () => {
  let token = '';

  beforeEach(async () => {
    await execute(tasksSql(openTasks(-20, 0)));
    token = await principalWith(['ROLE_TASK_DEADLINE']);
  });

  it('lists 20 tasks and leaves out the latest due one', async () => {
    await row('work-deadline-limit-21', () => capture('/tasks/deadline', { token }), { rules });
  });

  it('ignores the paging parameters', async () => {
    await row(
      'work-deadline-ignores-paging',
      () => capture('/tasks/deadline?itemsPerPage=5&page=2', { token }),
      { rules },
    );
  });
});
