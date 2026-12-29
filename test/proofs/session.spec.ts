import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { normalise } from '../parity/harness/normalise.mjs';
import { execute } from '../parity/harness/database.mjs';
import { principalWith, signIn } from '../parity/harness/session.mjs';
import { send } from '../parity/http.mjs';
import { capture, rules } from '../parity/work/capture.mjs';
import { type Answer, type Exchange, type Fake, startFake } from '../support/legacy.js';

// The shared harness pieces (execute, sign-in, principals, the capture) run against fakes of the
// services call and of legacy-web. Each test sets the environment it needs.
let fakes: Fake[] = [];

interface RoleRow {
  id: number;
  role: string;
}

function clearEnv(): void {
  delete process.env.PARITY_TARGET;
  delete process.env.PARITY_URL;
  delete process.env.SWARMLOOP_SERVICES_URL;
}

async function serve(handler: (exchange: Exchange) => Answer): Promise<Fake> {
  const fake = await startFake(handler);
  fakes.push(fake);
  return fake;
}

function argsOf(exchange: Exchange): string[] {
  return (exchange.body as { args: string[] }).args;
}

function queriesOf(services: Fake): string[] {
  return services.exchanges.map((exchange) => argsOf(exchange).at(-1) ?? '');
}

function reply(stdout: string, exitCode = 0, stderr = ''): Answer {
  return { body: { stdout, stderr, exitCode, timedOut: false } };
}

// The services call of the principal tests: a role query answers the roles given, and a write
// answers nothing.
function roleServices(roles: RoleRow[]) {
  return (exchange: Exchange): Answer => {
    const query = argsOf(exchange).at(-1) ?? '';
    return query.includes('json_agg') ? reply(`${JSON.stringify(roles)}\n`) : reply('');
  };
}

beforeEach(() => {
  clearEnv();
});

afterEach(async () => {
  await Promise.all(fakes.map((fake) => fake.close()));
  fakes = [];
  clearEnv();
});

describe('execute', () => {
  it('sends the statements as given, in one call', async () => {
    const services = await serve(() => reply(''));
    process.env.SWARMLOOP_SERVICES_URL = services.url;

    await execute('insert into a values (1);\ninsert into a values (2);');

    expect(queriesOf(services)).toStrictEqual([
      'insert into a values (1);\ninsert into a values (2);',
    ]);
  });

  it('throws with the error output of a failed call', async () => {
    const services = await serve(() => reply('', 3, 'ERROR:  relation "project" does not exist'));
    process.env.SWARMLOOP_SERVICES_URL = services.url;

    await expect(execute('delete from project')).rejects.toThrow(
      'psql exited 3: ERROR:  relation "project" does not exist',
    );
  });

  it('refuses the new target before any command, as rows does', async () => {
    const services = await serve(() => reply(''));
    process.env.SWARMLOOP_SERVICES_URL = services.url;
    process.env.PARITY_TARGET = 'new';

    await expect(execute('delete from project')).rejects.toThrow('no database yet');
    expect(services.exchanges).toHaveLength(0);
  });
});

describe('send', () => {
  it('sends a raw body as it is, with the extra headers, which may override content-type', async () => {
    const web = await serve(() => ({ body: {} }));
    process.env.PARITY_URL = web.url;

    await send('/projects', {
      method: 'POST',
      rawBody: '{"name":',
      headers: { 'x-parity': 'yes', 'content-type': 'text/plain' },
    });

    expect(web.exchanges).toHaveLength(1);
    expect(web.exchanges[0].body).toBe('{"name":');
    expect(web.exchanges[0].headers['x-parity']).toBe('yes');
    expect(web.exchanges[0].headers['content-type']).toBe('text/plain');
  });
});

describe('signIn', () => {
  it('returns the token of an answer 200 and sends the username and password', async () => {
    const web = await serve(() => ({ body: { token: 'tok' } }));
    process.env.PARITY_URL = web.url;

    expect(await signIn('demo', 'demo')).toBe('tok');
    expect(web.exchanges[0]).toMatchObject({
      method: 'POST',
      path: '/login',
      body: { username: 'demo', password: 'demo' },
    });
  });

  it('throws naming the status of a refusal', async () => {
    const web = await serve(() => ({ status: 401, body: { message: 'Invalid credentials.' } }));
    process.env.PARITY_URL = web.url;

    await expect(signIn('demo', 'wrong')).rejects.toThrow('POST /login answered 401');
  });
});

describe('principalWith', () => {
  it('throws naming an unknown role, with no write sent', async () => {
    const services = await serve(roleServices([{ id: 78, role: 'ROLE_TASK_DEADLINE' }]));
    process.env.SWARMLOOP_SERVICES_URL = services.url;

    await expect(principalWith(['ROLE_TASK_DEADLINE', 'ROLE_NOPE'])).rejects.toThrow(
      'unknown role: ROLE_NOPE',
    );
    expect(queriesOf(services)).toHaveLength(1);
    expect(queriesOf(services)[0]).toContain('where role in');
  });

  it('returns the token after one write for known roles', async () => {
    const services = await serve(
      roleServices([
        { id: 78, role: 'ROLE_TASK_DEADLINE' },
        { id: 79, role: 'ROLE_TASK_LIST' },
      ]),
    );
    const web = await serve(() => ({ body: { token: 'tok' } }));
    process.env.SWARMLOOP_SERVICES_URL = services.url;
    process.env.PARITY_URL = web.url;

    expect(await principalWith(['ROLE_TASK_LIST', 'ROLE_TASK_DEADLINE'])).toBe('tok');

    const writes = queriesOf(services).filter((query) => !query.includes('json_agg'));
    expect(writes).toHaveLength(1);
    expect(writes[0]).toContain('(78), (79)');
    const login = web.exchanges[0].body as { username: string; password: string };
    expect(login.username).toMatch(/^p-[0-9a-f]{16}$/);
    expect(login.password).toBe('demo');
  });

  it('sends no role query for an empty list', async () => {
    const services = await serve(roleServices([]));
    const web = await serve(() => ({ body: { token: 'tok' } }));
    process.env.SWARMLOOP_SERVICES_URL = services.url;
    process.env.PARITY_URL = web.url;

    expect(await principalWith([])).toBe('tok');
    expect(queriesOf(services)).toHaveLength(1);
    expect(queriesOf(services)[0]).not.toContain('group_role');
  });
});

describe('capture', () => {
  it('holds the plain headers that matter, a body without trace, and the rows by key', async () => {
    const services = await serve((exchange) => {
      const query = argsOf(exchange).at(-1) ?? '';
      return query.includes('from project_document')
        ? reply('[]\n')
        : reply(`${JSON.stringify([{ id: 1, created_at: '2026-01-15 12:00:00' }])}\n`);
    });
    const web = await serve(() => ({
      body: { id: 1, name: 'Alpha', trace: [{ file: 'x' }] },
      headers: {
        location: '/projects/1',
        link: '<https://example.test/a>',
        'cache-control': 'no-cache',
        'x-debug': 'hidden',
      },
    }));
    process.env.SWARMLOOP_SERVICES_URL = services.url;
    process.env.PARITY_URL = web.url;

    const captured = await capture('/projects/1', { tables: ['project', 'project_document'] });

    expect(captured).toStrictEqual({
      status: 200,
      headers: {
        'content-type': 'application/json',
        'cache-control': 'no-cache',
        location: '/projects/1',
        link: '<https://example.test/a>',
      },
      body: { id: 1, name: 'Alpha' },
      rows: {
        project: [{ id: 1, created_at: '2026-01-15 12:00:00' }],
        project_document: [],
      },
    });
    expect(queriesOf(services).join('\n')).toContain(
      'select * from project_document order by project_id, document_id',
    );
  });

  it('holds no rows and sends no query when no table is named', async () => {
    const services = await serve(() => reply('[]\n'));
    const web = await serve(() => ({ body: [{ id: 1 }] }));
    process.env.SWARMLOOP_SERVICES_URL = services.url;
    process.env.PARITY_URL = web.url;

    const captured = await capture('/tasks/deadline');

    expect(Object.keys(captured)).toStrictEqual(['status', 'headers', 'body']);
    expect(captured.body).toStrictEqual([{ id: 1 }]);
    expect(services.exchanges).toHaveLength(0);
  });

  it('lets the shared rules replace a time stamp in the body and in a row', async () => {
    const services = await serve(() =>
      reply(`${JSON.stringify([{ id: 1, created_at: '2026-01-15 12:00:00' }])}\n`),
    );
    const web = await serve(() => ({
      body: { id: 1, createdAt: '2026-01-15 12:00:00' },
      headers: { location: `${web.url}/projects/1` },
    }));
    process.env.SWARMLOOP_SERVICES_URL = services.url;
    process.env.PARITY_URL = web.url;

    const captured = await capture('/projects/1', { tables: ['project'] });
    const { value } = normalise(captured, { rules }, web.url) as {
      value: {
        body: unknown;
        headers: Record<string, string>;
        rows: { project: unknown[] };
      };
    };

    expect(value.body).toStrictEqual({ id: 1, createdAt: '<random:1>' });
    expect(value.headers.location).toBe('<address:1>/projects/1');
    expect(value.rows.project).toStrictEqual([{ id: 1, created_at: '<random:1>' }]);
  });
});
