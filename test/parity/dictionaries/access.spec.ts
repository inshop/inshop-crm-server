import { beforeEach, describe, it } from 'vitest';
import { execute } from '../harness/database.mjs';
import { timeRules } from '../harness/normalise.mjs';
import { row } from '../harness/row.mjs';
import { signIn } from '../harness/sign-in.mjs';
import { restoreSnapshot } from '../snapshot.mjs';
import {
  accountSql,
  answerOf,
  createRecord,
  RESOURCES,
  type Resource,
  seedRightsSql,
} from './scenario.js';

// The access of the five routes of one dictionary. Each route needs the right ROLE_<RESOURCE>_<RIGHT>
// of its action: LIST on a collection, SHOW on one record, CREATE on a post, UPDATE on a put and
// DELETE on a delete. Each route is asked four ways: anonymously, by a user with no right, by a user
// holding the neighbouring right (LIST for SHOW, UPDATE for CREATE and DELETE), and by a user holding
// only the route's right. The item routes act on one record that the dictionary's hook inserts. The
// routes run in turn, so the collection is read before a create and the record is deleted last. The
// users are set up after the restore, in the hook of the dictionary's row, so the test's own time
// holds only the requests: one group and one user per right, linked by the group's role row, with
// the demo password. A refusal records its status and body.
const RIGHTS = ['LIST', 'SHOW', 'CREATE', 'UPDATE', 'DELETE'] as const;
type Right = (typeof RIGHTS)[number];

const ACTIONS: {
  action: string;
  method: 'GET' | 'POST' | 'PUT' | 'DELETE';
  item: boolean;
  right: Right;
  neighbour: Right;
}[] = [
  { action: 'get-collection', method: 'GET', item: false, right: 'LIST', neighbour: 'SHOW' },
  { action: 'post-collection', method: 'POST', item: false, right: 'CREATE', neighbour: 'UPDATE' },
  { action: 'get-item', method: 'GET', item: true, right: 'SHOW', neighbour: 'LIST' },
  { action: 'put-item', method: 'PUT', item: true, right: 'UPDATE', neighbour: 'CREATE' },
  { action: 'delete-item', method: 'DELETE', item: true, right: 'DELETE', neighbour: 'UPDATE' },
];

const NO_RIGHT = 'access-none';

function userOf(resource: Resource, right: Right): string {
  return `access-${resource.slug}-${right.toLowerCase()}`;
}

interface Principal {
  name: string;
  roles: string[];
}

// The principals of one dictionary: one with no right, and one per right of its module.
function principalsOf(resource: Resource): Principal[] {
  return [
    { name: NO_RIGHT, roles: [] },
    ...RIGHTS.map((right) => ({
      name: userOf(resource, right),
      roles: [`ROLE_${resource.role}_${right}`],
    })),
  ];
}

// Sets up the rights of the dictionary that the seed lacks, and the principals, after the restore, and
// signs each principal in.
async function signedInOf(resource: Resource): Promise<Map<string, string>> {
  const principals = principalsOf(resource);
  const accounts = principals.flatMap(({ name, roles }) => accountSql(name, roles));
  await execute([...seedRightsSql(resource), ...accounts].join('\n'));
  const entries = await Promise.all(
    principals.map(async ({ name }) => [name, await signIn(name, 'demo')] as const),
  );
  return new Map(entries);
}

// The status of an answer, and its body when it refuses.
async function outcomeOf(
  path: string,
  options: { method: string; body?: unknown; token?: string },
) {
  const answer = await answerOf(path, options);
  return { status: answer.status, refusal: answer.status >= 400 ? answer.body : null };
}

// The routes in turn, so a request sees the records the earlier ones left. The item routes act on the
// record of the hook, which the delete removes last.
async function accessOf(resource: Resource, tokens: Map<string, string>, recordId: number) {
  const captures: Record<string, unknown> = {};
  for (const action of ACTIONS) {
    const path = action.item ? `${resource.path}/${String(recordId)}` : resource.path;
    const body = action.method === 'POST' || action.method === 'PUT' ? resource.body : undefined;
    const request = (token?: string) => outcomeOf(path, { method: action.method, body, token });
    captures[`dictionaries-route-api-${resource.slug}-${action.action}`] = {
      anonymous: await request(),
      noRight: await request(tokens.get(NO_RIGHT)),
      neighbourRight: await request(tokens.get(userOf(resource, action.neighbour))),
      ownRight: await request(tokens.get(userOf(resource, action.right))),
    };
  }
  return captures;
}

// One row per dictionary, so each row's requests fit the harness's test limit.
describe.each(RESOURCES)('$slug', (resource) => {
  const id = `dictionaries-access-rights-${resource.slug}`;
  let tokens = new Map<string, string>();
  let recordId = 0;
  beforeEach(async () => {
    await restoreSnapshot();
    tokens = await signedInOf(resource);
    recordId = await createRecord(resource);
  });
  it(id, () => row(id, () => accessOf(resource, tokens, recordId), { rules: timeRules() }));
});
