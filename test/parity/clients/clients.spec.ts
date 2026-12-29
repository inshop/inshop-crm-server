import { beforeEach, it } from 'vitest';
import { row } from '../harness/row.mjs';
import { send } from '../http.mjs';
import { restoreSnapshot } from '../snapshot.mjs';
import { answerOf } from './answer.mjs';
import { signIn } from './principals.mjs';
import { seedLabels } from './seed.mjs';

// The admin clients: the collection and one record, their unknown ids, malformed bodies, formats,
// labels by IRI and a save of the whole record. Each test starts from the snapshot, with two labels.
const TIMES = { days: ['createdAt', 'updatedAt'] };
const NEW_CLIENT = { name: 'Parity client', username: 'parity@example.test', description: 'Kept' };
const MALFORMED = '{"name":';
const UNKNOWN = '/clients/999999';
// The debug toolbar of the API page draws random six-digit hex ids (its element ids, its profiler
// links and its load call), and its script a random 32-digit nonce.
const PAGE_RANDOM = [
  {
    field: 'body',
    form: 'random' as const,
    pattern: String.raw`(?<=sf[A-Za-z]*-|sfwdt|_profiler/|_wdt/|loadToolbar\(')[0-9a-f]{6}`,
  },
  { field: 'body', form: 'random' as const, pattern: String.raw`(?<=nonce=")[0-9a-f]{32}` },
];

let token = '';
let labels: string[] = [];

beforeEach(async () => {
  await restoreSnapshot();
  token = await signIn('demo');
  labels = await seedLabels(['VIP', 'Lead']);
});

it('clients-route-api-clients-get-collection: lists the clients', async () => {
  await row('clients-route-api-clients-get-collection', async () =>
    answerOf(await send('/clients', { token })),
  );
});

it('clients-route-api-clients-post-collection: creates one client from the body', async () => {
  await row('clients-route-api-clients-post-collection', async () =>
    answerOf(await send('/clients', { method: 'POST', token, body: NEW_CLIENT }), TIMES),
  );
});

it('clients-route-api-clients-get-item: reads one client by id', async () => {
  await row('clients-route-api-clients-get-item', async () =>
    answerOf(await send('/clients/1', { token })),
  );
});

it('clients-route-api-clients-put-item: updates one client from the body', async () => {
  await row('clients-route-api-clients-put-item', async () =>
    answerOf(
      await send('/clients/1', {
        method: 'PUT',
        token,
        body: { name: 'Renamed client', username: 'mara82@kautzer.biz' },
      }),
      TIMES,
    ),
  );
});

it('clients-route-api-clients-delete-item: deletes one client with no relations', async () => {
  await row('clients-route-api-clients-delete-item', async () => {
    const created = await send('/clients', { method: 'POST', token, body: NEW_CLIENT });
    const id = (created.body as { id: number }).id;
    const deleted = await send(`/clients/${String(id)}`, { method: 'DELETE', token });
    const read = await send(`/clients/${String(id)}`, { token });
    return { deleted: answerOf(deleted), read: answerOf(read) };
  });
});

it('clients-route-api-clients-get-item-unknown-id: refuses an id no client has', async () => {
  await row('clients-route-api-clients-get-item-unknown-id', async () =>
    answerOf(await send(UNKNOWN, { token })),
  );
});

it('clients-route-api-clients-post-collection-malformed-body: refuses a body that is not JSON', async () => {
  await row('clients-route-api-clients-post-collection-malformed-body', async () =>
    answerOf(await send('/clients', { method: 'POST', token, text: MALFORMED })),
  );
});

it('clients-route-api-clients-put-item-unknown-id: refuses an id no client has', async () => {
  await row('clients-route-api-clients-put-item-unknown-id', async () =>
    answerOf(
      await send(UNKNOWN, {
        method: 'PUT',
        token,
        body: { name: 'Nobody', username: 'nobody@example.test' },
      }),
    ),
  );
});

it('clients-route-api-clients-put-item-malformed-body: refuses a body that is not JSON', async () => {
  await row('clients-route-api-clients-put-item-malformed-body', async () =>
    answerOf(await send('/clients/1', { method: 'PUT', token, text: MALFORMED })),
  );
});

it('clients-route-api-clients-delete-item-unknown-id: refuses an id no client has', async () => {
  await row('clients-route-api-clients-delete-item-unknown-id', async () =>
    answerOf(await send(UNKNOWN, { method: 'DELETE', token })),
  );
});

it('clients-format-get-item-json-suffix: answers plain JSON for the .json suffix', async () => {
  await row('clients-format-get-item-json-suffix', async () =>
    answerOf(await send('/clients/1.json', { token })),
  );
});

it('clients-format-get-item-accept-json: answers plain JSON for an Accept of application/json', async () => {
  await row('clients-format-get-item-accept-json', async () =>
    answerOf(await send('/clients/1', { token, headers: { accept: 'application/json' } })),
  );
});

it('clients-format-get-item-accept-html: answers the API page for an Accept of text/html', async () => {
  await row(
    'clients-format-get-item-accept-html',
    async () => answerOf(await send('/clients/1', { token, headers: { accept: 'text/html' } })),
    { rules: PAGE_RANDOM },
  );
});

it('clients-format-get-item-accept-unsupported: refuses an Accept the old config does not declare', async () => {
  await row('clients-format-get-item-accept-unsupported', async () =>
    answerOf(await send('/clients/1', { token, headers: { accept: 'application/xml' } })),
  );
});

it('clients-language-violation-accept-language: gives the same violations in Polish', async () => {
  await row('clients-language-violation-accept-language', async () => ({
    plain: answerOf(await send('/clients', { method: 'POST', token, body: {} })),
    polish: answerOf(
      await send('/clients', {
        method: 'POST',
        token,
        body: {},
        headers: { 'accept-language': 'pl' },
      }),
    ),
  }));
});

it('clients-relation-labels-iri: links the labels given as IRIs on post and put', async () => {
  await row('clients-relation-labels-iri', async () => ({
    post: answerOf(
      await send('/clients', { method: 'POST', token, body: { ...NEW_CLIENT, labels } }),
      TIMES,
    ),
    put: answerOf(
      await send('/clients/1', {
        method: 'PUT',
        token,
        body: { name: 'Labelled', username: 'mara82@kautzer.biz', labels },
      }),
      TIMES,
    ),
  }));
});

it('clients-relation-labels-unknown-iri: refuses a label IRI no row has on post and put', async () => {
  await row('clients-relation-labels-unknown-iri', async () => ({
    post: answerOf(
      await send('/clients', {
        method: 'POST',
        token,
        body: { ...NEW_CLIENT, labels: ['/labels/999'] },
      }),
    ),
    put: answerOf(
      await send('/clients/1', {
        method: 'PUT',
        token,
        body: { name: 'Labelled', username: 'mara82@kautzer.biz', labels: ['/labels/999'] },
      }),
    ),
  }));
});

it('clients-relation-labels-other-resource-iri: refuses the IRI of a country on post and put', async () => {
  await row('clients-relation-labels-other-resource-iri', async () => ({
    post: answerOf(
      await send('/clients', {
        method: 'POST',
        token,
        body: { ...NEW_CLIENT, labels: ['/countries/1'] },
      }),
    ),
    put: answerOf(
      await send('/clients/1', {
        method: 'PUT',
        token,
        body: { name: 'Labelled', username: 'mara82@kautzer.biz', labels: ['/countries/1'] },
      }),
    ),
  }));
});

it('clients-relation-labels-plain-id: refuses labels given as plain ids on post and put', async () => {
  await row('clients-relation-labels-plain-id', async () => ({
    post: answerOf(
      await send('/clients', { method: 'POST', token, body: { ...NEW_CLIENT, labels: [1, 2] } }),
    ),
    put: answerOf(
      await send('/clients/1', {
        method: 'PUT',
        token,
        body: { name: 'Labelled', username: 'mara82@kautzer.biz', labels: [1, 2] },
      }),
    ),
  }));
});

it('clients-save-whole-body-unknown-field: saves the whole GET body with an unknown field, then reads it', async () => {
  await row('clients-save-whole-body-unknown-field', async () => {
    const whole = (await send('/clients/1', { token })).body as Record<string, unknown>;
    const put = await send('/clients/1', {
      method: 'PUT',
      token,
      body: { ...whole, unknownField: 'sent back' },
    });
    const read = await send('/clients/1', { token });
    return { put: answerOf(put, TIMES), read: answerOf(read, TIMES) };
  });
});
