import { beforeAll, beforeEach, describe, it } from 'vitest';
import { execute } from '../harness/database.mjs';
import { row } from '../harness/row.mjs';
import { signIn } from '../harness/sign-in.mjs';
import { restoreSnapshot } from '../snapshot.mjs';
import { actingTokenOf, answerOf, MISSING_ID, RESOURCES, type Resource } from './scenario.js';

// The list of one dictionary, in five rows, each a few requests, so each row's requests fit the
// harness's test limit under load. The paging row holds the default page, the next page and one past
// the end, the page size a client may set, one unknown filter and a combination. The order row holds
// each order the old configuration declares, a bad direction and an undeclared property. The
// paging-filters row holds the id, name and date searches the old configuration declares, each with a
// match, no match and a bad value. The filters row holds the id list filter and the created-date
// filters the old configuration declares beside them, and the filters-updated row holds the
// updated-date filters. Each listing records its status, its total, its view links and the id and name
// of each member in the order given. The dictionary gets 31 more rows before each test, dated one
// minute apart from a fixed time, so the page after the first is not empty and no two rows sort alike
// by a time.
const BULK = 31;
let demo = '';
beforeAll(async () => {
  demo = await signIn();
});

async function addBulkRows(resource: Resource) {
  const withCode = 'code' in resource.body;
  const columns = [
    'id',
    'name',
    ...(withCode ? ['code'] : []),
    'created_at',
    'updated_at',
    'created_by',
    'updated_by',
    'is_active',
  ];
  const values = [
    `nextval('${resource.table}_id_seq')`,
    `'Bulk ' || lpad(g::text, 2, '0')`,
    ...(withCode ? [`'bulk-' || g::text`] : []),
    `timestamp '2026-01-15 12:00:00' + g * interval '1 minute'`,
    `timestamp '2026-01-15 12:00:00' + g * interval '1 minute'`,
    `'1'`,
    `'1'`,
    'true',
  ];
  await execute(
    `insert into ${resource.table} (${columns.join(', ')}) select ${values.join(', ')} from generate_series(1, ${String(BULK)}) g`,
  );
}

interface Member {
  id: number;
  name?: string;
}

// The status, total, view and members of a listing, in the order it gives. A refusal keeps its body.
async function listingOf(path: string, query: string, token: string) {
  const answer = await answerOf(`${path}${query}`, { token });
  const body = answer.body as {
    'hydra:member'?: Member[];
    'hydra:totalItems'?: unknown;
    'hydra:view'?: unknown;
  } | null;
  return {
    status: answer.status,
    total: body?.['hydra:totalItems'] ?? null,
    view: body?.['hydra:view'] ?? null,
    members: (body?.['hydra:member'] ?? []).map((member) => [member.id, member.name]),
    refusal: answer.status >= 400 ? answer.body : null,
  };
}

async function listingsOf(resource: Resource, queries: Record<string, string>, token: string) {
  const entries = await Promise.all(
    Object.entries(queries).map(
      async ([name, query]) => [name, await listingOf(resource.path, query, token)] as const,
    ),
  );
  return Object.fromEntries(entries);
}

function pagingQueriesOf(): Record<string, string> {
  return {
    'default page': '',
    'page 2': '?page=2',
    'page past the end': '?page=99',
    'items per page 2': '?items_per_page=2',
    'items per page 0': '?items_per_page=0',
    'items per page 1000': '?items_per_page=1000',
    'items per page text': '?items_per_page=abc',
    'unknown filter': '?foo=bar',
    'name, order and page together': '?name=bulk&order[name]=asc&page=2&items_per_page=5',
  };
}

// Each order the old configuration declares, in both directions, then a bad direction and an
// undeclared property. A language also has a code, which its order takes in both directions.
function orderQueriesOf(resource: Resource): Record<string, string> {
  const queries: Record<string, string> = {
    'order id asc': '?order[id]=asc',
    'order id desc': '?order[id]=desc',
    'order name asc': '?order[name]=asc',
    'order name desc': '?order[name]=desc',
    'order created asc': '?order[createdAt]=asc',
    'order created desc': '?order[createdAt]=desc',
    'order updated asc': '?order[updatedAt]=asc',
    'order updated desc': '?order[updatedAt]=desc',
    'order direction text': '?order[name]=sideways',
    'order undeclared property': '?order[foo]=asc',
  };
  if ('code' in resource.body) {
    queries['order code asc'] = '?order[code]=asc';
    queries['order code desc'] = '?order[code]=desc';
  }
  return queries;
}

// The searches the old configuration declares on the id, the name, the code and the dates, each with
// a match, no match and a bad value. A language also has a code to search.
function searchQueriesOf(resource: Resource): Record<string, string> {
  const queries: Record<string, string> = {
    'id match': '?id=2',
    'id no match': `?id=${String(MISSING_ID)}`,
    'id text': '?id=abc',
    'name match': '?name=bulk',
    'name no match': '?name=zzz',
    'created after match': '?createdAt[after]=2000-01-01',
    'created after no match': '?createdAt[after]=2100-01-01',
    'created after text': '?createdAt[after]=not-a-date',
    'updated before match': '?updatedAt[before]=2100-01-01',
    'updated before no match': '?updatedAt[before]=2000-01-01',
  };
  if ('code' in resource.body) {
    queries['code match'] = '?code=bulk';
  }
  return queries;
}

// The date filters the old configuration declares beside the ones of the search row: each with a
// value that matches, one that matches nothing, and a value that is not a date.
const EARLY = '2000-01-01';
const LATE = '2100-01-01';
type DateFilter = [filter: string, matches: string, misses: string];
const CREATED_FILTERS: DateFilter[] = [
  ['createdAt[before]', LATE, EARLY],
  ['createdAt[strictly_before]', LATE, EARLY],
  ['createdAt[strictly_after]', EARLY, LATE],
];
const UPDATED_FILTERS: DateFilter[] = [
  ['updatedAt[after]', EARLY, LATE],
  ['updatedAt[strictly_before]', LATE, EARLY],
  ['updatedAt[strictly_after]', EARLY, LATE],
];

function dateFilterQueriesOf(filters: DateFilter[]): Record<string, string> {
  const queries: Record<string, string> = {};
  for (const [filter, matches, misses] of filters) {
    queries[`${filter} match`] = `?${filter}=${matches}`;
    queries[`${filter} no match`] = `?${filter}=${misses}`;
    queries[`${filter} text`] = `?${filter}=not-a-date`;
  }
  return queries;
}

// The id list filter, with a match, no match and a bad value, then the created-date filters.
function filtersQueriesOf(): Record<string, string> {
  return {
    'id array match': '?id[]=2',
    'id array no match': `?id[]=${String(MISSING_ID)}`,
    'id array text': '?id[]=abc',
    ...dateFilterQueriesOf(CREATED_FILTERS),
  };
}

// The rows of one dictionary: each kind's queries, and the row's id beside them.
const KINDS: [kind: string, queriesOf: (resource: Resource) => Record<string, string>][] = [
  ['paging', pagingQueriesOf],
  ['order', orderQueriesOf],
  ['paging-filters', searchQueriesOf],
  ['filters', filtersQueriesOf],
  ['filters-updated', () => dateFilterQueriesOf(UPDATED_FILTERS)],
];

// One row of each kind per dictionary. The bulk rows are inserted after the restore, outside the test.
describe.each(RESOURCES)('$slug', (resource) => {
  let token = '';
  beforeEach(async () => {
    await restoreSnapshot();
    await addBulkRows(resource);
    token = await actingTokenOf(resource, demo);
  });
  for (const [kind, queriesOf] of KINDS) {
    const id = `dictionaries-lists-${kind}-${resource.slug}`;
    it(id, () => row(id, () => listingsOf(resource, queriesOf(resource), token)));
  }
});
