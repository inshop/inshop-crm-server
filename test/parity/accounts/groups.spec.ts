import { beforeEach, describe, it } from 'vitest';
import { rows, runSql } from '../harness/database.mjs';
import type { Rule } from '../harness/normalise.mjs';
import { row } from '../harness/row.mjs';
import { send } from '../http.mjs';
import { restoreSnapshot } from '../snapshot.mjs';
import {
  answer,
  highest,
  historyMark,
  historySince,
  makeAccount,
  signIn,
  timeRule,
} from './session.js';
import { bodyTimes, cookieRules, traceRules } from './writes.js';

// The groups route. Each test starts from the snapshot. The groups it needs are made after the
// restore, with old timestamps, so a write that leaves a time shows and the made rows are the same
// on every run. A write's history is the rows added above the highest id read after the sign-in.

const MISSING = '999999';

let token = '';
let linkedGroup = '';
let emptyGroup = '';
let historyTop = 0;

// A group made with the roles named, its timestamps set to an old date.
async function madeGroup(roles: string[]): Promise<string> {
  const { groupId } = await makeAccount({ roles, active: true });
  await runSql(
    `UPDATE "group" SET created_at = '2000-01-01', updated_at = '2000-01-01' WHERE id = ${groupId}`,
  );
  return groupId;
}

// The rows a write changed, of the groups `ids` names (a list of ids or a query for them): their
// group_role and user_group rows, and the history added after the sign-in.
async function changed(ids: string) {
  return {
    group: await rows(
      `select id, name, is_active, created_at, updated_at, created_by, updated_by from "group" where id in (${ids}) order by id`,
    ),
    groupRole: await rows(
      `select group_id, role_id from group_role where group_id in (${ids}) order by group_id, role_id`,
    ),
    userGroup: await rows(
      `select user_id, group_id from user_group where group_id in (${ids}) order by user_id, group_id`,
    ),
    history: await rows(historySince(historyTop)),
  };
}

function rowTimes(): Rule[] {
  return [
    timeRule('group.*.created_at'),
    timeRule('group.*.updated_at'),
    timeRule('history.*.logged_at'),
    timeRule('history.*.version'),
  ];
}

beforeEach(async () => {
  await restoreSnapshot();
  linkedGroup = await madeGroup(['ROLE_ADDRESS_LIST']);
  emptyGroup = await madeGroup([]);
  token = ((await signIn('demo', 'demo')).body as { token: string }).token;
  historyTop = await historyMark();
});

describe('the groups route', () => {
  it('lists the groups', async () => {
    await row(
      'accounts-route-api-groups-get-collection',
      async () => ({ list: answer(await send('/groups', { token })) }),
      {
        rules: bodyTimes(['list.body.hydra:member.*']),
        unordered: ['list.body.hydra:member.*.roles'],
      },
    );
  });

  it('reads one group, and refuses an unknown id', async () => {
    await row(
      'accounts-route-api-groups-get-item',
      async () => ({
        found: answer(await send('/groups/1', { token })),
        unknown: answer(await send(`/groups/${MISSING}`, { token })),
      }),
      { rules: bodyTimes(['found.body']), unordered: ['found.body.roles'] },
    );
  });

  it('creates a group, and refuses an empty, malformed or invalid body', async () => {
    await row(
      'accounts-route-api-groups-post-collection',
      async () => {
        const top = await highest('"group"');
        const responses = {
          created: answer(
            await send('/groups', {
              method: 'POST',
              token,
              body: { name: 'New group', roles: ['/roles/2'], isActive: true },
            }),
          ),
          emptyBody: answer(await send('/groups', { method: 'POST', token })),
          malformed: answer(await send('/groups', { method: 'POST', token, rawBody: '{"name": ' })),
          invalid: answer(await send('/groups', { method: 'POST', token, body: { name: '' } })),
        };
        return { ...responses, ...(await changed(`select id from "group" where id > ${top}`)) };
      },
      {
        rules: [
          ...bodyTimes(['created.body']),
          ...rowTimes(),
          ...cookieRules('created'),
          ...traceRules('malformed'),
        ],
        unordered: ['created.body.roles'],
      },
    );
  });

  it('updates a group, and refuses an unknown id or a bad body', async () => {
    await row(
      'accounts-route-api-groups-put-item',
      async () => {
        const responses = {
          updated: answer(
            await send(`/groups/${linkedGroup}`, {
              method: 'PUT',
              token,
              body: { name: 'Renamed group', roles: ['/roles/2'], isActive: true },
            }),
          ),
          unknown: answer(
            await send(`/groups/${MISSING}`, {
              method: 'PUT',
              token,
              body: { name: 'Unknown group', roles: [], isActive: true },
            }),
          ),
          emptyBody: answer(await send(`/groups/${linkedGroup}`, { method: 'PUT', token })),
          malformed: answer(
            await send(`/groups/${linkedGroup}`, {
              method: 'PUT',
              token,
              rawBody: '{"name": ',
            }),
          ),
          invalid: answer(
            await send(`/groups/${linkedGroup}`, {
              method: 'PUT',
              token,
              body: { name: '' },
            }),
          ),
        };
        return { ...responses, ...(await changed(linkedGroup)) };
      },
      {
        rules: [...bodyTimes(['updated.body']), ...rowTimes(), ...traceRules('malformed')],
        unordered: ['updated.body.roles'],
      },
    );
  });

  it('deletes a group with no roles, and refuses an unknown id', async () => {
    await row(
      'accounts-route-api-groups-delete-item',
      async () => {
        const userGroupBefore = await rows(
          `select user_id, group_id from user_group where group_id = ${emptyGroup} order by user_id`,
        );
        const responses = {
          deleted: answer(await send(`/groups/${emptyGroup}`, { method: 'DELETE', token })),
          unknown: answer(await send(`/groups/${MISSING}`, { method: 'DELETE', token })),
        };
        return {
          ...responses,
          userGroupBefore,
          ...(await changed(emptyGroup)),
        };
      },
      { rules: rowTimes() },
    );
  });
});
