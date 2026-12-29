import { execute, rows } from '../harness/database.mjs';
import { signIn } from '../harness/sign-in.mjs';
import { send } from '../http.mjs';

// What the specs of the dictionaries area share: the seven resources, the answer a capture records,
// the statements that set up accounts and rights, and the statements that read the database.

export interface Resource {
  slug: string;
  path: string;
  table: string;
  role: string;
  body: Record<string, string>;
  // The seed grants the demo user no right to this dictionary, so its rows act as a user who holds them.
  noSeedRights?: true;
}

// The seven dictionaries of the old API. Each body is a name the seed does not hold.
export const RESOURCES: Resource[] = [
  {
    slug: 'contact-types',
    path: '/contact_types',
    table: 'contact_type',
    role: 'CONTACT_TYPE',
    body: { name: 'Pager' },
  },
  {
    slug: 'countries',
    path: '/countries',
    table: 'country',
    role: 'COUNTRY',
    body: { name: 'Atlantis' },
  },
  { slug: 'labels', path: '/labels', table: 'label', role: 'LABEL', body: { name: 'Priority' } },
  {
    slug: 'languages',
    path: '/languages',
    table: 'language',
    role: 'LANGUAGE',
    body: { name: 'Klingon', code: 'tlh' },
    noSeedRights: true,
  },
  {
    slug: 'project-statuses',
    path: '/project_statuses',
    table: 'project_status',
    role: 'PROJECT_STATUS',
    body: { name: 'Paused' },
  },
  {
    slug: 'project-types',
    path: '/project_types',
    table: 'project_type',
    role: 'PROJECT_TYPE',
    body: { name: 'Retainer' },
  },
  {
    slug: 'task-statuses',
    path: '/task_statuses',
    table: 'task_status',
    role: 'TASK_STATUS',
    body: { name: 'Blocked' },
  },
];

// An id that no record of the seed or of a test holds.
export const MISSING_ID = 999999;

// The five rights of a dictionary, by the name the old code gives each role and the role's own name.
function rightsOf(resource: Resource): { name: string; role: string }[] {
  return ['List', 'Create', 'Show', 'Update', 'Delete'].map((name) => ({
    name,
    role: `ROLE_${resource.role}_${name.toUpperCase()}`,
  }));
}

// The SQL that inserts the rights of a dictionary the seed lacks. A right the seed holds is left as it
// is, since the role's name is unique.
export function seedRightsSql(resource: Resource): string[] {
  return rightsOf(resource).map(
    ({ name, role }) =>
      `insert into role (id, module_id, name, role, created_at, updated_at, created_by, updated_by, is_active) select nextval('role_id_seq'), null, '${name}', '${role}', now(), now(), '1', '1', true where not exists (select 1 from role where role = '${role}');`,
  );
}

// The SQL that makes a user of the given name, with the demo user's password, in a group that holds the
// given roles. A role the seed does not hold links to no row, so the user keeps no right to it.
export function accountSql(name: string, roles: string[]): string[] {
  return [
    `insert into "group" (id, name, created_at, updated_at, created_by, updated_by, is_active) values (nextval('group_id_seq'), '${name}', now(), now(), '1', '1', true);`,
    ...roles.map(
      (role) =>
        `insert into group_role (group_id, role_id) select g.id, r.id from "group" g, role r where g.name = '${name}' and r.role = '${role}';`,
    ),
    `insert into "user" (id, language_id, username, password, name, email, is_google_sync_enabled, created_at, updated_at, created_by, updated_by, is_active) select nextval('user_id_seq'), 1, '${name}', u.password, 'Access', '${name}@example.test', false, now(), now(), '1', '1', true from "user" u where u.username = 'demo';`,
    `insert into user_group (user_id, group_id) select u.id, g.id from "user" u, "group" g where u.username = '${name}' and g.name = '${name}';`,
  ];
}

// The token a row acts with. A dictionary the seed grants to no one acts with a user who holds all five
// of its rights, set up after the restore; the others act with the demo user.
export async function actingTokenOf(resource: Resource, demo: string): Promise<string> {
  if (resource.noSeedRights !== true) {
    return demo;
  }
  const name = `rights-${resource.slug}`;
  const roles = rightsOf(resource).map(({ role }) => role);
  await execute([...seedRightsSql(resource), ...accountSql(name, roles)].join('\n'));
  return signIn(name, 'demo');
}

// The answer a capture records: the status, the headers that matter and the body. The old API
// runs in debug mode, where an error body carries a stack trace; the shape leaves it out.
interface Answer {
  status: number;
  headers: Record<string, string | null>;
  body: unknown;
}

export async function answerOf(
  path: string,
  options: { method?: string; body?: unknown; token?: string } = {},
): Promise<Answer> {
  const answer = await send(path, options);
  return {
    status: answer.status,
    headers: {
      'content-type': answer.headers.get('content-type'),
      'cache-control': answer.headers.get('cache-control'),
      location: answer.headers.get('location'),
    },
    body: withoutTrace(answer.body),
  };
}

function withoutTrace(body: unknown): unknown {
  if (typeof body !== 'object' || body === null || !('trace' in body)) {
    return body;
  }
  return Object.fromEntries(Object.entries(body).filter(([key]) => key !== 'trace'));
}

// Inserts one record of the resource in the table and returns its id, with the history mark of the
// insert: the insert writes no history row, so the mark is the one a step after it starts from. The
// create route has its own row, so a precondition goes straight to the table: the demo user may not
// create a language. The record is dated in the past, so a later write to it moves its updated time
// to a day the seed does not hold.
export async function insertRecord(resource: Resource): Promise<{ id: number; mark: number }> {
  // The author is the demo user's id, as the old API writes it for a record it creates.
  const names = [
    'id',
    ...Object.keys(resource.body),
    'created_at',
    'updated_at',
    'created_by',
    'updated_by',
    'is_active',
  ];
  const values = [
    `nextval('${resource.table}_id_seq')`,
    ...Object.values(resource.body).map((value) => `'${value}'`),
    "timestamp '2020-01-01 10:00:00'",
    "timestamp '2020-01-01 10:00:00'",
    "'1'",
    "'1'",
    'true',
  ];
  const sql = `with inserted as (insert into ${resource.table} (${names.join(', ')}) values (${values.join(', ')}) returning id) select (select id from inserted), (select coalesce(max(id), 0) from history)`;
  // psql prints one line of "id|mark" for the row the statement returns.
  const [id, mark] = (await execute(sql)).split('\n')[0].split('|').map(Number);
  if (!Number.isInteger(id) || !Number.isInteger(mark)) {
    throw new Error(`insert into ${resource.table} returned no id`);
  }
  return { id, mark };
}

export async function createRecord(resource: Resource): Promise<number> {
  return (await insertRecord(resource)).id;
}

// The highest history id so far. The history rows a step writes are those above the mark taken
// before it.
export async function historyMark(): Promise<number> {
  const [last] = await rows('select coalesce(max(id), 0) as id from history');
  return Number(last.id);
}

// The history rows above a mark, in id order. The version is a Unix time, read as a date and time.
function historySql(mark: number): string {
  return `select id, action, logged_at, object_id, object_class, to_char(to_timestamp(version), 'YYYY-MM-DD HH24:MI:SS') as version, data, username from history where id > ${String(mark)}`;
}

// The table's rows in id order, the history rows above a mark and the highest history id, which is
// the mark of the next read. One psql call reads all three, since each call waits its turn on the
// legacy services.
interface State {
  table: Record<string, unknown>[];
  history: Record<string, unknown>[];
  mark: number;
}

export async function stateOf(table: string, mark: number): Promise<State> {
  const [result] = await rows(
    `select json_build_object(
      'table', (select coalesce(json_agg(t order by t.id), '[]') from ${table} t),
      'history', (select coalesce(json_agg(h order by h.id), '[]') from (${historySql(mark)}) h),
      'mark', (select coalesce(max(id), 0) from history)
    ) as state`,
  );
  return result.state as State;
}

// One write through the API and what it left: its answer, the table's rows after it and the history
// rows it wrote, since the mark taken before it. The mark of the next step is returned with it.
export async function writeStep(table: string, mark: number, request: () => Promise<Answer>) {
  const answer = await request();
  const state = await stateOf(table, mark);
  return {
    step: { answer, table: state.table, history: state.history },
    mark: state.mark,
  };
}
