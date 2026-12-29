import { beforeAll, beforeEach, describe, it } from 'vitest';
import { timeRules } from '../harness/normalise.mjs';
import { row } from '../harness/row.mjs';
import { signIn } from '../harness/sign-in.mjs';
import { restoreSnapshot } from '../snapshot.mjs';
import {
  actingTokenOf,
  answerOf,
  createRecord,
  historyMark,
  insertRecord,
  MISSING_ID,
  RESOURCES,
  type Resource,
  stateOf,
} from './scenario.js';

// The routes of the seven dictionaries: one row per route, each with its success case and every
// error the old code gives it. A write also records the table and history rows after its requests.
// The rows act with the token of actingTokenOf, and the collection read also records the demo user's
// answer. Refused requests are sent together, so each test stays inside the default time limit.
let demo = '';
beforeAll(async () => {
  demo = await signIn();
});

async function collectionGet(resource: Resource, token: string) {
  const [success, noToken, wrongFormat, demoUser] = await Promise.all([
    answerOf(resource.path, { token }),
    answerOf(resource.path),
    answerOf(`${resource.path}.xml`, { token }),
    answerOf(resource.path, { token: demo }),
  ]);
  return { success, noToken, wrongFormat, demo: demoUser };
}

async function collectionPost(resource: Resource, token: string) {
  const mark = await historyMark();
  const created = await answerOf(resource.path, { method: 'POST', token, body: resource.body });
  const [noToken, empty, invalid, wrongType, wrongFormat] = await Promise.all([
    answerOf(resource.path, { method: 'POST', body: resource.body }),
    answerOf(resource.path, { method: 'POST', token }),
    answerOf(resource.path, { method: 'POST', token, body: {} }),
    answerOf(resource.path, { method: 'POST', token, body: { name: 123 } }),
    answerOf(resource.path, { method: 'POST', token, body: 'not an object' }),
  ]);
  const state = await stateOf(resource.table, mark);
  return {
    created,
    noToken,
    empty,
    invalid,
    wrongType,
    wrongFormat,
    table: state.table,
    history: state.history,
  };
}

async function itemGet(resource: Resource, token: string) {
  const id = String(await createRecord(resource));
  const [success, noToken, unknown, wrongFormat] = await Promise.all([
    answerOf(`${resource.path}/${id}`, { token }),
    answerOf(`${resource.path}/${id}`),
    answerOf(`${resource.path}/${String(MISSING_ID)}`, { token }),
    answerOf(`${resource.path}/${id}.xml`, { token }),
  ]);
  return { success, noToken, unknown, wrongFormat };
}

async function itemPut(resource: Resource, token: string) {
  const inserted = await insertRecord(resource);
  const id = String(inserted.id);
  const mark = inserted.mark;
  const success = await answerOf(`${resource.path}/${id}`, {
    method: 'PUT',
    token,
    body: { ...resource.body, name: 'Renamed' },
  });
  const [noToken, unknown, empty, invalid, wrongType, wrongFormat] = await Promise.all([
    answerOf(`${resource.path}/${id}`, { method: 'PUT', body: resource.body }),
    answerOf(`${resource.path}/${String(MISSING_ID)}`, {
      method: 'PUT',
      token,
      body: resource.body,
    }),
    answerOf(`${resource.path}/${id}`, { method: 'PUT', token }),
    answerOf(`${resource.path}/${id}`, { method: 'PUT', token, body: { name: '' } }),
    answerOf(`${resource.path}/${id}`, { method: 'PUT', token, body: { name: 123 } }),
    answerOf(`${resource.path}/${id}`, { method: 'PUT', token, body: 'not an object' }),
  ]);
  const state = await stateOf(resource.table, mark);
  return {
    success,
    noToken,
    unknown,
    empty,
    invalid,
    wrongType,
    wrongFormat,
    table: state.table,
    history: state.history,
  };
}

async function itemDelete(resource: Resource, token: string) {
  const removed = await insertRecord(resource);
  const keptRecord = await insertRecord(resource);
  const id = String(removed.id);
  const kept = String(keptRecord.id);
  const mark = keptRecord.mark;
  const success = await answerOf(`${resource.path}/${id}`, { method: 'DELETE', token });
  const [noToken, unknown, wrongFormat] = await Promise.all([
    answerOf(`${resource.path}/${kept}`, { method: 'DELETE' }),
    answerOf(`${resource.path}/${String(MISSING_ID)}`, { method: 'DELETE', token }),
    answerOf(`${resource.path}/${kept}.xml`, { method: 'DELETE', token }),
  ]);
  const state = await stateOf(resource.table, mark);
  return {
    success,
    noToken,
    unknown,
    wrongFormat,
    table: state.table,
    history: state.history,
  };
}

const CAPTURES = {
  'get-collection': collectionGet,
  'post-collection': collectionPost,
  'get-item': itemGet,
  'put-item': itemPut,
  'delete-item': itemDelete,
};

// One describe per dictionary: its rows restore the seed and take their token after it.
for (const resource of RESOURCES) {
  describe(resource.slug, () => {
    let token = '';
    beforeEach(async () => {
      await restoreSnapshot();
      token = await actingTokenOf(resource, demo);
    });
    for (const [action, capture] of Object.entries(CAPTURES)) {
      const id = `dictionaries-route-api-${resource.slug}-${action}`;
      it(id, () => row(id, () => capture(resource, token), { rules: timeRules() }));
    }
  });
}
