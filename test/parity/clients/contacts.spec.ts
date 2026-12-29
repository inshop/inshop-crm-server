import { beforeEach, it } from 'vitest';
import { row } from '../harness/row.mjs';
import { send } from '../http.mjs';
import { restoreSnapshot } from '../snapshot.mjs';
import { answerOf } from './answer.mjs';
import { signIn } from './principals.mjs';

// The admin contacts: the collection and one record, their unknown ids, malformed bodies, the IRIs
// of the client and the contact type on post and put, and a save of the whole record. Each test
// starts from the snapshot.
const TIMES = { days: ['createdAt', 'updatedAt'] };
const UNKNOWN = '/contacts/999999';
const MALFORMED = '{"name":';

let token = '';

beforeEach(async () => {
  await restoreSnapshot();
  token = await signIn('demo');
});

// A contact body with its two relations valid, except the one field under test.
function contactWith(field: 'client' | 'contactType', value: unknown) {
  return {
    value: 'relation@example.test',
    contactType: '/contact_types/4',
    client: '/clients/1',
    [field]: value,
  };
}

// Records the answer of a post and of a put of a contact that has the value under test.
async function relation(id: string, field: 'client' | 'contactType', value: unknown) {
  await row(id, async () => ({
    post: answerOf(
      await send('/contacts', { method: 'POST', token, body: contactWith(field, value) }),
      TIMES,
    ),
    put: answerOf(
      await send('/contacts/1', { method: 'PUT', token, body: contactWith(field, value) }),
      TIMES,
    ),
  }));
}

it('clients-route-api-contacts-get-collection: lists the contacts', async () => {
  await row('clients-route-api-contacts-get-collection', async () =>
    answerOf(await send('/contacts', { token })),
  );
});

it('clients-route-api-contacts-post-collection: creates one contact from the body', async () => {
  await row('clients-route-api-contacts-post-collection', async () =>
    answerOf(
      await send('/contacts', { method: 'POST', token, body: contactWith('client', '/clients/1') }),
      TIMES,
    ),
  );
});

it('clients-route-api-contacts-get-item: reads one contact by id', async () => {
  await row('clients-route-api-contacts-get-item', async () =>
    answerOf(await send('/contacts/1', { token })),
  );
});

it('clients-route-api-contacts-put-item: updates one contact from the body', async () => {
  await row('clients-route-api-contacts-put-item', async () =>
    answerOf(
      await send('/contacts/1', {
        method: 'PUT',
        token,
        body: { ...contactWith('client', '/clients/1'), value: '(312) 000-1111' },
      }),
      TIMES,
    ),
  );
});

it('clients-route-api-contacts-delete-item: deletes one contact', async () => {
  await row('clients-route-api-contacts-delete-item', async () => {
    const created = await send('/contacts', {
      method: 'POST',
      token,
      body: contactWith('client', '/clients/1'),
    });
    const id = (created.body as { id: number }).id;
    const deleted = await send(`/contacts/${String(id)}`, { method: 'DELETE', token });
    const read = await send(`/contacts/${String(id)}`, { token });
    return { deleted: answerOf(deleted), read: answerOf(read) };
  });
});

it('clients-route-contacts-get-item-unknown-id: refuses an id no contact has', async () => {
  await row('clients-route-contacts-get-item-unknown-id', async () =>
    answerOf(await send(UNKNOWN, { token })),
  );
});

it('clients-route-contacts-post-collection-malformed-body: refuses a body that is not JSON', async () => {
  await row('clients-route-contacts-post-collection-malformed-body', async () =>
    answerOf(await send('/contacts', { method: 'POST', token, text: MALFORMED })),
  );
});

it('clients-route-contacts-put-item-unknown-id: refuses an id no contact has', async () => {
  await row('clients-route-contacts-put-item-unknown-id', async () =>
    answerOf(
      await send(UNKNOWN, { method: 'PUT', token, body: contactWith('client', '/clients/1') }),
    ),
  );
});

it('clients-route-contacts-put-item-malformed-body: refuses a body that is not JSON', async () => {
  await row('clients-route-contacts-put-item-malformed-body', async () =>
    answerOf(await send('/contacts/1', { method: 'PUT', token, text: MALFORMED })),
  );
});

it('clients-route-contacts-delete-item-unknown-id: refuses an id no contact has', async () => {
  await row('clients-route-contacts-delete-item-unknown-id', async () =>
    answerOf(await send(UNKNOWN, { method: 'DELETE', token })),
  );
});

it('clients-relation-contacts-client-iri: links the client given as an IRI', async () => {
  await relation('clients-relation-contacts-client-iri', 'client', '/clients/1');
});

it('clients-relation-contacts-client-unknown-iri: refuses a client IRI no client has', async () => {
  await relation('clients-relation-contacts-client-unknown-iri', 'client', '/clients/999999');
});

it('clients-relation-contacts-client-other-resource-iri: refuses the IRI of a country', async () => {
  await relation('clients-relation-contacts-client-other-resource-iri', 'client', '/countries/1');
});

it('clients-relation-contacts-client-plain-id: refuses a client given as a plain id', async () => {
  await relation('clients-relation-contacts-client-plain-id', 'client', 1);
});

it('clients-relation-contacts-contact-type-iri: links the contact type given as an IRI', async () => {
  await relation('clients-relation-contacts-contact-type-iri', 'contactType', '/contact_types/4');
});

it('clients-relation-contacts-contact-type-unknown-iri: refuses a contact type IRI no row has', async () => {
  await relation(
    'clients-relation-contacts-contact-type-unknown-iri',
    'contactType',
    '/contact_types/999',
  );
});

it('clients-relation-contacts-contact-type-other-resource-iri: refuses the IRI of a country', async () => {
  await relation(
    'clients-relation-contacts-contact-type-other-resource-iri',
    'contactType',
    '/countries/1',
  );
});

it('clients-relation-contacts-contact-type-plain-id: refuses a contact type given as a plain id', async () => {
  await relation('clients-relation-contacts-contact-type-plain-id', 'contactType', 4);
});

it('clients-save-contacts-whole-body-unknown-field: saves the whole GET body with an unknown field, then reads it', async () => {
  await row('clients-save-contacts-whole-body-unknown-field', async () => {
    const whole = (await send('/contacts/1', { token })).body as Record<string, unknown>;
    const put = await send('/contacts/1', {
      method: 'PUT',
      token,
      body: { ...whole, unknownField: 'sent back' },
    });
    const read = await send('/contacts/1', { token });
    return { put: answerOf(put, TIMES), read: answerOf(read, TIMES) };
  });
});
