import { beforeAll, beforeEach, describe, it } from 'vitest';
import { timeRules } from '../harness/normalise.mjs';
import { row } from '../harness/row.mjs';
import { signIn } from '../harness/sign-in.mjs';
import { restoreSnapshot } from '../snapshot.mjs';
import {
  actingTokenOf,
  answerOf,
  insertRecord,
  RESOURCES,
  type Resource,
  writeStep,
} from './scenario.js';

// The table of each dictionary through a scenario of the API: a create, an update, a delete and a
// refused write. Each step holds its answer, the table's rows after it and the history rows it
// wrote. The record the update and the delete act on is inserted in the table first, outside the
// API, so the scenario does not depend on whether the acting user may create it; that insert writes
// no history row, since no listener sees it, and it returns the history mark the first step starts
// from. Each step's mark is the one the step before left, so a step reads the database once after
// its request.
let demo = '';
beforeAll(async () => {
  demo = await signIn();
});

async function tableScenario(resource: Resource, token: string) {
  const { id, mark } = await insertRecord(resource);
  const create = await writeStep(resource.table, mark, () =>
    answerOf(resource.path, { method: 'POST', token, body: resource.body }),
  );
  const update = await writeStep(resource.table, create.mark, () =>
    answerOf(`${resource.path}/${String(id)}`, {
      method: 'PUT',
      token,
      body: { ...resource.body, name: 'Renamed' },
    }),
  );
  const remove = await writeStep(resource.table, update.mark, () =>
    answerOf(`${resource.path}/${String(id)}`, { method: 'DELETE', token }),
  );
  const refusedWrite = await writeStep(resource.table, remove.mark, () =>
    answerOf(resource.path, { method: 'POST', token, body: {} }),
  );
  return {
    create: create.step,
    update: update.step,
    delete: remove.step,
    refusedWrite: refusedWrite.step,
  };
}

// One describe per dictionary: its row restores the seed and takes its token after it.
for (const resource of RESOURCES) {
  describe(resource.slug, () => {
    let token = '';
    beforeEach(async () => {
      await restoreSnapshot();
      token = await actingTokenOf(resource, demo);
    });
    const id = `dictionaries-table-${resource.table.replaceAll('_', '-')}`;
    it(id, () => row(id, () => tableScenario(resource, token), { rules: timeRules() }));
  });
}
