import { beforeEach, it } from 'vitest';
import { row } from '../harness/row.mjs';
import { rows } from '../harness/database.mjs';
import { send } from '../http.mjs';
import { restoreSnapshot } from '../snapshot.mjs';
import { answerOf } from './answer.mjs';
import { listed, listedCases } from './listing.mjs';
import { signIn } from './principals.mjs';
import { linkLabels, seedLabels } from './seed.mjs';

// Scenarios: several filters of a list with an order and a page, and flows through several routes in
// one run: a client with its contacts and addresses, a client that is refused deletion until its
// contacts go, and the tables after a flow that links labels. Each test starts from the snapshot.
// The times a flow sets while it runs: of the answer's own item, and of the client, contacts and
// addresses an answer holds beside it.
const TIMES = {
  days: [
    'createdAt',
    'updatedAt',
    'client.createdAt',
    'client.updatedAt',
    'addresses.*.createdAt',
    'addresses.*.updatedAt',
    'contacts.*.createdAt',
    'contacts.*.updatedAt',
    'client.addresses.*.createdAt',
    'client.addresses.*.updatedAt',
    'client.contacts.*.createdAt',
    'client.contacts.*.updatedAt',
  ],
};
const CONTACT_TYPE = '/contact_types/4';
const COUNTRY = '/countries/1';

let token = '';
let labels: string[] = [];

beforeEach(async () => {
  await restoreSnapshot();
  token = await signIn('demo');
  labels = await seedLabels(['VIP', 'Lead']);
  const [vip, lead] = labels.map((iri) => Number(iri.split('/').pop()));
  await linkLabels([
    [1, vip],
    [2, vip],
    [2, lead],
  ]);
});

function post(path: string, body: object) {
  return send(path, { method: 'POST', token, body });
}

function put(path: string, body: object) {
  return send(path, { method: 'PUT', token, body });
}

function get(path: string) {
  return send(path, { token });
}

function remove(path: string) {
  return send(path, { method: 'DELETE', token });
}

function idOf(answer: { body: unknown }): number {
  return (answer.body as { id: number }).id;
}

// The client with its contacts and addresses: created, changed, read back, deleted in turn.
async function clientWithContacts(): Promise<Record<string, unknown>> {
  const client = await post('/clients', { name: 'Flow client', username: 'flow@example.test' });
  const id = idOf(client);
  const clientIri = `/clients/${id}`;
  const contact = await post('/contacts', {
    value: 'flow@example.test',
    contactType: CONTACT_TYPE,
    client: clientIri,
  });
  const address = await post('/addresses', {
    country: COUNTRY,
    city: 'Flow city',
    street: 'Flow street',
    building: '1',
    client: clientIri,
  });
  const changedContact = await put(`/contacts/${idOf(contact)}`, {
    value: 'flow-changed@example.test',
    contactType: CONTACT_TYPE,
    client: clientIri,
  });
  const changedAddress = await put(`/addresses/${idOf(address)}`, {
    country: COUNTRY,
    city: 'Changed city',
    street: 'Flow street',
    building: '1',
    client: clientIri,
  });
  const read = await get(clientIri);
  const readContacts = await listed(token, `${clientIri}/contacts`, '', ['value']);
  const readAddresses = await listed(token, `${clientIri}/addresses`, '', ['city']);
  const deletedContact = await remove(`/contacts/${idOf(contact)}`);
  const deletedAddress = await remove(`/addresses/${idOf(address)}`);
  const deletedClient = await remove(clientIri);
  return {
    createdClient: answerOf(client, TIMES),
    createdContact: answerOf(contact, TIMES),
    createdAddress: answerOf(address, TIMES),
    changedContact: answerOf(changedContact, TIMES),
    changedAddress: answerOf(changedAddress, TIMES),
    readClient: answerOf(read, TIMES),
    readContacts,
    readAddresses,
    deletedContact: answerOf(deletedContact),
    deletedAddress: answerOf(deletedAddress),
    deletedClient: answerOf(deletedClient),
  };
}

// A client with labels, contacts and addresses, with the contacts and addresses deleted; the client
// and its label links stay, as the table rows read them.
async function linkedClientFlow(): Promise<void> {
  const client = await post('/clients', {
    name: 'Linked client',
    username: 'linked@example.test',
    labels: [labels[0], labels[1]],
  });
  const clientIri = `/clients/${idOf(client)}`;
  const contact = await post('/contacts', {
    value: 'linked@example.test',
    contactType: CONTACT_TYPE,
    client: clientIri,
  });
  const address = await post('/addresses', {
    country: COUNTRY,
    city: 'Linked city',
    street: 'Linked street',
    building: '2',
    client: clientIri,
  });
  await put(clientIri, {
    name: 'Linked client changed',
    username: 'linked@example.test',
    labels: [labels[0]],
  });
  await remove(`/contacts/${idOf(contact)}`);
  await remove(`/addresses/${idOf(address)}`);
}

const FILTERED = [
  ['first page', ''],
  ['second page', 'page=2'],
];

it('clients-scenario-clients-filters-order-paging: narrows the clients by four filters with an order and two pages', async () => {
  const label = Number(labels[0].split('/').pop());
  const base = `name=e&contacts.value=gmail&labels.id=${label}&order[name]=asc&itemsPerPage=1`;
  await row('clients-scenario-clients-filters-order-paging', () =>
    listedCases(
      token,
      '/clients',
      ['name'],
      FILTERED.map(([name, page]) => [name, page ? `${base}&${page}` : base]),
    ),
  );
});

it('clients-scenario-contacts-filters-order-paging: narrows the contacts by two filters with an order and two pages', async () => {
  const base = 'value=gmail&contactType.name=Mobile&order[value]=desc&itemsPerPage=2';
  await row('clients-scenario-contacts-filters-order-paging', () =>
    listedCases(
      token,
      '/contacts',
      ['value'],
      FILTERED.map(([name, page]) => [name, page ? `${base}&${page}` : base]),
    ),
  );
});

it('clients-scenario-addresses-filters-order-paging: narrows the addresses by two filters with an order and two pages', async () => {
  const base = 'country.name=Kazakh&street=a&order[street]=asc&itemsPerPage=1';
  await row('clients-scenario-addresses-filters-order-paging', () =>
    listedCases(
      token,
      '/addresses',
      ['street'],
      FILTERED.map(([name, page]) => [name, page ? `${base}&${page}` : base]),
    ),
  );
});

it('clients-scenario-client-with-contacts: creates, changes, reads and deletes a client with its contacts and addresses', async () => {
  await row('clients-scenario-client-with-contacts', clientWithContacts);
});

it('clients-scenario-client-delete-blocked-then-cleared: refuses a client delete until its contact is deleted', async () => {
  await row('clients-scenario-client-delete-blocked-then-cleared', async () => {
    const client = await post('/clients', {
      name: 'Blocked client',
      username: 'blocked@example.test',
    });
    const contact = await post('/contacts', {
      value: 'blocked@example.test',
      contactType: CONTACT_TYPE,
      client: `/clients/${idOf(client)}`,
    });
    const blocked = await remove(`/clients/${idOf(client)}`);
    const removedContact = await remove(`/contacts/${idOf(contact)}`);
    const cleared = await remove(`/clients/${idOf(client)}`);
    const gone = await get(`/clients/${idOf(client)}`);
    return {
      blocked: answerOf(blocked),
      removedContact: answerOf(removedContact),
      cleared: answerOf(cleared),
      gone: answerOf(gone),
    };
  });
});

it('clients-table-client: reads the client table after a flow with label links', async () => {
  await linkedClientFlow();
  await row('clients-table-client', () =>
    rows('select id, name, username, description, is_active from client order by id'),
  );
});

it('clients-table-contact: reads the contact table after a flow with label links', async () => {
  await linkedClientFlow();
  await row('clients-table-contact', () =>
    rows('select id, value, client_id, contact_type_id, is_active from contact order by id'),
  );
});

it('clients-table-address: reads the address table after a flow with label links', async () => {
  await linkedClientFlow();
  await row('clients-table-address', () =>
    rows(
      'select id, client_id, country_id, city, street, building, is_active from address order by id',
    ),
  );
});

it('clients-table-client-label: reads the label links after a flow with label links', async () => {
  await linkedClientFlow();
  await row('clients-table-client-label', () =>
    rows('select client_id, label_id from client_label order by client_id, label_id'),
  );
});
