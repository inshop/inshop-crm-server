import { beforeEach, it } from 'vitest';
import { row } from '../harness/row.mjs';
import { rows, write } from '../harness/database.mjs';
import { send } from '../http.mjs';
import { restoreSnapshot } from '../snapshot.mjs';
import { answerOf } from './answer.mjs';
import { signIn } from './principals.mjs';

// The effects of the entity listeners of the admin clients: the history the logger writes on a create
// and an update (which skips the username and the password), the user who created and changed a
// client, and the timestamps of an update. Each test starts from the snapshot.
const TIMES = { days: ['createdAt', 'updatedAt'] };
let token = '';

beforeEach(async () => {
  await restoreSnapshot();
  token = await signIn('demo');
});

// The id of the newest history row, read before an action so only the rows it adds are read after.
async function lastHistory(): Promise<number> {
  const [last] = await rows('select coalesce(max(id), 0) as last from history');
  return Number(last.last);
}

function historySince(last: number) {
  return rows(
    `select action, object_class, object_id, username, data from history where id > ${last} order by id`,
  );
}

it('clients-listener-history-on-post: logs the creation of a client with its changes', async () => {
  await row('clients-listener-history-on-post', async () => {
    const last = await lastHistory();
    const created = await send('/clients', {
      method: 'POST',
      token,
      body: { name: 'Logged client', username: 'logged@example.test', description: 'Logged' },
    });
    return { created: answerOf(created, TIMES), history: await historySince(last) };
  });
});

it('clients-listener-history-skips-username-and-password: logs an update without the username and the password', async () => {
  await row('clients-listener-history-skips-username-and-password', async () => {
    const last = await lastHistory();
    const changed = await send('/clients/1', {
      method: 'PUT',
      token,
      body: { name: 'Renamed client', username: 'renamed@example.test', password: 'changed' },
    });
    return { changed: answerOf(changed, TIMES), history: await historySince(last) };
  });
});

it('clients-listener-blameable-sets-created-by: names the user who created a client', async () => {
  await row('clients-listener-blameable-sets-created-by', async () => {
    const created = await send('/clients', {
      method: 'POST',
      token,
      body: { name: 'Owned client', username: 'owned@example.test' },
    });
    const id = (created.body as { id: number }).id;
    return {
      created: answerOf(created, TIMES),
      stored: await rows(`select id, created_by, updated_by from client where id = ${id}`),
    };
  });
});

it('clients-listener-timestamps-on-update: sets the update time of a client on a change', async () => {
  // A known past update time, so the change is visible: the update time moves past it.
  await write("update client set updated_at = '2025-01-01 00:00:00' where id = 1");
  await row('clients-listener-timestamps-on-update', async () => {
    const changed = await send('/clients/1', {
      method: 'PUT',
      token,
      body: { name: 'Timed client', username: 'mara82@kautzer.biz' },
    });
    return {
      changed: answerOf(changed, TIMES),
      stored: await rows(
        "select id, created_at::date as created_day, updated_at > '2025-01-01 00:00:00' as moved_on from client where id = 1",
      ),
    };
  });
});
