import { beforeEach, describe, it } from 'vitest';
import { rows, runSql } from '../harness/database.mjs';
import type { Rule } from '../harness/normalise.mjs';
import { row } from '../harness/row.mjs';
import { send } from '../http.mjs';
import { restoreSnapshot } from '../snapshot.mjs';
import {
  answer,
  BCRYPT,
  highest,
  historyMark,
  historySince,
  makeAccount,
  recordRules,
  signIn,
  timeRule,
  traceAnswer,
  userListRules,
} from './session.js';
import { cookieRules, traceRules } from './writes.js';

// The users route. Each test starts from the snapshot. The users a PUT or a DELETE changes are made
// after the restore, with old timestamps, and never the demo account. Password hashes are replaced
// in the answers and the rows, and the Google token and calendar columns are not read. A write is
// the user rows it changed, their user_group rows and the history added after the sign-in.
//
// The legacy validates the username of the signed-in account on create and on update. While demo's
// username is `demo`, which is not an email, every write answers 422 whatever its body. So the
// signed-in account is demo with the email username demo@example.test, given after the makeAccount
// accounts are made (they copy demo's password). With it, POST answers the signed-in account and
// writes no user. PUT on the named user sets its name, email and username from the body and links
// and unlinks its groups; its invalid body is answered 200 and stored as sent. The PUT records the
// named user's rows right after the update and again after the last request.

const MISSING = '999999';
const DEMO = '1';

let token = '';
let putUser = '';
let deleteUser = '';
let historyTop = 0;

// A user made with the roles named, and its group, with their timestamps set to an old date.
async function madeUser(roles: string[]): Promise<string> {
  const { userId } = await makeAccount({ roles, active: true });
  await runSql(
    `UPDATE "user" SET username = email, created_at = '2000-01-01', updated_at = '2000-01-01' WHERE id = ${userId}`,
  );
  await runSql(
    `UPDATE "group" SET created_at = '2000-01-01', updated_at = '2000-01-01' WHERE id IN (SELECT group_id FROM user_group WHERE user_id = ${userId})`,
  );
  return userId;
}

// The rows a write changed, of the users `ids` names (a list of ids or a query for them): their
// user_group rows and the history added after the sign-in. The user columns leave out the Google
// token and calendar columns.
async function changed(ids: string) {
  return {
    user: await rows(
      `select id, language_id, username, password, name, email, is_google_sync_enabled, created_at, updated_at, created_by, updated_by, is_active from "user" where id in (${ids}) order by id`,
    ),
    userGroup: await rows(
      `select user_id, group_id from user_group where user_id in (${ids}) order by user_id, group_id`,
    ),
    history: await rows(historySince(historyTop)),
  };
}

// The rules of the user rows and history of a read at path `at`: the times and password hash of
// each user, and the logged times and the bcrypt hash of each history row.
function rowRules(at: string): Rule[] {
  return [
    timeRule(`${at}.user.*.created_at`),
    timeRule(`${at}.user.*.updated_at`),
    { field: `${at}.user.*.password`, form: 'hash' },
    timeRule(`${at}.history.*.logged_at`),
    timeRule(`${at}.history.*.version`),
    { field: `${at}.history.*.data`, form: 'random', pattern: BCRYPT },
  ];
}

beforeEach(async () => {
  await restoreSnapshot();
  putUser = await madeUser(['ROLE_ADDRESS_LIST']);
  deleteUser = await madeUser([]);
  await runSql(
    `UPDATE "user" SET username = 'demo@example.test', email = 'demo@example.test' WHERE id = ${DEMO}`,
  );
  token = ((await signIn('demo@example.test', 'demo')).body as { token: string }).token;
  historyTop = await historyMark();
});

describe('the users route', () => {
  it('lists the users', async () => {
    await row(
      'accounts-route-api-users-get-collection',
      async () => ({ list: answer(await send('/users', { token })) }),
      {
        rules: userListRules('list'),
        unordered: ['list.body.hydra:member.*.groups'],
      },
    );
  });

  it('reads one user, and refuses an unknown id', async () => {
    await row(
      'accounts-route-api-users-get-item',
      async () => ({
        found: answer(await send(`/users/${DEMO}`, { token })),
        unknown: answer(await send(`/users/${MISSING}`, { token })),
      }),
      { rules: recordRules('found.body'), unordered: ['found.body.groups'] },
    );
  });

  it('answers a create on the signed-in account, and an empty, malformed or invalid body, as the old API does', async () => {
    await row(
      'accounts-route-api-users-post-collection',
      async () => {
        const top = await highest('"user"');
        const responses = {
          created: answer(
            await send('/users', {
              method: 'POST',
              token,
              body: {
                username: 'created@example.com',
                email: 'created@example.com',
                name: 'Created user',
                language: '/languages/1',
                groups: ['/groups/1'],
                plainPassword: 'created-password',
                isActive: true,
              },
            }),
          ),
          emptyBody: answer(await send('/users', { method: 'POST', token })),
          malformed: answer(await send('/users', { method: 'POST', token, rawBody: '{"name": ' })),
          invalid: answer(
            await send('/users', {
              method: 'POST',
              token,
              body: {
                username: 'not-an-email',
                email: 'not-an-email',
                name: 'Invalid user',
                language: '/languages/1',
                plainPassword: 'invalid-password',
              },
            }),
          ),
        };
        const signedIn = `select id from "user" where id = ${DEMO} or id > ${top}`;
        return { ...responses, changed: await changed(signedIn) };
      },
      {
        rules: [
          ...recordRules('created.body'),
          ...rowRules('changed'),
          ...cookieRules('created'),
          ...cookieRules('invalid'),
          ...traceRules('malformed'),
        ],
        unordered: ['created.body.groups'],
      },
    );
  });

  it('updates the named user, and answers an unknown id, an empty, malformed or invalid body, as the old API does', async () => {
    await row(
      'accounts-route-api-users-put-item',
      async () => {
        const ids = `${DEMO}, ${putUser}`;
        const updated = answer(
          await send(`/users/${putUser}`, {
            method: 'PUT',
            token,
            body: {
              username: 'renamed@example.com',
              email: 'renamed@example.com',
              name: 'Renamed user',
              language: '/languages/1',
              groups: ['/groups/1'],
              plainPassword: 'renamed-password',
              isActive: true,
            },
          }),
        );
        const afterUpdate = await changed(ids);
        const responses = {
          updated,
          unknown: answer(
            await send(`/users/${MISSING}`, {
              method: 'PUT',
              token,
              body: {
                username: 'unknown@example.com',
                email: 'unknown@example.com',
                name: 'Unknown user',
                language: '/languages/1',
                isActive: true,
              },
            }),
          ),
          emptyBody: answer(await send(`/users/${putUser}`, { method: 'PUT', token })),
          malformed: answer(
            await send(`/users/${putUser}`, { method: 'PUT', token, rawBody: '{"name": ' }),
          ),
          invalid: answer(
            await send(`/users/${putUser}`, {
              method: 'PUT',
              token,
              body: {
                username: 'not-an-email',
                email: 'not-an-email',
                name: '',
                language: '/languages/1',
              },
            }),
          ),
        };
        return { ...responses, afterUpdate, changed: await changed(ids) };
      },
      {
        rules: [
          ...recordRules('updated.body'),
          ...rowRules('afterUpdate'),
          ...rowRules('changed'),
          ...traceRules('malformed'),
        ],
        unordered: ['updated.body.groups'],
      },
    );
  });

  it('refuses to delete a user who is in a group, deletes it once unlinked, and refuses an unknown id', async () => {
    await row(
      'accounts-route-api-users-delete-item',
      async () => {
        const refused = traceAnswer(
          await send(`/users/${deleteUser}`, { method: 'DELETE', token }),
        );
        const groupsBefore = await rows(
          `select user_id, group_id from user_group where user_id = ${deleteUser} order by group_id`,
        );
        await runSql(`DELETE FROM user_group WHERE user_id = ${deleteUser}`);
        const responses = {
          refused,
          deleted: answer(await send(`/users/${deleteUser}`, { method: 'DELETE', token })),
          unknown: answer(await send(`/users/${MISSING}`, { method: 'DELETE', token })),
        };
        return { ...responses, groupsBefore, changed: await changed(deleteUser) };
      },
      { rules: rowRules('changed') },
    );
  });
});
