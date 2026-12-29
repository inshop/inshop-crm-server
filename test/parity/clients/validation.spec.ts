import { beforeEach, it } from 'vitest';
import { row } from '../harness/row.mjs';
import { send } from '../http.mjs';
import { restoreSnapshot } from '../snapshot.mjs';
import { answerOf } from './answer.mjs';
import { signIn } from './principals.mjs';

// The violations of client, contact and address on post and put: each constraint of the entity
// refused, with the status and the full violation body. Each test starts from the snapshot.
const CLIENT = { name: 'Violation client', username: 'violation@example.test' };
const CONTACT = {
  value: 'violation@example.test',
  contactType: '/contact_types/4',
  client: '/clients/1',
};
const ADDRESS = {
  country: '/countries/1',
  client: '/clients/1',
  city: 'Violation city',
  street: 'Violation street',
  building: '1',
};

let token = '';

beforeEach(async () => {
  await restoreSnapshot();
  token = await signIn('demo');
});

// Records the answer of a post to a collection and of a put to one item, for the same body.
async function refusedOnBoth(id: string, collection: string, item: string, body: object) {
  await row(id, async () => ({
    post: answerOf(await send(collection, { method: 'POST', token, body })),
    put: answerOf(await send(item, { method: 'PUT', token, body })),
  }));
}

it('clients-validation-rules: refuses an empty body on the three entities, on post and put', async () => {
  await row('clients-validation-rules', async () => ({
    clientPost: answerOf(await send('/clients', { method: 'POST', token, body: {} })),
    clientPut: answerOf(await send('/clients/1', { method: 'PUT', token, body: {} })),
    contactPost: answerOf(await send('/contacts', { method: 'POST', token, body: {} })),
    contactPut: answerOf(await send('/contacts/1', { method: 'PUT', token, body: {} })),
    addressPost: answerOf(await send('/addresses', { method: 'POST', token, body: {} })),
    addressPut: answerOf(await send('/addresses/1', { method: 'PUT', token, body: {} })),
  }));
});

it('clients-violation-name-blank: refuses a blank name', async () => {
  await refusedOnBoth('clients-violation-name-blank', '/clients', '/clients/1', {
    ...CLIENT,
    name: '',
  });
});

it('clients-violation-username-blank: refuses a blank username', async () => {
  await refusedOnBoth('clients-violation-username-blank', '/clients', '/clients/1', {
    ...CLIENT,
    username: '',
  });
});

it('clients-violation-username-not-email: refuses a username that is not an email address', async () => {
  await refusedOnBoth('clients-violation-username-not-email', '/clients', '/clients/1', {
    ...CLIENT,
    username: 'not-an-email',
  });
});

it('clients-violation-username-taken: refuses the username of another client', async () => {
  await refusedOnBoth('clients-violation-username-taken', '/clients', '/clients/2', {
    ...CLIENT,
    username: 'mara82@kautzer.biz',
  });
});

it('clients-violation-name-wrong-type: refuses a name sent as a number', async () => {
  await refusedOnBoth('clients-violation-name-wrong-type', '/clients', '/clients/1', {
    ...CLIENT,
    name: 12345,
  });
});

it('clients-violation-contacts-value-blank: refuses a blank contact value', async () => {
  await refusedOnBoth('clients-violation-contacts-value-blank', '/contacts', '/contacts/1', {
    ...CONTACT,
    value: '',
  });
});

it('clients-violation-contacts-contact-type-null: refuses a contact without a contact type', async () => {
  await refusedOnBoth('clients-violation-contacts-contact-type-null', '/contacts', '/contacts/1', {
    ...CONTACT,
    contactType: null,
  });
});

it('clients-violation-contacts-client-blank: refuses a contact without a client', async () => {
  await refusedOnBoth('clients-violation-contacts-client-blank', '/contacts', '/contacts/1', {
    ...CONTACT,
    client: null,
  });
});

it('clients-violation-contacts-value-wrong-type: refuses a contact value sent as a number', async () => {
  await refusedOnBoth('clients-violation-contacts-value-wrong-type', '/contacts', '/contacts/1', {
    ...CONTACT,
    value: 42,
  });
});

it('clients-violation-addresses-country-null: refuses an address without a country', async () => {
  await refusedOnBoth('clients-violation-addresses-country-null', '/addresses', '/addresses/1', {
    ...ADDRESS,
    country: null,
  });
});

it('clients-violation-addresses-city-blank: refuses a blank city', async () => {
  await refusedOnBoth('clients-violation-addresses-city-blank', '/addresses', '/addresses/1', {
    ...ADDRESS,
    city: '',
  });
});

it('clients-violation-addresses-street-blank: refuses a blank street', async () => {
  await refusedOnBoth('clients-violation-addresses-street-blank', '/addresses', '/addresses/1', {
    ...ADDRESS,
    street: '',
  });
});

it('clients-violation-addresses-building-blank: refuses a blank building', async () => {
  await refusedOnBoth('clients-violation-addresses-building-blank', '/addresses', '/addresses/1', {
    ...ADDRESS,
    building: '',
  });
});
