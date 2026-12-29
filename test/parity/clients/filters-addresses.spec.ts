import { beforeEach, it } from 'vitest';
import { row } from '../harness/row.mjs';
import { restoreSnapshot } from '../snapshot.mjs';
import { bounds, listedCases } from './listing.mjs';
import { signIn } from './principals.mjs';

// The filters of the addresses list, each on a matching value, a partial and case-changed value, no
// match, an invalid value, and each date bound on and beside a stored date. Each test starts from the
// snapshot.
const ADDRESS_CREATED = '2026-01-15T12:00:01';
let token = '';

beforeEach(async () => {
  await restoreSnapshot();
  token = await signIn('demo');
});

it('clients-filter-addresses-id-exact: filters the addresses by id', async () => {
  await row('clients-filter-addresses-id-exact', () =>
    listedCases(
      token,
      '/addresses',
      ['postCode'],
      [
        ['matching', 'id=2'],
        ['no match', 'id=999999'],
        ['invalid', 'id=abc'],
      ],
    ),
  );
});

it('clients-filter-addresses-post-code-ipartial: filters the addresses by a part of the post code', async () => {
  await row('clients-filter-addresses-post-code-ipartial', () =>
    listedCases(
      token,
      '/addresses',
      ['postCode'],
      [
        ['part', 'postCode=3947'],
        ['no match', 'postCode=zz-none'],
      ],
    ),
  );
});

it('clients-filter-addresses-country-name-ipartial: filters the addresses by a part of the country name, in any case', async () => {
  await row('clients-filter-addresses-country-name-ipartial', () =>
    listedCases(
      token,
      '/addresses',
      ['country.name'],
      [
        ['part', 'country.name=Kazakh'],
        ['other case', 'country.name=kazakh'],
        ['no match', 'country.name=zz-none'],
      ],
    ),
  );
});

it('clients-filter-addresses-city-name-ipartial: sends a city filter the old API does not declare', async () => {
  await row('clients-filter-addresses-city-name-ipartial', () =>
    listedCases(
      token,
      '/addresses',
      ['city'],
      [
        ['part', 'city.name=Ricky'],
        ['no match', 'city.name=zz-none'],
      ],
    ),
  );
});

it('clients-filter-addresses-region-ipartial: filters the addresses by a part of the region', async () => {
  await row('clients-filter-addresses-region-ipartial', () =>
    listedCases(
      token,
      '/addresses',
      [],
      [
        ['part', 'region=Croninview'],
        ['other case', 'region=croninview'],
        ['no match', 'region=zz-none'],
      ],
    ),
  );
});

it('clients-filter-addresses-district-ipartial: filters the addresses by a part of the district', async () => {
  await row('clients-filter-addresses-district-ipartial', () =>
    listedCases(
      token,
      '/addresses',
      [],
      [
        ['part', 'district=Junction'],
        ['other case', 'district=junction'],
        ['no match', 'district=zz-none'],
      ],
    ),
  );
});

it('clients-filter-addresses-street-ipartial: filters the addresses by a part of the street', async () => {
  await row('clients-filter-addresses-street-ipartial', () =>
    listedCases(
      token,
      '/addresses',
      ['street'],
      [
        ['part', 'street=Bernhard'],
        ['other case', 'street=bernhard'],
        ['no match', 'street=zz-none'],
      ],
    ),
  );
});

it('clients-filter-addresses-building-ipartial: filters the addresses by a part of the building', async () => {
  await row('clients-filter-addresses-building-ipartial', () =>
    listedCases(
      token,
      '/addresses',
      ['building'],
      [
        ['part', 'building=14'],
        ['no match', 'building=zz-none'],
      ],
    ),
  );
});

it('clients-filter-addresses-apartment-ipartial: filters the addresses by a part of the apartment', async () => {
  await row('clients-filter-addresses-apartment-ipartial', () =>
    listedCases(
      token,
      '/addresses',
      ['apartment'],
      [
        ['part', 'apartment=10'],
        ['no match', 'apartment=zz-none'],
      ],
    ),
  );
});

it('clients-filter-addresses-comment-ipartial: filters the addresses by a part of the comment, in any case', async () => {
  await row('clients-filter-addresses-comment-ipartial', () =>
    listedCases(
      token,
      '/addresses',
      ['comment'],
      [
        ['part', 'comment=Kaci'],
        ['other case', 'comment=kaci'],
        ['no match', 'comment=zz-none'],
      ],
    ),
  );
});

it('clients-filter-addresses-created-at-date: filters the addresses by the creation date on and beside a stored date', async () => {
  await row('clients-filter-addresses-created-at-date', () =>
    listedCases(
      token,
      '/addresses',
      ['createdAt'],
      [...bounds('createdAt', ADDRESS_CREATED), ['invalid', 'createdAt[before]=not-a-date']],
    ),
  );
});

it('clients-filter-addresses-updated-at-date: filters the addresses by the update date on and beside a stored date', async () => {
  await row('clients-filter-addresses-updated-at-date', () =>
    listedCases(
      token,
      '/addresses',
      ['updatedAt'],
      [...bounds('updatedAt', ADDRESS_CREATED), ['invalid', 'updatedAt[before]=not-a-date']],
    ),
  );
});
