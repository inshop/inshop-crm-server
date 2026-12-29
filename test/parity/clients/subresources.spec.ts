import { beforeEach, it } from 'vitest';
import { row } from '../harness/row.mjs';
import { send } from '../http.mjs';
import { restoreSnapshot } from '../snapshot.mjs';
import { answerOf } from './answer.mjs';
import { listedCases } from './listing.mjs';
import { signIn } from './principals.mjs';

// The five subresources of a client: a client with items (client 1), a client with none, an unknown
// client, a document of another client, paging, and every filter and order variable of each template,
// one request per variable. Each test starts from the snapshot, with an empty client and a document
// with no file.
const UNKNOWN_CLIENT = 999999;
const UNKNOWN_DOCUMENT = 999999;
const DATE_BOUNDS = (field: string, time: string) => [
  `${field}[before]=${time}`,
  `${field}[strictly_before]=${time}`,
  `${field}[after]=${time}`,
  `${field}[strictly_after]=${time}`,
];
const SEEDED_TIME = '2026-01-15T12:00:01';

let token = '';
let emptyClient = 0;
let documentWithoutFiles = 0;

beforeEach(async () => {
  await restoreSnapshot();
  token = await signIn('demo');
  const client = await send('/clients', {
    method: 'POST',
    token,
    body: { name: 'Empty client', username: 'empty@example.test' },
  });
  emptyClient = (client.body as { id: number }).id;
  const document = await send('/documents', {
    method: 'POST',
    token,
    body: { name: 'No file', client: '/clients/3' },
  });
  documentWithoutFiles = (document.body as { id: number }).id;
});

// One read of a list per query, keyed by the query, so each filter and order is recorded beside the
// others. Each query is one variable of the template, sent with a value.
function eachQuery(path: string, queries: string[]) {
  return listedCases(
    token,
    path,
    [],
    queries.map((query) => [query, query]),
  );
}

it('clients-route-api-clients-addresses-get-subresource: lists the addresses of a client with items', async () => {
  await row('clients-route-api-clients-addresses-get-subresource', async () =>
    answerOf(await send('/clients/1/addresses', { token })),
  );
});

it('clients-subresource-addresses-none: lists no address of a client with none', async () => {
  await row('clients-subresource-addresses-none', async () =>
    answerOf(await send(`/clients/${String(emptyClient)}/addresses`, { token })),
  );
});

it('clients-subresource-addresses-unknown-client: answers the addresses of an unknown client', async () => {
  await row('clients-subresource-addresses-unknown-client', async () =>
    answerOf(await send(`/clients/${String(UNKNOWN_CLIENT)}/addresses`, { token })),
  );
});

it('clients-subresource-addresses-paging: pages the addresses of a client', async () => {
  await row('clients-subresource-addresses-paging', async () =>
    answerOf(await send('/clients/1/addresses?itemsPerPage=2&page=2', { token })),
  );
});

it('clients-subresource-addresses-filters-and-orders: applies each filter and order of the template', async () => {
  await row('clients-subresource-addresses-filters-and-orders', () =>
    eachQuery('/clients/1/addresses', [
      ...DATE_BOUNDS('createdAt', SEEDED_TIME),
      ...DATE_BOUNDS('updatedAt', SEEDED_TIME),
      'id=49',
      'id[]=49&id[]=50',
      'postCode=59',
      'country.name=Liechtenstein',
      'region=Lake',
      'district=Haleyberg',
      'street=Trail',
      'building=152',
      'apartment=71',
      'comment=Grace',
      'order[id]=desc',
      'order[postCode]=asc',
      'order[country.name]=asc',
      'order[region]=asc',
      'order[district]=asc',
      'order[street]=asc',
      'order[building]=asc',
      'order[apartment]=asc',
      'order[comment]=asc',
      'order[createdAt]=asc',
      'order[updatedAt]=asc',
    ]),
  );
});

it('clients-route-api-clients-contacts-get-subresource: lists the contacts of a client with items', async () => {
  await row('clients-route-api-clients-contacts-get-subresource', async () =>
    answerOf(await send('/clients/1/contacts', { token })),
  );
});

it('clients-subresource-contacts-none: lists no contact of a client with none', async () => {
  await row('clients-subresource-contacts-none', async () =>
    answerOf(await send(`/clients/${String(emptyClient)}/contacts`, { token })),
  );
});

it('clients-subresource-contacts-unknown-client: answers the contacts of an unknown client', async () => {
  await row('clients-subresource-contacts-unknown-client', async () =>
    answerOf(await send(`/clients/${String(UNKNOWN_CLIENT)}/contacts`, { token })),
  );
});

it('clients-subresource-contacts-paging: pages the contacts of a client', async () => {
  await row('clients-subresource-contacts-paging', async () =>
    answerOf(await send('/clients/1/contacts?itemsPerPage=1&page=2', { token })),
  );
});

it('clients-subresource-contacts-filters-and-orders: applies each filter and order of the template', async () => {
  await row('clients-subresource-contacts-filters-and-orders', () =>
    eachQuery('/clients/1/contacts', [
      ...DATE_BOUNDS('createdAt', SEEDED_TIME),
      ...DATE_BOUNDS('updatedAt', SEEDED_TIME),
      'id=2',
      'id[]=1&id[]=2',
      'value=gerda',
      'contactType.name=mob',
      'order[id]=desc',
      'order[value]=asc',
      'order[contactType.name]=desc',
      'order[createdAt]=asc',
      'order[updatedAt]=asc',
    ]),
  );
});

it('clients-route-api-clients-projects-get-subresource: lists the projects of a client with items', async () => {
  await row('clients-route-api-clients-projects-get-subresource', async () =>
    answerOf(await send('/clients/1/projects', { token })),
  );
});

it('clients-subresource-projects-none: lists no project of a client with none', async () => {
  await row('clients-subresource-projects-none', async () =>
    answerOf(await send(`/clients/${String(emptyClient)}/projects`, { token })),
  );
});

it('clients-subresource-projects-unknown-client: answers the projects of an unknown client', async () => {
  await row('clients-subresource-projects-unknown-client', async () =>
    answerOf(await send(`/clients/${String(UNKNOWN_CLIENT)}/projects`, { token })),
  );
});

it('clients-subresource-projects-paging: pages the projects of a client', async () => {
  await row('clients-subresource-projects-paging', async () =>
    answerOf(await send('/clients/1/projects?itemsPerPage=2&page=2', { token })),
  );
});

it('clients-subresource-projects-filters-and-orders: applies each filter and order of the template', async () => {
  await row('clients-subresource-projects-filters-and-orders', () =>
    eachQuery('/clients/1/projects', [
      ...DATE_BOUNDS('createdAt', SEEDED_TIME),
      ...DATE_BOUNDS('updatedAt', SEEDED_TIME),
      'id=1',
      'id[]=1&id[]=2',
      'name=a',
      'status.id=1',
      'status.id[]=1&status.id[]=2',
      'type.id=1',
      'type.id[]=1&type.id[]=2',
      'client.name=Vivienne',
      'order[id]=desc',
      'order[name]=asc',
      'order[status.id]=asc',
      'order[type.id]=asc',
      'order[client.name]=asc',
      'order[createdAt]=asc',
      'order[updatedAt]=asc',
    ]),
  );
});

it('clients-route-api-clients-documents-get-subresource: lists the documents of a client with items', async () => {
  await row('clients-route-api-clients-documents-get-subresource', async () =>
    answerOf(await send('/clients/1/documents', { token })),
  );
});

it('clients-subresource-documents-none: lists no document of a client with none', async () => {
  await row('clients-subresource-documents-none', async () =>
    answerOf(await send(`/clients/${String(emptyClient)}/documents`, { token })),
  );
});

it('clients-subresource-documents-unknown-client: answers the documents of an unknown client', async () => {
  await row('clients-subresource-documents-unknown-client', async () =>
    answerOf(await send(`/clients/${String(UNKNOWN_CLIENT)}/documents`, { token })),
  );
});

it('clients-subresource-documents-paging: pages the documents of a client', async () => {
  await row('clients-subresource-documents-paging', async () =>
    answerOf(await send('/clients/1/documents?itemsPerPage=4&page=2', { token })),
  );
});

it('clients-subresource-documents-filters-and-orders: applies each filter and order of the template', async () => {
  await row('clients-subresource-documents-filters-and-orders', () =>
    eachQuery('/clients/1/documents', [
      ...DATE_BOUNDS('createdAt', SEEDED_TIME),
      ...DATE_BOUNDS('updatedAt', SEEDED_TIME),
      'id=1',
      'id[]=1&id[]=2',
      'name=a',
      'client=1',
      'client[]=1&client[]=2',
      'order[id]=desc',
      'order[name]=asc',
      'order[createdAt]=asc',
      'order[updatedAt]=asc',
    ]),
  );
});

it('clients-route-api-clients-documents-files-get-subresource: lists the files of a document of a client', async () => {
  await row('clients-route-api-clients-documents-files-get-subresource', async () =>
    answerOf(await send('/clients/1/documents/1/files', { token })),
  );
});

it('clients-subresource-documents-files-none: lists no file of a document with none', async () => {
  await row('clients-subresource-documents-files-none', async () =>
    answerOf(await send(`/clients/3/documents/${String(documentWithoutFiles)}/files`, { token })),
  );
});

it('clients-subresource-documents-files-unknown-client: answers the files of an unknown client', async () => {
  await row('clients-subresource-documents-files-unknown-client', async () =>
    answerOf(await send(`/clients/${String(UNKNOWN_CLIENT)}/documents/1/files`, { token })),
  );
});

it('clients-subresource-documents-files-other-client-document: answers the files of a document of another client', async () => {
  await row('clients-subresource-documents-files-other-client-document', async () =>
    answerOf(await send('/clients/1/documents/10/files', { token })),
  );
});

it('clients-subresource-documents-files-unknown-document: answers the files of an unknown document', async () => {
  await row('clients-subresource-documents-files-unknown-document', async () =>
    answerOf(await send(`/clients/1/documents/${String(UNKNOWN_DOCUMENT)}/files`, { token })),
  );
});

it('clients-subresource-documents-files-paging: pages the files of a document', async () => {
  await row('clients-subresource-documents-files-paging', async () =>
    answerOf(await send('/clients/1/documents/1/files?itemsPerPage=1', { token })),
  );
});
