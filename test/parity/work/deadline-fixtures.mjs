import { clockNow } from '../clock.mjs';

// The fixtures of the deadline specs. The list reads the clock day, so the tasks are dated from the
// clock and not from literals: day(0) is the clock's own day, in UTC.
export const TODO = 1;
export const IN_PROGRESS = 2;
export const DONE = 3;

const FIRST_ID = 901;
const CREATED = '2026-01-15 12:00:00';

// The day `offset` days from the clock's day, in UTC, as YYYY-MM-DD.
/**
 * @param {number} offset
 * @returns {string}
 */
export function day(offset) {
  const date = clockNow();
  date.setUTCDate(date.getUTCDate() + offset);
  return date.toISOString().slice(0, 10);
}

// One to-do task for each day from the offset `first` to the offset `last`, both included.
/**
 * @param {number} first
 * @param {number} last
 * @returns {{ deadline: string, status: number }[]}
 */
export function openTasks(first, last) {
  return Array.from({ length: last - first + 1 }, (_, index) => ({
    deadline: day(first + index),
    status: TODO,
  }));
}

// One statement that first sets every existing task to done, so the demo tasks never reach the
// list, then inserts the given tasks. They are numbered from 901 in the order of the list.
/**
 * @param {{ deadline: string, status: number }[]} tasks
 * @returns {string}
 */
export function tasksSql(tasks) {
  const closeAll = `update task set status_id = ${String(DONE)};`;
  if (tasks.length === 0) {
    return closeAll;
  }
  const values = tasks.map(({ deadline, status }, index) => {
    const id = FIRST_ID + index;
    return `(${String(id)}, 1, ${String(status)}, 'Spec task ${String(id)}', '${deadline}',
      '${CREATED}', '${CREATED}', true)`;
  });
  return `${closeAll}
insert into task (id, project_id, status_id, name, deadline, created_at, updated_at, is_active)
values ${values.join(',\n')};`;
}
