import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { createServer } from 'node:http';
import type { AddressInfo } from 'node:net';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { readMap } from '../../scripts/checks/map.mjs';
import { clockNow } from '../parity/clock.mjs';
import { send } from '../parity/http.mjs';
import { runIn } from '../parity/services.mjs';
import { baseUrl, targetOf } from '../parity/settings.mjs';
import { inheritedEnvironment } from '../support/child-env.js';
import { type Answer, type Exchange, type Fake, startFake } from '../support/legacy.js';
import { runCommand } from '../support/command.js';

// The harness reaches the old API only through the settings it reads. Each test sets the
// environment it needs, and fakes stand in for the services call and for legacy-web.
const ROOT = resolve(import.meta.dirname, '../..');
const BIN = join(ROOT, 'node_modules/.bin');
const CLOCK_FILE = resolve(ROOT, 'test/parity/legacy/clock/now');
const AREAS_FILE = resolve(ROOT, 'test/parity/areas.json');
const PARITY_CONFIG = 'test/parity/vitest.config.mjs';
const FIXTURES = 'test/proofs/fixtures/parity';
const RESTORE = [
  'dropdb --force --if-exists -U api api',
  'createdb -U api api',
  'psql -q -v ON_ERROR_STOP=1 -U api -d api',
];
const TEST_TIMEOUT_MS = 120_000;

let fakes: Fake[] = [];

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

function commandOf(exchange: Exchange): string {
  const { args } = exchange.body as { args: string[] };
  return args.join(' ');
}

// Runs the parity suite on the fixtures, with its services call at servicesUrl. The outer
// run's variables are left out (inheritedEnvironment), so the child run starts as its own run.
function runParitySuite(servicesUrl: string) {
  return runCommand(
    join(BIN, 'vitest'),
    ['run', '--config', PARITY_CONFIG, '--dir', FIXTURES],
    ROOT,
    { ...inheritedEnvironment(), SWARMLOOP_SERVICES_URL: servicesUrl },
  );
}

// Puts a fake docker first on PATH while the body runs, and restores PATH afterwards. The body
// gets the fake's directory, where the fake can keep a log.
async function withFakeDocker(script: string, body: (dir: string) => Promise<void>): Promise<void> {
  const bin = mkdtempSync(join(tmpdir(), 'fake-docker-'));
  writeFileSync(join(bin, 'docker'), script, { mode: 0o755 });
  const path = process.env.PATH ?? '';
  process.env.PATH = `${bin}:${path}`;
  try {
    await body(bin);
  } finally {
    process.env.PATH = path;
    rmSync(bin, { recursive: true, force: true });
  }
}

beforeEach(() => {
  clearEnv();
});

afterEach(async () => {
  await Promise.all(fakes.map((fake) => fake.close()));
  fakes = [];
  clearEnv();
});

describe('the target setting', () => {
  it('reads the legacy target at legacy-web inside a run', () => {
    process.env.SWARMLOOP_SERVICES_URL = 'http://127.0.0.1:9';
    expect(targetOf()).toBe('legacy');
    expect(baseUrl()).toBe('http://legacy-web');
  });

  it('reads the published port of legacy-web where there is no services call', () => {
    expect(baseUrl()).toBe('http://127.0.0.1:8080');
  });

  it('refuses any other target', () => {
    process.env.PARITY_TARGET = 'staging';
    expect(() => targetOf()).toThrow('PARITY_TARGET must be legacy or new');
    expect(() => baseUrl()).toThrow('PARITY_TARGET must be legacy or new');
  });

  it('refuses the new target until it has an address', () => {
    process.env.PARITY_TARGET = 'new';
    expect(() => baseUrl()).toThrow('needs PARITY_URL');
  });

  it('reaches the new target at PARITY_URL', () => {
    process.env.PARITY_TARGET = 'new';
    process.env.PARITY_URL = 'http://127.0.0.1:3000';
    expect(targetOf()).toBe('new');
    expect(baseUrl()).toBe('http://127.0.0.1:3000');
  });

  it('takes PARITY_URL over the address of the legacy target', () => {
    process.env.SWARMLOOP_SERVICES_URL = 'http://127.0.0.1:9';
    process.env.PARITY_URL = 'http://127.0.0.1:1234';
    expect(baseUrl()).toBe('http://127.0.0.1:1234');
  });
});

describe('runIn', () => {
  it(
    'passes the command, input and timeout through the call and returns its answer',
    async () => {
      const services = await serve(() => ({
        body: { stdout: 'out', stderr: 'err', exitCode: 3, timedOut: false },
      }));
      process.env.SWARMLOOP_SERVICES_URL = services.url;

      const result = await runIn('legacy-php', ['php', '-v'], { input: 'x' });

      expect(result).toStrictEqual({ stdout: 'out', stderr: 'err', exitCode: 3, timedOut: false });
      expect(services.exchanges.at(0)?.body).toStrictEqual({
        service: 'legacy-php',
        args: ['php', '-v'],
        input: 'x',
        timeoutMs: 60000,
      });
    },
    TEST_TIMEOUT_MS,
  );

  it(
    'refuses an answer of the call that is not OK',
    async () => {
      const services = await serve(() => ({ status: 500, body: {} }));
      process.env.SWARMLOOP_SERVICES_URL = services.url;
      await expect(runIn('legacy-db', ['true'])).rejects.toThrow('500');
    },
    TEST_TIMEOUT_MS,
  );

  it(
    'reports the exit code and stderr of a command that exits before it reads its input',
    async () => {
      await withFakeDocker('#!/bin/sh\necho "no such service" >&2\nexit 3\n', async () => {
        const result = await runIn('legacy-db', ['psql'], { input: 'x'.repeat(10_000_000) });
        expect(result.exitCode).toBe(3);
        expect(result.stderr).toContain('no such service');
      });
    },
    TEST_TIMEOUT_MS,
  );

  it(
    'restarts the service of a timed-out command and answers 124 with timedOut true',
    async () => {
      const script = [
        '#!/bin/sh',
        'echo "$@" >> "$(dirname "$0")/log"',
        'case "$*" in',
        '  *" exec "*) exec sleep 30 ;;',
        '  *" restart "*) sleep 1; echo restarted >> "$(dirname "$0")/log" ;;',
        'esac',
        '',
      ].join('\n');
      await withFakeDocker(script, async (bin) => {
        const result = await runIn('legacy-db', ['psql'], { timeoutMs: 1000 });
        expect(result).toMatchObject({ exitCode: 124, timedOut: true });
        expect(readFileSync(join(bin, 'log'), 'utf8').trim().split('\n').slice(-2)).toStrictEqual([
          'compose --profile legacy restart legacy-db',
          'restarted',
        ]);
      });
    },
    TEST_TIMEOUT_MS,
  );

  it(
    'rejects with the error output of a failed restart',
    async () => {
      const script = [
        '#!/bin/sh',
        'case "$*" in',
        '  *" exec "*) exec sleep 30 ;;',
        '  *" restart "*) echo "cannot restart" >&2; exit 1 ;;',
        'esac',
        '',
      ].join('\n');
      await withFakeDocker(script, async () => {
        await expect(runIn('legacy-db', ['psql'], { timeoutMs: 1000 })).rejects.toThrow(
          'cannot restart',
        );
      });
    },
    TEST_TIMEOUT_MS,
  );
});

describe('send', () => {
  it('sends the request to the chosen address and returns the answer', async () => {
    const web = await serve(() => ({ status: 201, body: { ok: true } }));
    process.env.PARITY_URL = web.url;

    const answer = await send('/login', {
      method: 'POST',
      body: { username: 'demo' },
      token: 'abc',
    });

    expect(answer.status).toBe(201);
    expect(answer.body).toStrictEqual({ ok: true });
    expect(web.exchanges[0]).toMatchObject({
      method: 'POST',
      path: '/login',
      body: { username: 'demo' },
    });
    expect(web.exchanges.at(0)?.headers.authorization).toBe('Bearer abc');
  });

  it('sets the headers it is given over the defaults', async () => {
    const web = await serve(() => ({ body: {} }));
    process.env.PARITY_URL = web.url;

    await send('/frontend/login', {
      method: 'POST',
      body: { username: 'demo' },
      headers: { 'accept-language': 'pl', 'content-type': 'text/plain' },
    });

    const sent = web.exchanges.at(0)?.headers;
    expect(sent?.['accept-language']).toBe('pl');
    expect(sent?.['content-type']).toBe('text/plain');
  });

  it('sends a string body as written, with the JSON content type by default', async () => {
    const web = await serve(() => ({ body: {} }));
    process.env.PARITY_URL = web.url;

    await send('/frontend/login', { method: 'POST', body: '{"username":"demo"}' });

    expect(web.exchanges.at(0)?.body).toStrictEqual({ username: 'demo' });
    expect(web.exchanges.at(0)?.headers['content-type']).toBe('application/json');
  });

  it('returns a redirect as it is, without following it', async () => {
    const redirecting = createServer((_request, response) => {
      response.writeHead(302, { location: '/moved' });
      response.end();
    });
    await new Promise<void>((listening) => {
      redirecting.listen(0, '127.0.0.1', listening);
    });
    try {
      const { port } = redirecting.address() as AddressInfo;
      process.env.PARITY_URL = `http://127.0.0.1:${String(port)}`;

      const answer = await send('/old');

      expect(answer.status).toBe(302);
      expect(answer.headers.get('location')).toBe('/moved');
    } finally {
      await new Promise<void>((closed) => {
        redirecting.close(() => {
          closed();
        });
      });
    }
  });
});

describe('clockNow', () => {
  it('reads the fixed time of the clock file', () => {
    const text = readFileSync(CLOCK_FILE, 'utf8').trim();
    expect(clockNow().toISOString()).toBe(`${text.slice(1).replace(' ', 'T')}.000Z`);
  });
});

describe('areas.json', () => {
  it('lists the module names of the map', () => {
    const modules = readMap(ROOT).modules as { name: string }[];
    const names = modules.map((module) => module.name);
    expect(JSON.parse(readFileSync(AREAS_FILE, 'utf8'))).toStrictEqual(names);
  });
});

describe('the parity suite', () => {
  it(
    'restores the database before each test file',
    async () => {
      const services = await serve(() => ({
        body: { stdout: '', stderr: '', exitCode: 0, timedOut: false },
      }));

      const result = await runParitySuite(services.url);

      expect(result.code, result.output).toBe(0);
      const commands = services.exchanges.map(commandOf);
      const markers = commands.flatMap((command, index) =>
        command.startsWith('echo ') ? [index] : [],
      );
      expect(markers).toHaveLength(2);
      for (const marker of markers) {
        expect(commands.slice(marker - RESTORE.length, marker)).toStrictEqual(RESTORE);
      }
    },
    TEST_TIMEOUT_MS,
  );

  it(
    'fails the run when the restore fails',
    async () => {
      const services = await serve((exchange) => {
        const failing = commandOf(exchange).startsWith('psql');
        return {
          body: {
            stdout: '',
            stderr: failing ? 'boom' : '',
            exitCode: failing ? 3 : 0,
            timedOut: false,
          },
        };
      });

      const result = await runParitySuite(services.url);

      expect(result.code).not.toBe(0);
      expect(result.output).toContain('boom');
    },
    TEST_TIMEOUT_MS,
  );
});
