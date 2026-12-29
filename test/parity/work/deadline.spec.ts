import { beforeAll, describe, it } from 'vitest';
import { execute } from '../harness/database.mjs';
import { row } from '../harness/row.mjs';
import { principalWith } from '../harness/session.mjs';
import { capture, rules } from './capture.mjs';
import { DONE, IN_PROGRESS, TODO, day, tasksSql } from './deadline-fixtures.mjs';
import { titleOf } from './page-title.mjs';

// The deadline list on one set of tasks, in the order of the list below, so the ids (901 on) do not
// follow the deadlines. The list holds the open tasks due by the clock day: the day before, the day
// itself and the day after the clock day, a to-do and an in-progress task on older days, and a done
// task on a past day, which the list leaves out. The deadlines are distinct, so the order is whole.
const TASKS = [
  { deadline: day(0), status: TODO },
  { deadline: day(1), status: TODO },
  { deadline: day(-1), status: TODO },
  { deadline: day(-5), status: IN_PROGRESS },
  { deadline: day(-10), status: TODO },
  { deadline: day(-3), status: DONE },
];

// The formats the route answers by the Accept header alone, and a suffix is not a format. The html
// format has its own row below.
const FORMATS = [
  { id: 'work-deadline-format-jsonld-default', path: '/tasks/deadline' },
  { id: 'work-deadline-format-json-accept', path: '/tasks/deadline', accept: 'application/json' },
  { id: 'work-deadline-accept-unsupported', path: '/tasks/deadline', accept: 'text/csv' },
  { id: 'work-deadline-format-suffix-refused', path: '/tasks/deadline.json' },
];

describe('deadline list', () => {
  let token = '';
  let listOnly = '';

  beforeAll(async () => {
    await execute(tasksSql(TASKS));
    token = await principalWith(['ROLE_TASK_DEADLINE']);
    listOnly = await principalWith(['ROLE_TASK_LIST']);
  });

  it('refuses a call with no token', async () => {
    await row('work-deadline-anonymous-refused', () => capture('/tasks/deadline'), { rules });
  });

  it('refuses a principal with the list role alone', async () => {
    await row(
      'work-deadline-role-required',
      () => capture('/tasks/deadline', { token: listOnly }),
      { rules },
    );
  });

  it('accepts a principal with the deadline role alone', async () => {
    await row('work-deadline-role-alone-accepted', () => capture('/tasks/deadline', { token }), {
      rules,
    });
  });

  it.each([
    'work-deadline-success',
    'work-deadline-yesterday-included',
    'work-deadline-clock-day-included',
    'work-deadline-tomorrow-excluded',
    'work-deadline-done-excluded',
    'work-deadline-todo-included',
    'work-deadline-in-progress-included',
    'work-deadline-order-deadline-asc',
  ])('answers %s', async (id) => {
    await row(id, () => capture('/tasks/deadline', { token }), { rules });
  });

  it.each(FORMATS)('answers $id', async ({ id, path, accept }) => {
    const headers = accept === undefined ? undefined : { accept };
    await row(id, () => capture(path, { token, headers }), { rules });
  });

  // The html answer is the API docs page, whose body holds a debug toolbar and a nonce that change
  // on every request. The row keeps its status, headers and page title, as the project row does.
  it('answers work-deadline-format-html-accept', async () => {
    await row(
      'work-deadline-format-html-accept',
      async () => {
        const answer = await capture('/tasks/deadline', {
          token,
          headers: { accept: 'text/html' },
        });
        return { status: answer.status, headers: answer.headers, title: titleOf(answer.body) };
      },
      { rules },
    );
  });
});
