import { beforeEach, it } from 'vitest';
import { row } from '../harness/row.mjs';
import { restoreSnapshot } from '../snapshot.mjs';
import { listed, listedCases } from './listing.mjs';
import { signIn } from './principals.mjs';
import { seedLabels } from './seed.mjs';

// The paging of the three lists: the default size, a chosen itemsPerPage, a very large one, zero, a
// later page and a page past the end. Each read records the total, the view links and the member ids.
// The lists keep the old default order, so no member list is unordered. Each test starts from the
// snapshot.
let token = '';

beforeEach(async () => {
  await restoreSnapshot();
  token = await signIn('demo');
  await seedLabels(['VIP', 'Lead']);
});

function pages(): [string, string][] {
  return [
    ['default size', ''],
    ['chosen size', 'itemsPerPage=2'],
    ['very large size', 'itemsPerPage=1000000'],
    ['zero size', 'itemsPerPage=0'],
    ['later page', 'itemsPerPage=2&page=2'],
    ['page past end', 'itemsPerPage=2&page=999'],
  ];
}

it('clients-paging-clients-default-size: pages the clients with the default size', async () => {
  await row('clients-paging-clients-default-size', () =>
    listedCases(token, '/clients', [], [pages()[0]]),
  );
});

it('clients-paging-clients-items-per-page: pages the clients with a chosen size', async () => {
  await row('clients-paging-clients-items-per-page', () =>
    listedCases(token, '/clients', [], [pages()[1]]),
  );
});

it('clients-paging-clients-very-large-items-per-page: pages the clients with a very large size', async () => {
  await row('clients-paging-clients-very-large-items-per-page', () =>
    listedCases(token, '/clients', [], [pages()[2]]),
  );
});

it('clients-paging-clients-zero-items-per-page: pages the clients with a size of zero', async () => {
  await row('clients-paging-clients-zero-items-per-page', () =>
    listedCases(token, '/clients', [], [pages()[3]]),
  );
});

it('clients-paging-clients-later-page: reads the second page of the clients', async () => {
  await row('clients-paging-clients-later-page', () =>
    listedCases(token, '/clients', [], [pages()[4]]),
  );
});

it('clients-paging-clients-page-past-end: reads a page past the end of the clients', async () => {
  await row('clients-paging-clients-page-past-end', () =>
    listedCases(token, '/clients', [], [pages()[5]]),
  );
});

it('clients-paging-contacts-default-size: pages the contacts with the default size', async () => {
  await row('clients-paging-contacts-default-size', () =>
    listedCases(token, '/contacts', [], [pages()[0]]),
  );
});

it('clients-paging-contacts-items-per-page: pages the contacts with a chosen size', async () => {
  await row('clients-paging-contacts-items-per-page', () =>
    listedCases(token, '/contacts', [], [pages()[1]]),
  );
});

it('clients-paging-contacts-very-large-items-per-page: pages the contacts with a very large size', async () => {
  await row('clients-paging-contacts-very-large-items-per-page', () =>
    listedCases(token, '/contacts', [], [pages()[2]]),
  );
});

it('clients-paging-contacts-zero-items-per-page: pages the contacts with a size of zero', async () => {
  await row('clients-paging-contacts-zero-items-per-page', () =>
    listedCases(token, '/contacts', [], [pages()[3]]),
  );
});

it('clients-paging-contacts-later-page: reads the second page of the contacts', async () => {
  await row('clients-paging-contacts-later-page', () =>
    listedCases(token, '/contacts', [], [pages()[4]]),
  );
});

it('clients-paging-contacts-page-past-end: reads a page past the end of the contacts', async () => {
  await row('clients-paging-contacts-page-past-end', () =>
    listedCases(token, '/contacts', [], [pages()[5]]),
  );
});

it('clients-paging-addresses-default-size: pages the addresses with the default size', async () => {
  await row('clients-paging-addresses-default-size', () =>
    listedCases(token, '/addresses', [], [pages()[0]]),
  );
});

it('clients-paging-addresses-items-per-page: pages the addresses with a chosen size', async () => {
  await row('clients-paging-addresses-items-per-page', () =>
    listedCases(token, '/addresses', [], [pages()[1]]),
  );
});

it('clients-paging-addresses-very-large-items-per-page: pages the addresses with a very large size', async () => {
  await row('clients-paging-addresses-very-large-items-per-page', () =>
    listedCases(token, '/addresses', [], [pages()[2]]),
  );
});

it('clients-paging-addresses-zero-items-per-page: pages the addresses with a size of zero', async () => {
  await row('clients-paging-addresses-zero-items-per-page', () =>
    listedCases(token, '/addresses', [], [pages()[3]]),
  );
});

it('clients-paging-addresses-later-page: reads the second page of the addresses', async () => {
  await row('clients-paging-addresses-later-page', () =>
    listedCases(token, '/addresses', [], [pages()[4]]),
  );
});

it('clients-paging-addresses-page-past-end: reads a page past the end of the addresses', async () => {
  await row('clients-paging-addresses-page-past-end', () =>
    listedCases(token, '/addresses', [], [pages()[5]]),
  );
});

it('clients-lists-paging-filters: pages each of the three lists while a filter narrows it', async () => {
  await row('clients-lists-paging-filters', async () => ({
    clients: await listed(token, '/clients', 'name=e&itemsPerPage=2&page=2'),
    contacts: await listed(token, '/contacts', 'value=gmail&itemsPerPage=2&page=1'),
    addresses: await listed(token, '/addresses', 'country.name=Kazakh&itemsPerPage=1&page=2'),
  }));
});
