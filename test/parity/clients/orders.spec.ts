import { beforeEach, it } from 'vitest';
import { row } from '../harness/row.mjs';
import { restoreSnapshot } from '../snapshot.mjs';
import { listedCases } from './listing.mjs';
import { signIn } from './principals.mjs';
import { seedLabels } from './seed.mjs';

// Every order property of the three lists, ascending and descending. Where stored values tie (the
// contacts and addresses of the snapshot share one creation and update time), the members of each
// order are an unordered list, since the old API orders them by no further key. Each test starts from
// the snapshot.
let token = '';

beforeEach(async () => {
  await restoreSnapshot();
  token = await signIn('demo');
  await seedLabels(['VIP', 'Lead']);
});

function both(property: string): [string, string][] {
  return [
    ['ascending', `order[${property}]=asc`],
    ['descending', `order[${property}]=desc`],
  ];
}

const TIED = { unordered: ['ascending.members', 'descending.members'] };

it('clients-order-clients-id: orders the clients by id', async () => {
  await row('clients-order-clients-id', () => listedCases(token, '/clients', ['name'], both('id')));
});

it('clients-order-clients-name: orders the clients by name', async () => {
  await row('clients-order-clients-name', () =>
    listedCases(token, '/clients', ['name'], both('name')),
  );
});

it('clients-order-clients-description: orders the clients by description', async () => {
  await row('clients-order-clients-description', () =>
    listedCases(token, '/clients', ['description'], both('description')),
  );
});

it('clients-order-clients-created-at: orders the clients by creation time', async () => {
  await row('clients-order-clients-created-at', () =>
    listedCases(token, '/clients', ['createdAt'], both('createdAt')),
  );
});

it('clients-order-clients-updated-at: orders the clients by update time', async () => {
  await row(
    'clients-order-clients-updated-at',
    () => listedCases(token, '/clients', ['updatedAt'], both('updatedAt')),
    TIED,
  );
});

it('clients-order-contacts-id: orders the contacts by id', async () => {
  await row('clients-order-contacts-id', () =>
    listedCases(token, '/contacts', ['value'], both('id')),
  );
});

it('clients-order-contacts-value: orders the contacts by value', async () => {
  await row('clients-order-contacts-value', () =>
    listedCases(token, '/contacts', ['value'], both('value')),
  );
});

it('clients-order-contacts-contact-type-name: orders the contacts by the name of their type', async () => {
  await row(
    'clients-order-contacts-contact-type-name',
    () => listedCases(token, '/contacts', ['contactType.name'], both('contactType.name')),
    TIED,
  );
});

it('clients-order-contacts-created-at: orders the contacts by creation time', async () => {
  await row(
    'clients-order-contacts-created-at',
    () => listedCases(token, '/contacts', ['createdAt'], both('createdAt')),
    TIED,
  );
});

it('clients-order-contacts-updated-at: orders the contacts by update time', async () => {
  await row(
    'clients-order-contacts-updated-at',
    () => listedCases(token, '/contacts', ['updatedAt'], both('updatedAt')),
    TIED,
  );
});

it('clients-order-addresses-id: orders the addresses by id', async () => {
  await row('clients-order-addresses-id', () =>
    listedCases(token, '/addresses', ['postCode'], both('id')),
  );
});

it('clients-order-addresses-post-code: orders the addresses by post code', async () => {
  await row('clients-order-addresses-post-code', () =>
    listedCases(token, '/addresses', ['postCode'], both('postCode')),
  );
});

it('clients-order-addresses-country-name: orders the addresses by the name of their country', async () => {
  await row(
    'clients-order-addresses-country-name',
    () => listedCases(token, '/addresses', ['country.name'], both('country.name')),
    TIED,
  );
});

it('clients-order-addresses-city-name: sends an order by city the old API does not declare', async () => {
  await row('clients-order-addresses-city-name', () =>
    listedCases(token, '/addresses', ['city'], both('city.name')),
  );
});

it('clients-order-addresses-region: orders the addresses by region', async () => {
  await row('clients-order-addresses-region', () =>
    listedCases(token, '/addresses', ['region'], both('region')),
  );
});

it('clients-order-addresses-district: orders the addresses by district', async () => {
  await row('clients-order-addresses-district', () =>
    listedCases(token, '/addresses', ['district'], both('district')),
  );
});

it('clients-order-addresses-street: orders the addresses by street', async () => {
  await row('clients-order-addresses-street', () =>
    listedCases(token, '/addresses', ['street'], both('street')),
  );
});

it('clients-order-addresses-building: orders the addresses by building', async () => {
  await row('clients-order-addresses-building', () =>
    listedCases(token, '/addresses', ['building'], both('building')),
  );
});

it('clients-order-addresses-apartment: orders the addresses by apartment', async () => {
  await row('clients-order-addresses-apartment', () =>
    listedCases(token, '/addresses', ['apartment'], both('apartment')),
  );
});

it('clients-order-addresses-comment: orders the addresses by comment', async () => {
  await row('clients-order-addresses-comment', () =>
    listedCases(token, '/addresses', ['comment'], both('comment')),
  );
});

it('clients-order-addresses-created-at: orders the addresses by creation time', async () => {
  await row(
    'clients-order-addresses-created-at',
    () => listedCases(token, '/addresses', ['createdAt'], both('createdAt')),
    TIED,
  );
});

it('clients-order-addresses-updated-at: orders the addresses by update time', async () => {
  await row(
    'clients-order-addresses-updated-at',
    () => listedCases(token, '/addresses', ['updatedAt'], both('updatedAt')),
    TIED,
  );
});
