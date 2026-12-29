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

// The roles route. Each test starts from the snapshot. The roles a PUT or a DELETE changes are made
// after the restore with old timestamps, and each is linked to a group, so the join rows and the
// delete cascade show. The demo account's own roles are never changed. A write is the role rows it
// changed, their group_role rows and the history added after the sign-in.

const MISSING = '999999';
// The seeded role List of the module Address, which the demo account holds.
const SEEDED = '1';

let token = '';
let linkedRole = '';
let deletedRole = '';
let historyTop = 0;

// A role made with its module, old timestamps, and linked to a group of its own.
async function madeRole(role: string): Promise<string> {
  const id = (
    await runSql(
      `WITH ins AS (INSERT INTO role (id, module_id, name, role, created_at, updated_at, is_active) VALUES (nextval('role_id_seq'), 1, '${role}', '${role}', '2000-01-01', '2000-01-01', true) RETURNING id) SELECT id FROM ins`,
    )
  ).trim();
  await makeAccount({ roles: [role], active: true });
  return id;
}

// The rows a write changed, of the roles `ids` names (a list of ids or a query for them): their
// group_role rows, and the history added after the sign-in.
async function changed(ids: string) {
  return {
    role: await rows(
      `select id, module_id, name, role, created_at, updated_at, created_by, updated_by, is_active from role where id in (${ids}) order by id`,
    ),
    groupRole: await rows(
      `select group_id, role_id from group_role where role_id in (${ids}) order by group_id, role_id`,
    ),
    history: await rows(historySince(historyTop)),
  };
}

function rowTimes(): Rule[] {
  return [
    timeRule('role.*.created_at'),
    timeRule('role.*.updated_at'),
    timeRule('history.*.logged_at'),
    timeRule('history.*.version'),
  ];
}

beforeEach(async () => {
  await restoreSnapshot();
  linkedRole = await madeRole('ROLE_LINKED_UPDATE');
  deletedRole = await madeRole('ROLE_LINKED_DELETE');
  token = ((await signIn('demo', 'demo')).body as { token: string }).token;
  historyTop = await historyMark();
});

describe('the roles route', () => {
  it('lists the roles', async () => {
    await row(
      'accounts-route-api-roles-get-collection',
      async () => ({ list: answer(await send('/roles', { token })) }),
      { rules: bodyTimes(['list.body.hydra:member.*']) },
    );
  });

  it('reads one role, and refuses an unknown id', async () => {
    await row(
      'accounts-route-api-roles-get-item',
      async () => ({
        found: answer(await send(`/roles/${SEEDED}`, { token })),
        unknown: answer(await send(`/roles/${MISSING}`, { token })),
      }),
      { rules: bodyTimes(['found.body']) },
    );
  });

  it('creates a role, and refuses an empty, malformed or invalid body', async () => {
    await row(
      'accounts-route-api-roles-post-collection',
      async () => {
        const top = await highest('role');
        const responses = {
          created: answer(
            await send('/roles', {
              method: 'POST',
              token,
              body: { name: 'New role', role: 'ROLE_NEW', module: '/modules/1', isActive: true },
            }),
          ),
          emptyBody: answer(await send('/roles', { method: 'POST', token })),
          malformed: answer(await send('/roles', { method: 'POST', token, rawBody: '{"name": ' })),
          invalid: answer(
            await send('/roles', {
              method: 'POST',
              token,
              body: { name: '', role: 'ROLE_INVALID', module: '/modules/1' },
            }),
          ),
        };
        return { ...responses, ...(await changed(`select id from role where id > ${top}`)) };
      },
      {
        rules: [
          ...bodyTimes(['created.body']),
          ...rowTimes(),
          ...cookieRules('created'),
          ...traceRules('malformed'),
        ],
      },
    );
  });

  it('updates a role, and refuses an unknown id or a bad body', async () => {
    await row(
      'accounts-route-api-roles-put-item',
      async () => {
        const responses = {
          updated: answer(
            await send(`/roles/${linkedRole}`, {
              method: 'PUT',
              token,
              body: {
                name: 'Renamed role',
                role: 'ROLE_RENAMED',
                module: '/modules/2',
                isActive: true,
              },
            }),
          ),
          unknown: answer(
            await send(`/roles/${MISSING}`, {
              method: 'PUT',
              token,
              body: {
                name: 'Unknown role',
                role: 'ROLE_UNKNOWN',
                module: '/modules/1',
                isActive: true,
              },
            }),
          ),
          emptyBody: answer(await send(`/roles/${linkedRole}`, { method: 'PUT', token })),
          malformed: answer(
            await send(`/roles/${linkedRole}`, {
              method: 'PUT',
              token,
              rawBody: '{"name": ',
            }),
          ),
          invalid: answer(
            await send(`/roles/${linkedRole}`, {
              method: 'PUT',
              token,
              body: { name: '', role: 'ROLE_INVALID', module: '/modules/1' },
            }),
          ),
        };
        return { ...responses, ...(await changed(linkedRole)) };
      },
      {
        rules: [...bodyTimes(['updated.body']), ...rowTimes(), ...traceRules('malformed')],
      },
    );
  });

  it('deletes a linked role, and refuses an unknown id', async () => {
    await row(
      'accounts-route-api-roles-delete-item',
      async () => {
        const groupRoleBefore = await rows(
          `select group_id, role_id from group_role where role_id = ${deletedRole} order by group_id`,
        );
        const responses = {
          deleted: answer(await send(`/roles/${deletedRole}`, { method: 'DELETE', token })),
          unknown: answer(await send(`/roles/${MISSING}`, { method: 'DELETE', token })),
        };
        return {
          ...responses,
          groupRoleBefore,
          ...(await changed(deletedRole)),
        };
      },
      { rules: rowTimes() },
    );
  });
});
