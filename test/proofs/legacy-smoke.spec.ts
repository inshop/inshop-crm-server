import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import { runCommand } from '../support/command.js';
import { type Exchange, startFake } from '../support/legacy.js';

// The smoke check runs as a child process against fakes of the services call and of legacy-web.
// A fake answers the services as the old API's services would, and a service named absent answers
// an error, as a service that is not running does.
const ROOT = resolve(import.meta.dirname, '../..');
const SMOKE = resolve(ROOT, 'scripts/checks/legacy-smoke.mjs');
const ISSUED_AT = Date.UTC(2026, 0, 15, 12) / 1000; // the fixed clock of the legacy services
const SLOW_TIMEOUT_MS = 60_000;

type Absent = 'legacy-db' | 'legacy-php' | 'legacy-mail' | 'legacy-web';

interface World {
  absent?: Absent;
  mailArrives?: boolean;
}

// A token whose iat claim is the fixed clock's time. The smoke reads the claim and checks no signature.
function tokenIssuedAtFixedClock(): string {
  const encode = (value: unknown) => Buffer.from(JSON.stringify(value)).toString('base64url');
  return [encode({ alg: 'RS256', typ: 'JWT' }), encode({ iat: ISSUED_AT }), 'signature'].join('.');
}

// An address that answers nothing: a fake that was started and closed.
async function closedAddress(): Promise<string> {
  const fake = await startFake(() => ({}));
  await fake.close();
  return fake.url;
}

async function runSmoke(world: World): Promise<{ code: number; output: string }> {
  const { absent, mailArrives = true } = world;
  let sentTo = '';
  const services = await startFake(({ body }: Exchange) => {
    const { service, args } = body as { service: string; args: string[] };
    if (service === absent) {
      return { status: 500, body: { error: `${service} is not running` } };
    }
    if (service === 'legacy-php' && args.includes('mailer:test')) {
      sentTo = args[3];
    }
    const messages = mailArrives ? [{ To: [{ Address: sentTo }] }] : [];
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
});
