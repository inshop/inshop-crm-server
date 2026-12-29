import { beforeEach, describe, it } from 'vitest';
import { row } from '../harness/row.mjs';
import { signIn } from '../harness/session.mjs';
import { restoreSnapshot } from '../snapshot.mjs';
import { capture, rules } from './capture.mjs';
import { TASK } from './task-fixtures.mjs';
import { nestedRules } from './task-rules.mjs';
import { withoutStamps } from './task-stamps.mjs';

// Each case changes one field of a valid task. `put` marks a row whose entry names PUT too, which
// writes the same change to task 1 after the create.

type Case = { id: string; change: Record<string, unknown>; put?: boolean };

const CASES: Case[] = [
  { id: 'work-task-name-accepted', change: { name: 'A' } },
  { id: 'work-task-name-blank-refused', change: { name: '' }, put: true },
  { id: 'work-task-name-missing-refused', change: { name: undefined } },
  { id: 'work-task-name-spaces-refused', change: { name: '   ' }, put: true },
  { id: 'work-task-name-255-accepted', change: { name: 'a'.repeat(255) } },
  { id: 'work-task-name-256-refused', change: { name: 'a'.repeat(256) } },
  { id: 'work-task-project-present-accepted', change: {} },
  { id: 'work-task-project-missing-refused', change: { project: undefined } },
  { id: 'work-task-deadline-present-accepted', change: {}, put: true },
  { id: 'work-task-deadline-missing-refused', change: { deadline: undefined } },
  { id: 'work-task-deadline-invalid-refused', change: { deadline: '2026-02-30' } },
  {
    id: 'work-task-deadline-datetime-stored-as-date',
    change: { deadline: '2026-01-15T23:30:00' },
  },
  { id: 'work-task-status-present-accepted', change: {}, put: true },
  { id: 'work-task-status-missing-refused', change: { status: undefined } },
  { id: 'work-task-assignee-absent-accepted', change: {} },
  { id: 'work-task-assignee-unknown-refused', change: { assignee: '/users/999999' } },
  { id: 'work-task-time-estimated-minutes', change: { timeEstimated: 1.01 } },
  { id: 'work-task-time-spent-rounding', change: { timeSpent: 1.25 } },
  {
    id: 'work-task-time-defaults-zero',
    change: { timeEstimated: undefined, timeSpent: undefined },
  },
  { id: 'work-task-time-negative-accepted', change: { timeEstimated: -30 } },
];

const options = { rules: [...rules, ...nestedRules(rules)] };

describe('work task validation', () => {
  let token: string;

  beforeEach(async () => {
    await restoreSnapshot();
    token = await signIn('demo', 'demo');
  });

  it.each(CASES)('$id', async ({ id, change, put }) => {
    const body = { ...TASK, ...change };
    await row(
      id,
      async () => {
        const created = await capture('/tasks', { method: 'POST', body, token, tables: ['task'] });
        if (put !== true) {
          return created;
        }
        const updated = await capture('/tasks/1', { method: 'PUT', body, token, tables: ['task'] });
        return [withoutStamps(created), withoutStamps(updated)];
      },
      options,
    );
  });
});
