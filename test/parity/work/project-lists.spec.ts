import { beforeAll, describe, it } from 'vitest';
import { execute } from '../harness/database.mjs';
import { row } from '../harness/row.mjs';
import { principalWith } from '../harness/session.mjs';
import { capture, rules } from './capture.mjs';

// Paging, filters and orders of the project list. The spec only reads, so its data is arranged
// once: the snapshot's 30 projects get distinct dates, and 15 more projects are inserted, so the
// pages and the filter boundaries show. The dates are shifted, not the clock. Project 32 was
// created at the boundary 2026-02-01 00:00:00 and project 15 was updated at it, so inclusive and
// strict filters answer differently.
const ARRANGE_SQL = [
  `insert into project (id, client_id, status_id, type_id, name, description, created_at, updated_at,
     created_by, updated_by, is_active)
   select g, 1 + g % 2, 1 + g % 3, 1 + g % 3,
     case when g in (44, 45) then 'Shared name' else 'Spec project ' || g end,
     null, '2026-01-15 12:00:00', '2026-01-15 12:00:00', null, null, true
   from generate_series(31, 45) g;`,
  `update project
     set created_at = timestamp '2026-01-01 00:00:00' + (id - 1) * interval '1 day',
         updated_at = timestamp '2026-01-01 00:00:00' + (46 - id) * interval '1 day'
   where id <= 45;`,
].join('\n');

const BOUNDARY = '2026-02-01T00:00:00';
const ALL = '&pagination=false';
const UNORDERED_LIST = ['body.hydra:member'];

// Paging: the default page of 30, the client's page size, the second page, a page past the end
// and the switch that turns paging off.
const PAGES = [
  { id: 'work-project-page-default-30', query: '' },
  { id: 'work-project-page-client-size', query: '?itemsPerPage=5' },
  { id: 'work-project-page-client-size-above-default', query: '?itemsPerPage=40' },
  { id: 'work-project-page-second', query: '?page=2' },
  { id: 'work-project-page-past-end', query: '?page=5' },
  { id: 'work-project-pagination-off', query: `?pagination=false` },
  { id: 'work-project-items-per-page-invalid', query: '?itemsPerPage=abc' },
];

// Each filter by its own field. The name and client name match in part, without case.
const FILTERS = [
  { id: 'work-project-filter-id', query: '?id=3' },
  { id: 'work-project-filter-name', query: '?name=hope' },
  { id: 'work-project-filter-status-id', query: '?status.id=3' },
  { id: 'work-project-filter-type-id', query: '?type.id=2' },
  { id: 'work-project-filter-client-name', query: '?client.name=vivienne' },
  { id: 'work-project-filter-created-before', query: `?createdAt[before]=${BOUNDARY}` },
  {
    id: 'work-project-filter-created-strictly-before',
    query: `?createdAt[strictly_before]=${BOUNDARY}`,
  },
  { id: 'work-project-filter-created-after', query: `?createdAt[after]=${BOUNDARY}` },
  {
    id: 'work-project-filter-created-strictly-after',
    query: `?createdAt[strictly_after]=${BOUNDARY}`,
  },
  { id: 'work-project-filter-updated-before', query: `?updatedAt[before]=${BOUNDARY}` },
  {
    id: 'work-project-filter-updated-strictly-before',
    query: `?updatedAt[strictly_before]=${BOUNDARY}`,
  },
  { id: 'work-project-filter-updated-after', query: `?updatedAt[after]=${BOUNDARY}` },
  {
    id: 'work-project-filter-updated-strictly-after',
    query: `?updatedAt[strictly_after]=${BOUNDARY}`,
  },
  { id: 'work-project-filter-date-bare-ignored', query: '?createdAt=2026-02-01' },
  { id: 'work-project-filter-unknown-ignored', query: '?unknownFilter=1' },
];

// Orders. A key with equal values across projects has no order the old code defines, so its list
// is compared as a set, and the sequence of its sort key is captured as answered. The name order
// reads only the 'Spec' projects, whose names differ.
type SortKey = 'status' | 'type' | 'client';
type Order = { id: string; query: string; unordered?: string[]; key?: SortKey };

const ORDERS: Order[] = [
  { id: 'work-project-order-default-id-desc', query: '' },
  { id: 'work-project-order-id', query: `?order[id]=asc${ALL}` },
  { id: 'work-project-order-name', query: `?name=spec&order[name]=asc${ALL}` },
  {
    id: 'work-project-order-status-id',
    query: `?order[status.id]=asc${ALL}`,
    unordered: UNORDERED_LIST,
    key: 'status',
  },
  {
    id: 'work-project-order-type-id',
    query: `?order[type.id]=asc${ALL}`,
    unordered: UNORDERED_LIST,
    key: 'type',
  },
  {
    id: 'work-project-order-client-name',
    query: `?order[client.name]=asc${ALL}`,
    unordered: UNORDERED_LIST,
    key: 'client',
  },
  { id: 'work-project-order-created-at', query: `?order[createdAt]=asc${ALL}` },
  { id: 'work-project-order-updated-at', query: `?order[updatedAt]=desc${ALL}` },
  { id: 'work-project-order-direction-invalid-ignored', query: `?order[id]=sideways${ALL}` },
  {
    id: 'work-project-order-ties-unordered',
    query: `?name=shared&order[name]=asc${ALL}`,
    unordered: UNORDERED_LIST,
  },
];

type Members = { 'hydra:member': Record<SortKey, { '@id': string }>[] };

// The answer with the sort key of each member, in the order the old API answers them. Equal keys
// have no order, so the members are compared as a set; this sequence is what shows the order.
async function sortedBy(path: string, key: SortKey, token: string) {
  const answer = await capture(path, { token });
  const members = (answer.body as Members)['hydra:member'];
  return { ...answer, keys: members.map((member) => member[key]['@id']) };
}

describe('project lists', () => {
  let token = '';

  beforeAll(async () => {
    await execute(ARRANGE_SQL);
    token = await principalWith(['ROLE_PROJECT_LIST']);
  });

  it.each([...PAGES, ...FILTERS])('answers $id', async ({ id, query }) => {
    await row(id, () => capture(`/projects${query}`, { token }), { rules });
  });

  it.each(ORDERS)('answers $id', async ({ id, query, unordered, key }) => {
    const path = `/projects${query}`;
    await row(id, () => (key ? sortedBy(path, key, token) : capture(path, { token })), {
      rules,
      unordered,
    });
  });
});
