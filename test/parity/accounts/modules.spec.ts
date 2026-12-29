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
  signIn,
  timeRule,
  traceAnswer,
} from './session.js';
import { bodyTimes, cookieRules, traceRules } from './writes.js';

// The modules route. Each test starts from the snapshot. A module has no join table: a write is
// the module rows it changed, the roles whose module_id points at them, and the history added after
// the sign-in (the rows above the highest id read after it).

const MISSING = '999999';
// The seeded module Address, which has five roles.
const SEEDED = '1';

let token = '';
let historyTop = 0;

// The rows a write changed, of the modules `ids` names (a list of ids or a query for them): the
// roles that point at them, and the history added after the sign-in.
async function changed(ids: string) {
  return {
    module: await rows(
      `select id, name, is_active, created_at, updated_at, created_by, updated_by from module where id in (${ids}) order by id`,
    ),
    role: await rows(
      `select id, module_id, name, role, is_active, created_at, updated_at from role where module_id in (${ids}) order by id`,
    ),
    history: await rows(historySince(historyTop)),
  };
}

function rowTimes(): Rule[] {
  return [
    timeRule('module.*.created_at'),
    timeRule('module.*.updated_at'),
    timeRule('role.*.created_at'),
    timeRule('role.*.updated_at'),
    timeRule('history.*.logged_at'),
    timeRule('history.*.version'),
  ];
}

beforeEach(async () => {
  await restoreSnapshot();
  token = ((await signIn('demo', 'demo')).body as { token: string }).token;
  historyTop = await historyMark();
});

describe('the modules route', () => {
  it('lists the modules', async () => {
    await row(
      'accounts-route-api-modules-get-collection',
      async () => ({ list: answer(await send('/modules', { token })) }),
      { rules: bodyTimes(['list.body.hydra:member.*']) },
    );
  });

  it('reads one module, and refuses an unknown id', async () => {
    await row(
      'accounts-route-api-modules-get-item',
      async () => ({
        found: answer(await send(`/modules/${SEEDED}`, { token })),
        unknown: answer(await send(`/modules/${MISSING}`, { token })),
      }),
      { rules: bodyTimes(['found.body']) },
    );
  });

  it('creates a module, and refuses an empty, malformed or invalid body', async () => {
    await row(
      'accounts-route-api-modules-post-collection',
      async () => {
        const top = await highest('module');
        const responses = {
          created: answer(
            await send('/modules', {
              method: 'POST',
              token,
              body: { name: 'New module', isActive: true },
            }),
          ),
          emptyBody: answer(await send('/modules', { method: 'POST', token })),
          malformed: answer(
            await send('/modules', { method: 'POST', token, rawBody: '{"name": ' }),
          ),
          invalid: answer(await send('/modules', { method: 'POST', token, body: { name: '' } })),
        };
        return { ...responses, ...(await changed(`select id from module where id > ${top}`)) };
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

  it('updates a module, and refuses an unknown id or a bad body', async () => {
    await row(
      'accounts-route-api-modules-put-item',
      async () => {
        await runSql(
          `UPDATE module SET created_at = '2000-01-01', updated_at = '2000-01-01' WHERE id = ${SEEDED}`,
        );
        const responses = {
          updated: answer(
            await send(`/modules/${SEEDED}`, {
              method: 'PUT',
              token,
              body: { name: 'Renamed module', isActive: true },
            }),
          ),
          unknown: answer(
            await send(`/modules/${MISSING}`, {
              method: 'PUT',
              token,
              body: { name: 'Unknown module', isActive: true },
            }),
          ),
          emptyBody: answer(await send(`/modules/${SEEDED}`, { method: 'PUT', token })),
          malformed: answer(
            await send(`/modules/${SEEDED}`, {
              method: 'PUT',
              token,
              rawBody: '{"name": ',
            }),
          ),
          invalid: answer(
            await send(`/modules/${SEEDED}`, {
              method: 'PUT',
              token,
              body: { name: '' },
            }),
          ),
        };
        return { ...responses, ...(await changed(SEEDED)) };
      },
      {
        rules: [...bodyTimes(['updated.body']), ...rowTimes(), ...traceRules('malformed')],
      },
    );
  });

  it('deletes a module with no roles, refuses one with roles, and refuses an unknown id', async () => {
    await row(
      'accounts-route-api-modules-delete-item',
      async () => {
        const unused = (
          await runSql(
            `WITH ins AS (INSERT INTO module (id, name, created_at, updated_at, is_active) VALUES (nextval('module_id_seq'), 'Unused module', '2000-01-01', '2000-01-01', true) RETURNING id) SELECT id FROM ins`,
          )
        ).trim();
        const responses = {
          deletedUnused: answer(await send(`/modules/${unused}`, { method: 'DELETE', token })),
          withRoles: traceAnswer(await send(`/modules/${SEEDED}`, { method: 'DELETE', token })),
          unknown: answer(await send(`/modules/${MISSING}`, { method: 'DELETE', token })),
        };
        return {
          ...responses,
          ...(await changed(`${unused}, ${SEEDED}`)),
        };
      },
      { rules: rowTimes() },
    );
  });
});
