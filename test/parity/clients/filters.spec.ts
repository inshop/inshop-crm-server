import { beforeEach, it } from 'vitest';
import { row } from '../harness/row.mjs';
import { restoreSnapshot } from '../snapshot.mjs';
import { bounds, listedCases } from './listing.mjs';
import { signIn } from './principals.mjs';
import { linkLabels, seedLabels } from './seed.mjs';

// The filters of the clients and contacts lists, each on a matching value, a partial and case-changed
// value, no match, an invalid value, and each date bound on and beside a stored date. Each test starts
// from the snapshot, with two labels: VIP on clients 1 and 2, Lead on client 2. The addresses list is
// in filters-addresses.spec.ts.
let token = '';
let labelIds: number[] = [];

beforeEach(async () => {
  await restoreSnapshot();
  token = await signIn('demo');
  const iris = await seedLabels(['VIP', 'Lead']);
  labelIds = iris.map((iri) => Number(iri.split('/').pop()));
  await linkLabels([
    [1, labelIds[0]],
    [2, labelIds[0]],
    [2, labelIds[1]],
  ]);
});

const CLIENT_CREATED = '2026-01-06T01:59:46';
const CLIENT_UPDATED = '2026-01-15T12:00:01';
const CONTACT_CREATED = '2026-01-15T12:00:01';

it('clients-filter-clients-id-exact: filters the clients by id', async () => {
  await row('clients-filter-clients-id-exact', () =>
    listedCases(
      token,
      '/clients',
      ['name'],
      [
        ['matching', 'id=2'],
        ['no match', 'id=999999'],
        ['invalid', 'id=abc'],
      ],
    ),
  );
});

it('clients-filter-clients-name-ipartial: filters the clients by a part of the name, in any case', async () => {
  await row('clients-filter-clients-name-ipartial', () =>
    listedCases(
      token,
      '/clients',
      ['name'],
      [
        ['part', 'name=Viv'],
        ['other case', 'name=JERDE'],
        ['no match', 'name=zz-none'],
      ],
    ),
  );
});

it('clients-filter-clients-description-ipartial: filters the clients by a part of the description', async () => {
  await row('clients-filter-clients-description-ipartial', () =>
    listedCases(
      token,
      '/clients',
      [],
      [
        ['part', 'description=Voluptates'],
        ['other case', 'description=voluptates'],
        ['no match', 'description=zz-none'],
      ],
    ),
  );
});

it('clients-filter-clients-labels-id-exact: filters the clients by a label', async () => {
  await row('clients-filter-clients-labels-id-exact', () =>
    listedCases(
      token,
      '/clients',
      ['name'],
      [
        ['label on two clients', `labels.id=${labelIds[0]}`],
        ['label on one client', `labels.id=${labelIds[1]}`],
        ['no match', 'labels.id=999999'],
        ['invalid', 'labels.id=abc'],
      ],
    ),
  );
});

it('clients-filter-clients-contacts-value-ipartial: filters the clients by a part of a contact value', async () => {
  await row('clients-filter-clients-contacts-value-ipartial', () =>
    listedCases(
      token,
      '/clients',
      ['name'],
      [
        ['part', 'contacts.value=gerda23'],
        ['other case', 'contacts.value=GERDA23'],
        ['no match', 'contacts.value=zz-none'],
      ],
    ),
  );
});

it('clients-filter-clients-created-at-date: filters the clients by the creation date on and beside a stored date', async () => {
  await row('clients-filter-clients-created-at-date', () =>
    listedCases(
      token,
      '/clients',
      ['createdAt'],
      [...bounds('createdAt', CLIENT_CREATED), ['invalid', 'createdAt[before]=not-a-date']],
    ),
  );
});

it('clients-filter-clients-updated-at-date: filters the clients by the update date on and beside a stored date', async () => {
  await row('clients-filter-clients-updated-at-date', () =>
    listedCases(
      token,
      '/clients',
      ['updatedAt'],
      [...bounds('updatedAt', CLIENT_UPDATED), ['invalid', 'updatedAt[before]=not-a-date']],
    ),
  );
});

it('clients-filter-contacts-id-exact: filters the contacts by id', async () => {
  await row('clients-filter-contacts-id-exact', () =>
    listedCases(
      token,
      '/contacts',
      ['value'],
      [
        ['matching', 'id=3'],
        ['no match', 'id=999999'],
        ['invalid', 'id=abc'],
      ],
    ),
  );
});

it('clients-filter-contacts-value-ipartial: filters the contacts by a part of the value, in any case', async () => {
  await row('clients-filter-contacts-value-ipartial', () =>
    listedCases(
      token,
      '/contacts',
      ['value'],
      [
        ['part', 'value=617-9823'],
        ['other case', 'value=GERDA23'],
        ['no match', 'value=zz-none'],
      ],
    ),
  );
});

it('clients-filter-contacts-contact-type-name-ipartial: filters the contacts by a part of the type name', async () => {
  await row('clients-filter-contacts-contact-type-name-ipartial', () =>
    listedCases(
      token,
      '/contacts',
      ['contactType.name'],
      [
        ['part', 'contactType.name=Pho'],
        ['other case', 'contactType.name=mobile'],
        ['no match', 'contactType.name=zz-none'],
      ],
    ),
  );
});

it('clients-filter-contacts-created-at-date: filters the contacts by the creation date on and beside a stored date', async () => {
  await row('clients-filter-contacts-created-at-date', () =>
    listedCases(
      token,
      '/contacts',
      ['createdAt'],
      [...bounds('createdAt', CONTACT_CREATED), ['invalid', 'createdAt[before]=not-a-date']],
    ),
  );
});

it('clients-filter-contacts-updated-at-date: filters the contacts by the update date on and beside a stored date', async () => {
  await row('clients-filter-contacts-updated-at-date', () =>
    listedCases(
      token,
      '/contacts',
      ['updatedAt'],
      [...bounds('updatedAt', CONTACT_CREATED), ['invalid', 'updatedAt[before]=not-a-date']],
    ),
  );
});
