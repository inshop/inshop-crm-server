import { beforeEach, describe, it } from 'vitest';
import { runSql } from '../harness/database.mjs';
import type { Rule } from '../harness/normalise.mjs';
import { row } from '../harness/row.mjs';
import { send } from '../http.mjs';
import { restoreSnapshot } from '../snapshot.mjs';
import { answer, signIn } from './session.js';

// The four lists of the old API, with the search, date and order properties its entities declare
// (the hydra:search templates of each list). Each list is read with its default page, a page size,
// a second page, each filter on its own, and one request that combines a filter, an order and a page.
// The roles list declares no search, so its combined request filters by date.
interface Search {
  label: string;
  // The raw query string of the filter.
  query: string;
}

interface Resource {
  key: string;
  path: string;
  search: Search[];
  dates: string[];
  orders: string[];
}

const TERM = 'listed';
// Every seeded user is linked to the group with its number. The first five groups are named 'linked',
// so the groups.name filter matches five users.
const LINKED = 'linked';
// The date filters split the seeded rows at this bound.
const BOUND = '2010-05-01';

const RESOURCES: Resource[] = [
  {
    key: 'users',
    path: '/users',
    search: [
      { label: 'name', query: `name=${TERM}` },
      { label: 'email', query: 'email=listed-user' },
      { label: 'id', query: 'id=1' },
      { label: 'id-list', query: 'id[]=1&id[]=2' },
      { label: 'groups-name', query: `groups.name=${LINKED}` },
    ],
    dates: ['createdAt', 'updatedAt'],
    orders: ['name', 'createdAt', 'updatedAt', 'id', 'email', 'groups.name'],
  },
  {
    key: 'groups',
    path: '/groups',
    search: [
      { label: 'name', query: `name=${TERM}` },
      { label: 'id', query: 'id=1' },
      { label: 'id-list', query: 'id[]=1&id[]=2' },
    ],
    dates: ['createdAt', 'updatedAt'],
    orders: ['name', 'createdAt', 'updatedAt', 'id'],
  },
  {
    key: 'modules',
    path: '/modules',
    search: [
      { label: 'name', query: `name=${TERM}` },
      { label: 'id', query: 'id=1' },
      { label: 'id-list', query: 'id[]=1&id[]=2' },
    ],
    dates: ['createdAt', 'updatedAt'],
    orders: ['name', 'createdAt', 'updatedAt', 'id'],
  },
  {
    key: 'roles',
    path: '/roles',
    search: [],
    dates: ['createdAt', 'updatedAt'],
    orders: ['id', 'name', 'createdAt', 'updatedAt'],
  },
];

interface Request {
  name: string;
  url: string;
}

// A property's name in a request name: its dots become dashes.
function slug(property: string): string {
  return property.replaceAll('.', '-');
}

function requestsOf({ key, path, search, dates, orders }: Resource): Request[] {
  const make = (name: string, query: string[] = []): Request => ({
    name: `${key}-${name}`,
    url: query.length > 0 ? `${path}?${query.join('&')}` : path,
  });
  // The old API reads the client's page size as itemsPerPage; items_per_page is kept, to record
  // that the old API ignores it.
  const requests = [
    make('default'),
    make('items-per-page', ['itemsPerPage=10']),
    make('items-per-page-underscore', ['items_per_page=10']),
    make('page-2', ['page=2']),
  ];
  for (const { label, query } of search) {
    requests.push(make(`search-${label}`, [query]));
  }
  for (const prop of dates) {
    requests.push(make(`date-${slug(prop)}-after`, [`${prop}[after]=${BOUND}`]));
    requests.push(make(`date-${slug(prop)}-before`, [`${prop}[before]=${BOUND}`]));
  }
  for (const prop of orders) {
    for (const direction of ['asc', 'desc']) {
      requests.push(make(`order-${slug(prop)}-${direction}`, [`order[${prop}]=${direction}`]));
    }
  }
  const filter = search.length > 0 ? search[0].query : `${dates[0]}[after]=${BOUND}`;
  requests.push(
    make('filter-order-page', [filter, `order[${orders[0]}]=desc`, 'itemsPerPage=5', 'page=2']),
  );
  return requests;
}

// The old dates of the seeded rows: created_at climbs a week from one row to the next, and
// updated_at falls five days, so the two date orders differ. Ids come from the sequences, so the
// names built from them are the same on every run.
const SEEDED = 40;

function dates(table: string): string {
  return `timestamp '2010-01-01' + ${table}.g * interval '7 days',
      timestamp '2010-01-01' + (${String(SEEDED + 1)} - ${table}.g) * interval '5 days'`;
}

// Seeds SEEDED users, groups, modules and roles. User g is in group g, the first five groups hold
// the first five roles, and the first five roles belong to the first five modules. The first five
// groups are named 'linked', the others 'listed'. Each user copies the demo user's language and
// password hash.
function seedSql(): string {
  const series = (sequence: string) =>
    `SELECT g, nextval('${sequence}') AS id FROM generate_series(1, ${String(SEEDED)}) g`;
  return `
WITH
  demo AS (SELECT language_id, password FROM "user" WHERE username = 'demo'),
  uid AS (${series('user_id_seq')}),
  gid AS (${series('group_id_seq')}),
  mid AS (${series('module_id_seq')}),
  rid AS (${series('role_id_seq')}),
  new_users AS (
    INSERT INTO "user" (id, language_id, username, password, name, email, created_at, updated_at, is_active)
    SELECT uid.id, demo.language_id, 'listed-user-' || uid.id, demo.password, 'listed user ' || uid.id,
      'listed-user-' || uid.id || '@example.test', ${dates('uid')}, true
    FROM uid, demo RETURNING 1
  ),
  new_groups AS (
    INSERT INTO "group" (id, name, created_at, updated_at, is_active)
    SELECT gid.id, CASE WHEN gid.g <= 5 THEN '${LINKED}' ELSE '${TERM}' END || ' group ' || gid.id,
      ${dates('gid')}, true FROM gid RETURNING 1
  ),
  new_modules AS (
    INSERT INTO module (id, name, created_at, updated_at, is_active)
    SELECT mid.id, 'listed module ' || mid.id, ${dates('mid')}, true FROM mid RETURNING 1
  ),
  new_roles AS (
    INSERT INTO role (id, module_id, name, role, created_at, updated_at, is_active)
    SELECT rid.id, CASE WHEN rid.g <= 5 THEN mid.id END, 'listed role ' || rid.id,
      'ROLE_LISTED_' || rid.id, ${dates('rid')}, true
    FROM rid LEFT JOIN mid ON mid.g = rid.g RETURNING 1
  ),
  new_user_groups AS (
    INSERT INTO user_group (user_id, group_id)
    SELECT uid.id, gid.id FROM uid JOIN gid USING (g) RETURNING 1
  ),
  new_group_roles AS (
    INSERT INTO group_role (group_id, role_id)
    SELECT gid.id, rid.id FROM gid JOIN rid USING (g) WHERE g <= 5 RETURNING 1
  )
SELECT 1;`;
}

// The snapshot's users, groups, modules and roles share one time on the clock day, and its role names
// repeat per module. This gives each snapshot row a distinct old date after the filter bound, with the
// creation order and the update order differing, and a distinct role name. The seeded rows are all in
// 2010, so the snapshot rows are the ones created after 2011. The snapshot file itself stays unchanged.
const SNAPSHOT_SQL = `
WITH
  u AS (
    UPDATE "user" SET created_at = timestamp '2011-01-01' + id * interval '1 day',
      updated_at = timestamp '2012-01-01' - id * interval '1 day'
    WHERE created_at > timestamp '2011-01-01' RETURNING 1
  ),
  g AS (
    UPDATE "group" SET created_at = timestamp '2011-01-01' + id * interval '1 day',
      updated_at = timestamp '2012-01-01' - id * interval '1 day'
    WHERE created_at > timestamp '2011-01-01' RETURNING 1
  ),
  m AS (
    UPDATE module SET created_at = timestamp '2011-01-01' + id * interval '1 day',
      updated_at = timestamp '2012-01-01' - id * interval '1 day'
    WHERE created_at > timestamp '2011-01-01' RETURNING 1
  ),
  r AS (
    UPDATE role SET name = name || ' ' || id,
      created_at = timestamp '2011-01-01' + id * interval '1 day',
      updated_at = timestamp '2012-01-01' - id * interval '1 day'
    WHERE created_at > timestamp '2011-01-01' RETURNING 1
  )
SELECT 1;`;

// A password field, if an answer holds one, is replaced by a hash placeholder.
const rules: Rule[] = [{ field: '*.body.hydra:member.*.password', form: 'hash' }];

async function capture(): Promise<Record<string, unknown>> {
  const signed = await signIn('demo', 'demo');
  const { token } = signed.body as { token: string };
  const flat: Record<string, unknown> = {};
  for (const resource of RESOURCES) {
    for (const request of requestsOf(resource)) {
      flat[request.name] = answer(await send(request.url, { token }));
    }
  }
  return flat;
}

describe('the accounts lists', () => {
  beforeEach(async () => {
    await restoreSnapshot();
    await runSql(seedSql());
    await runSql(SNAPSHOT_SQL);
  });

  it('pages, filters and orders the users, groups, modules and roles lists', async () => {
    await row('accounts-lists-paging-filters', capture, { rules });
  });
});
