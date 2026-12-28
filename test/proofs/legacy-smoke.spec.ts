import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import { runCommand } from '../support/command.js';
import { type Exchange, startFake } from '../support/legacy.js';
import { jwt } from '../support/token.js';

// The smoke check runs as a child process against fakes of the services call and of legacy-web.
// A fake answers the services as the old API's services would, and a service named absent answers
// an error, as a service that is not running does.
const ROOT = resolve(import.meta.dirname, '../..');
const SMOKE = resolve(ROOT, 'scripts/checks/legacy-smoke.mjs');
const ISSUED_AT = Date.UTC(2026, 0, 15, 12) / 1000; // the fixed clock of the legacy services
const CLOCK_DAY = '2026-01-15';
const DAY_MS = 86_400_000;
const START_TIME = 100;
const RESTARTED_START_TIME = 200;
const SLOW_TIMEOUT_MS = 60_000;

type Absent = 'legacy-db' | 'legacy-php' | 'legacy-mail' | 'legacy-web';

interface World {
  absent?: Absent;
  mailArrives?: boolean;
  // The last day of clients_30; the clock day by default.
  lastDay?: string;
  // What the sleep of the timeout step answers; exit code 124 with timedOut true by default.
  sleepAnswer?: { exitCode: number; timedOut: boolean };
  // Whether the timed-out sleep restarts the service, which changes its start time.
  restarts?: boolean;
}

// A token whose iat claim is the fixed clock's time. The smoke reads the claim and checks no signature.
function tokenIssuedAtFixedClock(): string {
  return jwt({ iat: ISSUED_AT }, 'signature');
}

// The 30 days of clients_30 in the old API's shape, ascending, the last one being lastDay.
function clientSeries(lastDay: string) {
  const end = Date.parse(`${lastDay}T00:00:00Z`);
  return Array.from({ length: 30 }, (_, index) => ({
    name: new Date(end - (29 - index) * DAY_MS).toISOString().slice(0, 10),
    cnt: null,
  }));
}

// The stat line of process 1: its start time is field 22, after the bracketed command name.
function statLine(startTime: number): string {
  return `1 (mailpit) S ${'0 '.repeat(18)}${String(startTime)}`;
}

// An address that answers nothing: a fake that was started and closed.
async function closedAddress(): Promise<string> {
  const fake = await startFake(() => ({}));
  await fake.close();
  return fake.url;
}

async function runSmoke(world: World): Promise<{ code: number; output: string }> {
  const {
    absent,
    mailArrives = true,
    lastDay = CLOCK_DAY,
    sleepAnswer = { exitCode: 124, timedOut: true },
    restarts = true,
  } = world;
  let sentTo = '';
  let startTime = START_TIME;
  const services = await startFake(({ body }: Exchange) => {
    const { service, args } = body as { service: string; args: string[] };
    if (service === absent) {
      return { status: 500, body: { error: `${service} is not running` } };
    }
    if (service === 'legacy-php' && args.includes('mailer:test')) {
      sentTo = args[3];
    }
    if (service === 'legacy-mail' && args[0] === 'sleep') {
      if (restarts) {
        startTime = RESTARTED_START_TIME;
      }
      return { body: { stdout: '', stderr: '', ...sleepAnswer } };
    }
    if (service === 'legacy-mail' && args[0] === 'cat') {
      return { body: { stdout: statLine(startTime), stderr: '', exitCode: 0, timedOut: false } };
    }
    const messages = mailArrives ? [{ ID: 'm1', To: [{ Address: sentTo }] }] : [];
    const stdout = service === 'legacy-mail' ? JSON.stringify({ messages }) : '';
    return { body: { stdout, stderr: '', exitCode: 0, timedOut: false } };
  });
  const web = await startFake((exchange) => {
    if (exchange.method === 'POST' && exchange.path === '/login') {
      return { body: { token: tokenIssuedAtFixedClock() } };
    }
    if (exchange.path === '/countries') {
      return { body: [{ id: 1 }] };
    }
    if (exchange.path === '/users/dashboard') {
      return { body: { 'hydra:member': [{ clients_30: clientSeries(lastDay) }] } };
    }
    return { status: 404, body: {} };
  });
  try {
    const webUrl = absent === 'legacy-web' ? await closedAddress() : web.url;
    return await runCommand(process.execPath, [SMOKE], ROOT, {
      PATH: process.env.PATH,
      SWARMLOOP_SERVICES_URL: services.url,
      PARITY_URL: webUrl,
    });
  } finally {
    await services.close();
    await web.close();
  }
}

describe('the smoke check against the services', () => {
  it(
    'passes when all four services answer',
    async () => {
      const result = await runSmoke({});
      expect(result.code, result.output).toBe(0);
    },
    SLOW_TIMEOUT_MS,
  );

  it.each(['legacy-web', 'legacy-db', 'legacy-php', 'legacy-mail'] as const)(
    'fails naming %s when it is absent',
    async (service) => {
      const result = await runSmoke({ absent: service });
      expect(result.code).not.toBe(0);
      expect(result.output).toContain(`(${service})`);
    },
    SLOW_TIMEOUT_MS,
  );

  it(
    'fails naming legacy-mail when the command succeeds but no mail arrives',
    async () => {
      const result = await runSmoke({ mailArrives: false });
      expect(result.code).not.toBe(0);
      expect(result.output).toContain('(legacy-mail)');
    },
    SLOW_TIMEOUT_MS,
  );

  it(
    'fails naming the statistics step when the last day is not the clock day',
    async () => {
      const result = await runSmoke({ lastDay: '2026-12-28' });
      expect(result.code).not.toBe(0);
      expect(result.output).toContain('check the last day of the statistics (legacy-db)');
      expect(result.output).toContain('2026-12-28');
    },
    SLOW_TIMEOUT_MS,
  );

  it(
    'fails naming legacy-mail when a timed-out command does not answer 124',
    async () => {
      const result = await runSmoke({ sleepAnswer: { exitCode: 0, timedOut: false } });
      expect(result.code).not.toBe(0);
      expect(result.output).toContain('(legacy-mail)');
      expect(result.output).toContain('not 124');
    },
    SLOW_TIMEOUT_MS,
  );

  it(
    'fails naming legacy-mail when the timed-out command leaves its service as it was',
    async () => {
      const result = await runSmoke({ restarts: false });
      expect(result.code).not.toBe(0);
      expect(result.output).toContain('(legacy-mail)');
      expect(result.output).toContain('was not restarted');
    },
    SLOW_TIMEOUT_MS,
  );
});
