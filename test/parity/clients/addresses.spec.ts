import { beforeEach, it } from 'vitest';
import { row } from '../harness/row.mjs';
import { send } from '../http.mjs';
import { restoreSnapshot } from '../snapshot.mjs';
import { answerOf } from './answer.mjs';
import { signIn } from './principals.mjs';

// The admin addresses: the collection and one record, their unknown ids, malformed bodies, the IRIs
// of the country and the client on post and put, and a save of the whole record. Each test starts
// from the snapshot.
const TIMES = { days: ['createdAt', 'updatedAt'] };
const UNKNOWN = '/addresses/999999';
const MALFORMED = '{"city":';

let token = '';

beforeEach(async () => {
  await restoreSnapshot();
  token = await signIn('demo');
});

// An address body with its two relations valid, except the one field under test.
function addressWith(field: 'country' | 'client', value: unknown) {
  return {
    country: '/countries/1',
    client: '/clients/1',
    city: 'Parity city',
    street: 'Parity street',
    building: '1',
    [field]: value,
  };
}

// Records the answer of a post and of a put of an address that has the value under test.
async function relation(id: string, field: 'country' | 'client', value: unknown) {
  await row(id, async () => ({
    post: answerOf(
      await send('/addresses', { method: 'POST', token, body: addressWith(field, value) }),
      TIMES,
    ),
    put: answerOf(
      await send('/addresses/1', { method: 'PUT', token, body: addressWith(field, value) }),
      TIMES,
    ),
  }));
}

it('clients-route-api-addresses-get-collection: lists the addresses', async () => {
  await row('clients-route-api-addresses-get-collection', async () =>
    answerOf(await send('/addresses', { token })),
  );
});

it('clients-route-api-addresses-post-collection: creates one address from the body', async () => {
  await row('clients-route-api-addresses-post-collection', async () =>
    answerOf(
      await send('/addresses', {
        method: 'POST',
        token,
        body: addressWith('country', '/countries/1'),
      }),
      TIMES,
    ),
  );
});

it('clients-route-api-addresses-get-item: reads one address by id', async () => {
  await row('clients-route-api-addresses-get-item', async () =>
    answerOf(await send('/addresses/1', { token })),
  );
});

it('clients-route-api-addresses-put-item: updates one address from the body', async () => {
  await row('clients-route-api-addresses-put-item', async () =>
    answerOf(
      await send('/addresses/1', {
        method: 'PUT',
        token,
        body: { ...addressWith('country', '/countries/1'), city: 'Renamed city' },
      }),
      TIMES,
    ),
  );
});

it('clients-route-api-addresses-delete-item: deletes one address', async () => {
  await row('clients-route-api-addresses-delete-item', async () => {
    const created = await send('/addresses', {
      method: 'POST',
      token,
      body: addressWith('country', '/countries/1'),
    });
    const id = (created.body as { id: number }).id;
    const deleted = await send(`/addresses/${String(id)}`, { method: 'DELETE', token });
    const read = await send(`/addresses/${String(id)}`, { token });
    return { deleted: answerOf(deleted), read: answerOf(read) };
  });
});

it('clients-route-addresses-get-item-unknown-id: refuses an id no address has', async () => {
  await row('clients-route-addresses-get-item-unknown-id', async () =>
    answerOf(await send(UNKNOWN, { token })),
  );
});

it('clients-route-addresses-post-collection-malformed-body: refuses a body that is not JSON', async () => {
  await row('clients-route-addresses-post-collection-malformed-body', async () =>
    answerOf(await send('/addresses', { method: 'POST', token, text: MALFORMED })),
  );
});

it('clients-route-addresses-put-item-unknown-id: refuses an id no address has', async () => {
  await row('clients-route-addresses-put-item-unknown-id', async () =>
    answerOf(
      await send(UNKNOWN, { method: 'PUT', token, body: addressWith('country', '/countries/1') }),
    ),
  );
});

it('clients-route-addresses-put-item-malformed-body: refuses a body that is not JSON', async () => {
  await row('clients-route-addresses-put-item-malformed-body', async () =>
    answerOf(await send('/addresses/1', { method: 'PUT', token, text: MALFORMED })),
  );
});

it('clients-route-addresses-delete-item-unknown-id: refuses an id no address has', async () => {
  await row('clients-route-addresses-delete-item-unknown-id', async () =>
    answerOf(await send(UNKNOWN, { method: 'DELETE', token })),
  );
});

it('clients-relation-addresses-country-iri: links the country given as an IRI', async () => {
  await relation('clients-relation-addresses-country-iri', 'country', '/countries/1');
});

it('clients-relation-addresses-country-unknown-iri: refuses a country IRI no country has', async () => {
  await relation('clients-relation-addresses-country-unknown-iri', 'country', '/countries/999');
});

it('clients-relation-addresses-country-other-resource-iri: refuses the IRI of a client', async () => {
  await relation('clients-relation-addresses-country-other-resource-iri', 'country', '/clients/1');
});

it('clients-relation-addresses-country-plain-id: refuses a country given as a plain id', async () => {
  await relation('clients-relation-addresses-country-plain-id', 'country', 1);
});

it('clients-relation-addresses-client-iri: links the client given as an IRI', async () => {
  await relation('clients-relation-addresses-client-iri', 'client', '/clients/1');
});

it('clients-relation-addresses-client-unknown-iri: refuses a client IRI no client has', async () => {
  await relation('clients-relation-addresses-client-unknown-iri', 'client', '/clients/999999');
});

it('clients-relation-addresses-client-other-resource-iri: refuses the IRI of a country', async () => {
  await relation('clients-relation-addresses-client-other-resource-iri', 'client', '/countries/1');
});

it('clients-relation-addresses-client-plain-id: refuses a client given as a plain id', async () => {
  await relation('clients-relation-addresses-client-plain-id', 'client', 1);
});

it('clients-save-addresses-whole-body-unknown-field: saves the whole GET body with an unknown field, then reads it', async () => {
  await row('clients-save-addresses-whole-body-unknown-field', async () => {
    const whole = (await send('/addresses/1', { token })).body as Record<string, unknown>;
    const put = await send('/addresses/1', {
      method: 'PUT',
      token,
      body: { ...whole, unknownField: 'sent back' },
    });
    const read = await send('/addresses/1', { token });
    return { put: answerOf(put, TIMES), read: answerOf(read, TIMES) };
  });
});
