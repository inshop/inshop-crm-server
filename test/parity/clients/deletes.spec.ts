import { beforeEach, it } from 'vitest';
import { rows } from '../harness/database.mjs';
import { row } from '../harness/row.mjs';
import { send } from '../http.mjs';
import { restoreSnapshot } from '../snapshot.mjs';
import { answerOf } from './answer.mjs';
import { signIn } from './principals.mjs';
import { seedLabels } from './seed.mjs';

// The deletes of a client, a contact and an address. A client is refused while one of its
// collections has items (EntityRemoveListener), so each relation gets a client of its own that has
// that relation alone. Each test starts from the snapshot.
const CLIENT_USERNAME = 'delete-client@example.test';

let token = '';

beforeEach(async () => {
  await restoreSnapshot();
  token = await signIn('demo');
});

// Makes a client with no relations, or with the labels given as IRIs.
async function newClient(labels: string[] = []): Promise<number> {
  const created = await send('/clients', {
    method: 'POST',
    token,
    body: { name: 'Delete client', username: CLIENT_USERNAME, labels },
  });
  return (created.body as { id: number }).id;
}

async function relate(path: string, body: object): Promise<void> {
  await send(path, { method: 'POST', token, body });
}

// Deletes one client and records the answer with the rows that stay in the tables of its relations.
async function removedClient(client: number) {
  const deleted = await send(`/clients/${String(client)}`, { method: 'DELETE', token });
  return {
    deleted: answerOf(deleted),
    client: await rows('select id, name from client order by id'),
    contact: await rows('select id, client_id from contact order by id'),
    address: await rows('select id, client_id from address order by id'),
    project: await rows('select id, client_id from project order by id'),
    document: await rows('select id, client_id from document order by id'),
    clientLabel: await rows(
      'select client_id, label_id from client_label order by client_id, label_id',
    ),
  };
}

it('clients-deletes: removes a client with no relations and refuses a client with contacts', async () => {
  await row('clients-deletes', async () => {
    const alone = await newClient();
    const removed = await removedClient(alone);
    const withContacts = await newClient();
    await relate('/contacts', {
      value: 'delete@example.test',
      contactType: '/contact_types/4',
      client: `/clients/${String(withContacts)}`,
    });
    return { removed, refused: await removedClient(withContacts) };
  });
});

it('clients-delete-no-relations: removes a client with no relations', async () => {
  await row('clients-delete-no-relations', async () => removedClient(await newClient()));
});

it('clients-delete-with-contacts: refuses a client with contacts', async () => {
  await row('clients-delete-with-contacts', async () => {
    const client = await newClient();
    await relate('/contacts', {
      value: 'delete@example.test',
      contactType: '/contact_types/4',
      client: `/clients/${String(client)}`,
    });
    return removedClient(client);
  });
});

it('clients-delete-with-addresses: refuses a client with addresses', async () => {
  await row('clients-delete-with-addresses', async () => {
    const client = await newClient();
    await relate('/addresses', {
      country: '/countries/1',
      client: `/clients/${String(client)}`,
      city: 'Delete city',
      street: 'Delete street',
      building: '1',
    });
    return removedClient(client);
  });
});

it('clients-delete-with-projects: refuses a client with projects', async () => {
  await row('clients-delete-with-projects', async () => {
    const client = await newClient();
    await relate('/projects', {
      name: 'Delete project',
      client: `/clients/${String(client)}`,
      status: '/project_statuses/1',
      type: '/project_types/1',
    });
    return removedClient(client);
  });
});

it('clients-delete-with-documents: refuses a client with documents', async () => {
  await row('clients-delete-with-documents', async () => {
    const client = await newClient();
    await relate('/documents', { name: 'Delete document', client: `/clients/${String(client)}` });
    return removedClient(client);
  });
});

it('clients-delete-with-labels: refuses a client with labels and keeps the label links', async () => {
  await row('clients-delete-with-labels', async () => {
    const client = await newClient(await seedLabels(['Delete label']));
    return removedClient(client);
  });
});

it('clients-delete-contacts-keeps-related-client-and-contact-type: removes one contact and keeps its client and contact type', async () => {
  await row('clients-delete-contacts-keeps-related-client-and-contact-type', async () => {
    const deleted = await send('/contacts/1', { method: 'DELETE', token });
    return {
      deleted: answerOf(deleted),
      contact: await rows('select id, client_id from contact order by id'),
      client: await rows('select id, name from client order by id'),
      contactType: await rows('select id, name from contact_type order by id'),
    };
  });
});

it('clients-delete-addresses-keeps-related-client-and-country: removes one address and keeps its client and country', async () => {
  await row('clients-delete-addresses-keeps-related-client-and-country', async () => {
    const deleted = await send('/addresses/1', { method: 'DELETE', token });
    return {
      deleted: answerOf(deleted),
      address: await rows('select id, client_id from address order by id'),
      client: await rows('select id, name from client order by id'),
      country: await rows('select id, name from country order by id'),
    };
  });
});
