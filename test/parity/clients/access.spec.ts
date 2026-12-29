import { beforeAll, beforeEach, it } from 'vitest';
import { row } from '../harness/row.mjs';
import { send } from '../http.mjs';
import { restoreSnapshot } from '../snapshot.mjs';
import { answerOf } from './answer.mjs';
import { principalWith, principalsWith, signIn } from './principals.mjs';

// The rights of each route of the area: an anonymous call, a holder of every role of the area but
// the one the route needs, and a holder of only that role. A subresource needs no role of its own,
// so its holders are a holder of every role and a holder of none. Each test starts from the snapshot.
const AREA_ROLES = [
  'ROLE_ADDRESS_LIST',
  'ROLE_ADDRESS_CREATE',
  'ROLE_ADDRESS_SHOW',
  'ROLE_ADDRESS_UPDATE',
  'ROLE_ADDRESS_DELETE',
  'ROLE_CLIENT_LIST',
  'ROLE_CLIENT_CREATE',
  'ROLE_CLIENT_SHOW',
  'ROLE_CLIENT_UPDATE',
  'ROLE_CLIENT_DELETE',
  'ROLE_CONTACT_LIST',
  'ROLE_CONTACT_CREATE',
  'ROLE_CONTACT_SHOW',
  'ROLE_CONTACT_UPDATE',
  'ROLE_CONTACT_DELETE',
];
const TIMES = { days: ['createdAt', 'updatedAt'] };
const CLIENT = { name: 'Rights client', username: 'rights@example.test' };
const CONTACT = {
  value: 'rights@example.test',
  contactType: '/contact_types/4',
  client: '/clients/1',
};
const ADDRESS = {
  country: '/countries/1',
  client: '/clients/1',
  city: 'Rights city',
  street: 'Rights street',
  building: '1',
};

type Request = { method: 'GET' | 'POST' | 'PUT' | 'DELETE'; path: string; body?: object };
type Route = { id: string; role: string | null; request: Request };

// {client} stands for the id of a client with no relations, made for the request that needs it.
const ROUTES: Route[] = [
  {
    id: 'clients-access-api-addresses-delete-item',
    role: 'ROLE_ADDRESS_DELETE',
    request: { method: 'DELETE', path: '/addresses/1' },
  },
  {
    id: 'clients-access-api-clients-delete-item',
    role: 'ROLE_CLIENT_DELETE',
    request: { method: 'DELETE', path: '/clients/{client}' },
  },
  {
    id: 'clients-access-api-contacts-delete-item',
    role: 'ROLE_CONTACT_DELETE',
    request: { method: 'DELETE', path: '/contacts/1' },
  },
  {
    id: 'clients-access-api-addresses-get-collection',
    role: 'ROLE_ADDRESS_LIST',
    request: { method: 'GET', path: '/addresses' },
  },
  {
    id: 'clients-access-api-addresses-post-collection',
    role: 'ROLE_ADDRESS_CREATE',
    request: { method: 'POST', path: '/addresses', body: ADDRESS },
  },
  {
    id: 'clients-access-api-addresses-get-item',
    role: 'ROLE_ADDRESS_SHOW',
    request: { method: 'GET', path: '/addresses/1' },
  },
  {
    id: 'clients-access-api-addresses-put-item',
    role: 'ROLE_ADDRESS_UPDATE',
    request: { method: 'PUT', path: '/addresses/1', body: ADDRESS },
  },
  {
    id: 'clients-access-api-clients-get-collection',
    role: 'ROLE_CLIENT_LIST',
    request: { method: 'GET', path: '/clients' },
  },
  {
    id: 'clients-access-api-clients-post-collection',
    role: 'ROLE_CLIENT_CREATE',
    request: { method: 'POST', path: '/clients', body: CLIENT },
  },
  {
    id: 'clients-access-api-clients-get-item',
    role: 'ROLE_CLIENT_SHOW',
    request: { method: 'GET', path: '/clients/1' },
  },
  {
    id: 'clients-access-api-clients-put-item',
    role: 'ROLE_CLIENT_UPDATE',
    request: { method: 'PUT', path: '/clients/1', body: CLIENT },
  },
  {
    id: 'clients-access-api-clients-addresses-get-subresource',
    role: null,
    request: { method: 'GET', path: '/clients/1/addresses' },
  },
  {
    id: 'clients-access-api-clients-contacts-get-subresource',
    role: null,
    request: { method: 'GET', path: '/clients/1/contacts' },
  },
  {
    id: 'clients-access-api-clients-projects-get-subresource',
    role: null,
    request: { method: 'GET', path: '/clients/1/projects' },
  },
  {
    id: 'clients-access-api-clients-documents-get-subresource',
    role: null,
    request: { method: 'GET', path: '/clients/1/documents' },
  },
  {
    id: 'clients-access-api-clients-documents-files-get-subresource',
    role: null,
    request: { method: 'GET', path: '/clients/1/documents/1/files' },
  },
  {
    id: 'clients-access-api-contacts-get-collection',
    role: 'ROLE_CONTACT_LIST',
    request: { method: 'GET', path: '/contacts' },
  },
  {
    id: 'clients-access-api-contacts-post-collection',
    role: 'ROLE_CONTACT_CREATE',
    request: { method: 'POST', path: '/contacts', body: CONTACT },
  },
  {
    id: 'clients-access-api-contacts-get-item',
    role: 'ROLE_CONTACT_SHOW',
    request: { method: 'GET', path: '/contacts/1' },
  },
  {
    id: 'clients-access-api-contacts-put-item',
    role: 'ROLE_CONTACT_UPDATE',
    request: { method: 'PUT', path: '/contacts/1', body: CONTACT },
  },
];

// Demo's token is read once for the file: a token outlives the snapshot restore, which keeps demo
// as it was, so each test saves one sign-in and stays within its time limit.
let token = '';

beforeAll(async () => {
  token = await signIn('demo');
});

beforeEach(async () => {
  await restoreSnapshot();
});

// Makes a client with no relations, for a route that deletes one. It is made only for that route, so
// no other record sees its time.
async function emptyClient(): Promise<number> {
  const created = await send('/clients', {
    method: 'POST',
    token,
    body: { name: 'Empty client', username: 'empty@example.test' },
  });
  return (created.body as { id: number }).id;
}

// Records the answer of one request for an anonymous caller and for the two holders.
async function rightsOf(route: Route) {
  const holders =
    route.role === null
      ? { allButNeeded: AREA_ROLES, onlyNeeded: [] as string[] }
      : {
          allButNeeded: AREA_ROLES.filter((role) => role !== route.role),
          onlyNeeded: [route.role],
        };
  const [withAll, withOnly] = await principalsWith([
    ['holder-all-but', holders.allButNeeded],
    ['holder-only', holders.onlyNeeded],
  ]);
  const { method, body } = route.request;
  const path = route.request.path.includes('{client}')
    ? route.request.path.replace('{client}', String(await emptyClient()))
    : route.request.path;
  const timed = method === 'POST' || method === 'PUT' ? TIMES : {};
  return {
    anonymous: answerOf(await send(path, { method, body }), timed),
    allButNeeded: answerOf(await send(path, { method, body, token: withAll }), timed),
    onlyNeeded: answerOf(await send(path, { method, body, token: withOnly }), timed),
  };
}

it.each(ROUTES)('$id: refuses by role and answers the holder of the role', async (route) => {
  await row(route.id, async () => rightsOf(route));
});

it('clients-access-rights: a holder of every role reads and changes any record', async () => {
  await row('clients-access-rights', async () => {
    const all = await principalWith('holder-every', AREA_ROLES);
    const read = await send('/clients/2', { token: all });
    const changed = await send('/clients/3', {
      method: 'PUT',
      token: all,
      body: { name: 'Changed by a holder', username: 'holder-changed@example.test' },
    });
    return { read: answerOf(read), changed: answerOf(changed, TIMES) };
  });
});
