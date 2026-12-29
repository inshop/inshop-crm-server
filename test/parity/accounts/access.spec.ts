import { beforeEach, describe, it } from 'vitest';
import { rows, runSql } from '../harness/database.mjs';
import { row } from '../harness/row.mjs';
import { send } from '../http.mjs';
import { restoreSnapshot } from '../snapshot.mjs';
import {
  answer,
  historyMark,
  historySince,
  JSON_ACCEPT,
  loginRules,
  makeAccount,
  signIn,
} from './session.js';
import { answerRules, caseRules } from './access-rules.js';

// The access of the four resources of the old API. Each of its five operations is called by an
// account that holds only its role (allowed) and by one that holds every other role (refused). A write
// goes to a record made for that one case, with no links, so one case does not spoil the next. Each
// test starts from the restored snapshot, and its accounts are made after the restore.

beforeEach(async () => {
  await restoreSnapshot();
});

type Action = 'LIST' | 'SHOW' | 'CREATE' | 'UPDATE' | 'DELETE';
// One of the five operations: its method, and whether its path names one record (an id).
type Operation = { action: Action; method: string; one: boolean };
const ACTIONS: Operation[] = [
  { action: 'LIST', method: 'GET', one: false },
  { action: 'SHOW', method: 'GET', one: true },
  { action: 'CREATE', method: 'POST', one: false },
  { action: 'UPDATE', method: 'PUT', one: true },
  { action: 'DELETE', method: 'DELETE', one: true },
];
// The operations that the own account is called with: the three on one record.
const OWN_ACTIONS: Action[] = ['SHOW', 'UPDATE', 'DELETE'];

// One resource: its role's module name, the rows a write can change, a new record with no links (its
// id returned), and the POST body and the PUT body, which is made for the record's id.
interface Resource {
  name: string;
  module: string;
  state: string;
  target: string;
  create: Record<string, unknown>;
  update: (id: string) => Record<string, unknown>;
}

// A new record with no links, made by one statement. Its times are old, so a write that leaves them shows.
function plainTarget(sequence: string, table: string, columns: string, values: string): string {
  return `WITH n AS (SELECT nextval('${sequence}') AS id),
  ins AS (INSERT INTO ${table} (id, ${columns}) SELECT n.id, ${values} FROM n RETURNING id)
SELECT id FROM ins;`;
}

const USERS: Resource = {
  name: 'users',
  module: 'USER',
  state: `select id, username, name, email, is_active, password, created_at, updated_at from "user" order by id`,
  target: `WITH n AS (SELECT nextval('user_id_seq') AS id),
  demo AS (SELECT language_id, password FROM "user" WHERE username = 'demo'),
  ins AS (INSERT INTO "user" (id, username, email, name, password, language_id, is_active, created_at, updated_at)
    SELECT n.id, 'target' || n.id, 'target' || n.id || '@example.test', 'Target ' || n.id,
      demo.password, demo.language_id, true, '2000-01-01', '2000-01-01' FROM n, demo RETURNING id)
SELECT id FROM ins;`,
  create: {
    username: 'new-user@example.test',
    email: 'new-user@example.test',
    name: 'New user',
    password: 'demo',
    isActive: true,
  },
  update: (id) => ({
    username: `changed-${id}@example.test`,
    email: `changed-${id}@example.test`,
    name: `Changed ${id}`,
    isActive: true,
  }),
};

const GROUPS: Resource = {
  name: 'groups',
  module: 'GROUP',
  state: `select id, name, is_active, created_at, updated_at from "group" order by id`,
  target: plainTarget(
    'group_id_seq',
    '"group"',
    'name, is_active, created_at, updated_at',
    `'target' || n.id, true, '2000-01-01', '2000-01-01'`,
  ),
  create: { name: 'new-group', isActive: true },
  update: (id) => ({ name: `changed-${id}`, isActive: true }),
};

const MODULES: Resource = {
  name: 'modules',
  module: 'MODULE',
  state: `select id, name, is_active, created_at, updated_at from module order by id`,
  target: plainTarget(
    'module_id_seq',
    'module',
    'name, is_active, created_at, updated_at',
    `'target' || n.id, true, '2000-01-01', '2000-01-01'`,
  ),
  create: { name: 'new-module', isActive: true },
  update: (id) => ({ name: `changed-${id}`, isActive: true }),
};

const ROLES: Resource = {
  name: 'roles',
  module: 'ROLE',
  state: `select id, name, role, is_active, created_at, updated_at from role order by id`,
  target: plainTarget(
    'role_id_seq',
    'role',
    'name, role, is_active, created_at, updated_at',
    `'target' || n.id, 'ROLE_TARGET_' || n.id, true, '2000-01-01', '2000-01-01'`,
  ),
  // A role needs its module, given as the IRI of module 1 (Address) of the snapshot.
  create: { name: 'new-role', role: 'ROLE_NEW', module: '/modules/1', isActive: true },
  update: (id) => ({
    name: `changed-${id}`,
    role: `ROLE_CHANGED_${id}`,
    module: '/modules/1',
    isActive: true,
  }),
};

const RESOURCES = [USERS, GROUPS, MODULES, ROLES];

// A case as recorded: the call, its answer, and for a write the rows before and after it and the
// history rows it added.
interface Case {
  who: string;
  resource: string;
  op: Action;
  path: string;
  response: ReturnType<typeof answer>;
  before?: unknown[];
  after?: unknown[];
  history?: unknown[];
}

type Holder = { userId: string; token: string };
type Holders = Record<Action, { allowed: Holder; refused: Holder }>;

function roleOf(resource: Resource, action: Action): string {
  return `ROLE_${resource.module}_${action}`;
}

function tokenOf(signed: { body: unknown }): string {
  return (signed.body as { token: string }).token;
}

async function allRoles(): Promise<string[]> {
  return (await rows('select role from role')).map((item) => String(item.role));
}

// The old API checks a user's username as an email address, so each account gets one before it signs in.
async function holderOf(roles: string[]): Promise<Holder> {
  const account = await makeAccount({ roles, active: true });
  const username = `user${account.userId}@example.test`;
  await runSql(`update "user" set username = '${username}' where id = ${account.userId}`);
  return { userId: account.userId, token: tokenOf(await signIn(username, 'demo')) };
}

// Makes, for each operation, one account that holds its role and one that holds every other role.
async function holdersOf(resource: Resource): Promise<Holders> {
  const roles = await allRoles();
  const holders = {} as Holders;
  for (const { action } of ACTIONS) {
    const role = roleOf(resource, action);
    holders[action] = {
      allowed: await holderOf([role]),
      refused: await holderOf(roles.filter((name) => name !== role)),
    };
  }
  return holders;
}

// One call of one operation on a resource: anonymous without a token, and on the own record when `own`
// is given, else on a new record. A write also reads the resource's rows and the history it adds, so a
// refused write shows that nothing changed.
async function attempt(
  resource: Resource,
  op: Operation,
  call: { who: string; token?: string; own?: string },
): Promise<Case> {
  const id = op.one ? (call.own ?? (await runSql(resource.target)).trim()) : undefined;
  const path = id === undefined ? `/${resource.name}` : `/${resource.name}/${id}`;
  const bodies: Record<string, unknown> = {
    POST: resource.create,
    PUT: resource.update(String(id)),
  };
  const writes = op.method !== 'GET';
  const mark = writes ? await historyMark() : 0;
  const before = writes ? await rows(resource.state) : undefined;
  const body = bodies[op.method];
  const response = answer(
    await send(path, { method: op.method, body, token: call.token, headers: JSON_ACCEPT }),
  );
  const seen = { who: call.who, resource: resource.name, op: op.action, path, response };
  if (!writes) {
    return seen;
  }
  return {
    ...seen,
    before,
    after: await rows(resource.state),
    history: await rows(historySince(mark)),
  };
}

// Every operation of a resource: the refused call first, then the allowed one.
async function accessOf(resource: Resource, holders: Holders): Promise<Case[]> {
  const cases: Case[] = [];
  for (const op of ACTIONS) {
    const { refused, allowed } = holders[op.action];
    cases.push(await attempt(resource, op, { who: 'refused', token: refused.token }));
    cases.push(await attempt(resource, op, { who: 'allowed', token: allowed.token }));
  }
  return cases;
}

// The caller's own account, with and without the right, for the three operations on one record. It
// runs last, since a delete of the own account may change what follows.
async function ownOf(holders: Holders): Promise<Case[]> {
  const cases: Case[] = [];
  for (const op of ACTIONS.filter((item) => OWN_ACTIONS.includes(item.action))) {
    const { refused, allowed } = holders[op.action];
    const own = (holder: Holder, who: string) =>
      attempt(USERS, op, { who, token: holder.token, own: holder.userId });
    cases.push(await own(refused, 'own, refused'));
    cases.push(await own(allowed, 'own, allowed'));
  }
  return cases;
}

// A read of users with the switch-user request, sent as a header or as a query parameter.
async function switchedRead(
  who: string,
  token: string,
  via: 'header' | 'parameter',
): Promise<Case> {
  const path = via === 'header' ? '/users' : '/users?_switch_user=demo';
  const headers = via === 'header' ? { ...JSON_ACCEPT, 'X-Switch-User': 'demo' } : JSON_ACCEPT;
  return {
    who: `switch by ${via}, ${who}`,
    resource: 'users',
    op: 'LIST',
    path,
    response: answer(await send(path, { token, headers })),
  };
}

// The role that the flow removes from its group: the group's own list role.
const FLOW_ROLE = roleOf(GROUPS, 'LIST');

// A role removed from a group. The account signs in and lists the groups with the role. The role is
// removed from its group, then the old token is tried, followed by a new sign-in and its token.
async function roleRemoval(account: Awaited<ReturnType<typeof makeAccount>>) {
  const linked = `select group_id, role_id from group_role where group_id = ${account.groupId} order by role_id`;
  const first = await signIn(account.username, 'demo');
  const token = tokenOf(first);
  const listed = answer(await send('/groups', { token, headers: JSON_ACCEPT }));
  const linkedBefore = await rows(linked);
  await runSql(
    `delete from group_role where group_id = ${account.groupId} and role_id = (select id from role where role = '${FLOW_ROLE}')`,
  );
  const linkedAfter = await rows(linked);
  const oldToken = answer(await send('/groups', { token, headers: JSON_ACCEPT }));
  const second = await signIn(account.username, 'demo');
  const newToken = answer(await send('/groups', { token: tokenOf(second), headers: JSON_ACCEPT }));
  return {
    signIn: answer(first),
    listed,
    linkedBefore,
    linkedAfter,
    oldToken,
    newSignIn: answer(second),
    newToken,
  };
}

describe('the rights of each operation', () => {
  let none: Holder;
  let everything: Holder;

  beforeEach(async () => {
    none = await holderOf([]);
    everything = await holderOf(await allRoles());
  });

  it('records the twenty operations without a token, a malformed token and the switch of user', async () => {
    await row(
      'accounts-access-rights',
      async () => {
        const cases: Case[] = [];
        for (const resource of RESOURCES) {
          for (const op of ACTIONS) {
            cases.push(await attempt(resource, op, { who: 'anonymous' }));
          }
        }
        cases.push(
          await attempt(USERS, ACTIONS[0], { who: 'malformed token', token: 'not-a-token' }),
        );
        for (const [who, holder] of [
          ['no roles', none],
          ['all roles', everything],
        ] as const) {
          cases.push(await switchedRead(who, holder.token, 'header'));
          cases.push(await switchedRead(who, holder.token, 'parameter'));
        }
        return { cases };
      },
      { rules: caseRules() },
    );
  });
});

describe('the access to users', () => {
  let holders: Holders;

  beforeEach(async () => {
    holders = await holdersOf(USERS);
  });

  it('records each operation with and without its right, and the own account', async () => {
    await row(
      'accounts-access-users',
      async () => ({
        cases: [...(await accessOf(USERS, holders)), ...(await ownOf(holders))],
      }),
      { rules: caseRules() },
    );
  });
});

describe('the access to groups', () => {
  let holders: Holders;
  let flowAccount: Awaited<ReturnType<typeof makeAccount>>;

  beforeEach(async () => {
    holders = await holdersOf(GROUPS);
    flowAccount = await makeAccount({ roles: [FLOW_ROLE], active: true });
  });

  it('records each operation with and without its right, and the role removed from a group', async () => {
    await row(
      'accounts-access-groups',
      async () => ({
        cases: await accessOf(GROUPS, holders),
        flow: await roleRemoval(flowAccount),
      }),
      {
        rules: [
          ...caseRules(),
          ...answerRules('flow.listed'),
          ...answerRules('flow.oldToken'),
          ...answerRules('flow.newToken'),
          ...loginRules('flow.signIn'),
          ...loginRules('flow.newSignIn'),
        ],
        unordered: [
          'flow.signIn.body.roles',
          'flow.signIn.body.token.claims.roles',
          'flow.newSignIn.body.roles',
          'flow.newSignIn.body.token.claims.roles',
        ],
      },
    );
  });
});

// The modules and the roles have the same five operations and the same record shape.
for (const resource of [MODULES, ROLES]) {
  describe(`the access to ${resource.name}`, () => {
    let holders: Holders;

    beforeEach(async () => {
      holders = await holdersOf(resource);
    });

    it('records each operation with and without its right', async () => {
      await row(
        `accounts-access-${resource.name}`,
        async () => ({ cases: await accessOf(resource, holders) }),
        { rules: caseRules() },
      );
    });
  });
}
