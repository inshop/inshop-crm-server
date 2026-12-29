import { beforeEach, describe, it } from 'vitest';
import { rows } from '../harness/database.mjs';
import { mailsAfter } from '../harness/mail.mjs';
import { row } from '../harness/row.mjs';
import { signIn } from '../harness/session.mjs';
import { restoreSnapshot } from '../snapshot.mjs';
import { capture, rules } from './capture.mjs';
import { EDITED, TASK } from './task-fixtures.mjs';
import { nestedRules } from './task-rules.mjs';
import { withoutStamps } from './task-stamps.mjs';

const USERS =
  'select id, is_google_sync_enabled, google_access_token, google_calendars, google_calendar_id from "user" order by id';

const options = { rules: [...rules, ...nestedRules(rules)] };

// The three writes of the mail, calendar and outside rows: a create, an update of task 1 and a
// delete of task 2. Each answer and the task table after it are captured without their stamps.
async function threeWrites(token: string) {
  return [
    withoutStamps(await capture('/tasks', { method: 'POST', body: TASK, token, tables: ['task'] })),
    withoutStamps(
      await capture('/tasks/1', { method: 'PUT', body: EDITED, token, tables: ['task'] }),
    ),
    withoutStamps(await capture('/tasks/2', { method: 'DELETE', token, tables: ['task'] })),
  ];
}

describe('work task operations', () => {
  let token: string;

  beforeEach(async () => {
    await restoreSnapshot();
    token = await signIn('demo', 'demo');
  });

  it('work-task-list-success', async () => {
    await row('work-task-list-success', () => capture('/tasks', { token }), options);
  });

  it('work-task-create-success', async () => {
    await row(
      'work-task-create-success',
      () => capture('/tasks', { method: 'POST', body: TASK, token, tables: ['task'] }),
      options,
    );
  });

  it('work-task-get-success', async () => {
    await row('work-task-get-success', () => capture('/tasks/1', { token }), options);
  });

  it('work-task-put-success', async () => {
    await row(
      'work-task-put-success',
      () => capture('/tasks/1', { method: 'PUT', body: EDITED, token, tables: ['task'] }),
      options,
    );
  });

  it('work-task-get-not-found', async () => {
    await row('work-task-get-not-found', () => capture('/tasks/999999', { token }), options);
  });

  it('work-task-put-not-found', async () => {
    await row(
      'work-task-put-not-found',
      () => capture('/tasks/999999', { method: 'PUT', body: EDITED, token, tables: ['task'] }),
      options,
    );
  });

  it('work-task-get-id-not-integer', async () => {
    await row('work-task-get-id-not-integer', () => capture('/tasks/abc', { token }), options);
  });

  it('work-task-table-create-state', async () => {
    await row(
      'work-task-table-create-state',
      () => capture('/tasks', { method: 'POST', body: TASK, token, tables: ['task'] }),
      options,
    );
  });

  it('work-task-table-update-state', async () => {
    await row(
      'work-task-table-update-state',
      () => capture('/tasks/1', { method: 'PUT', body: EDITED, token, tables: ['task'] }),
      options,
    );
  });

  it('work-task-calendar-link-untouched', async () => {
    await row(
      'work-task-calendar-link-untouched',
      async () => ({
        responses: await threeWrites(token),
        users: await rows(USERS),
      }),
      options,
    );
  });

  it('work-task-mail-none', async () => {
    await row(
      'work-task-mail-none',
      async () => {
        let responses: unknown[] = [];
        const mails = await mailsAfter(async () => {
          responses = await threeWrites(token);
        });
        return { responses, mails };
      },
      options,
    );
  });

  it('work-task-outside-none', async () => {
    await row('work-task-outside-none', async () => threeWrites(token), options);
  });
});
