import { randomBytes } from 'node:crypto';
import { clockNow } from '../../test/parity/clock.mjs';
import { send } from '../../test/parity/http.mjs';
import { runIn } from '../../test/parity/services.mjs';
import { restoreSnapshot } from '../../test/parity/snapshot.mjs';
import { finish, runIfMain } from './cli.mjs';
import { sleep } from './server.mjs';

// The smoke check of the legacy services: from the snapshot, each part of the old API answers.
// It runs the steps in order and stops at the first that fails, reporting that step and the
// service it reaches.
const MAIL_POLLS = 5;
const MAIL_POLL_MS = 1000;
const MAILPIT_MESSAGES = 'http://127.0.0.1:8025/api/v1/messages';

async function smokeProblems() {
  const state = {};
  for (const step of stepsOf(state)) {
    try {
      await step.run();
    } catch (error) {
      return [`${step.name} (${step.service}): ${error.message}`];
    }
  }
  return [];
}

function stepsOf(state) {
  return [
    { name: 'restore the snapshot', service: 'legacy-db', run: restoreSnapshot },
    {
      name: 'sign in as demo',
      service: 'legacy-web',
      run: async () => {
        state.token = await signIn();
      },
    },
    {
      name: 'check the day of the token',
      service: 'legacy-php',
      run: () => {
        ensure(
          sameUtcDay(issuedAt(state.token), clockNow()),
          'the token was not issued on the clock day',
        );
      },
    },
    { name: 'read a list', service: 'legacy-web', run: () => readList(state.token) },
    {
      name: 'send a mail from a command',
      service: 'legacy-php',
      run: async () => {
        state.address = `smoke-${randomBytes(6).toString('hex')}@example.test`;
        await sendMail(state.address);
      },
    },
    {
      name: 'find the mail in Mailpit',
      service: 'legacy-mail',
      run: () => waitForMail(state.address),
    },
  ];
}

async function signIn() {
  const answer = await send('/login', {
    method: 'POST',
    body: { username: 'demo', password: 'demo' },
  });
  ensure(answer.status === 200, `POST /login answered ${String(answer.status)}`);
  const token = answer.body?.token;
  ensure(typeof token === 'string' && token !== '', 'the answer holds no token');
  return token;
}

// The time a token was issued, from its iat claim. The signature is the server's to check.
function issuedAt(token) {
  const payload = JSON.parse(Buffer.from(token.split('.')[1] ?? '', 'base64url').toString('utf8'));
  return new Date(payload.iat * 1000);
}

function sameUtcDay(first, second) {
  return first.toISOString().slice(0, 10) === second.toISOString().slice(0, 10);
}

async function readList(token) {
  const answer = await send('/countries', { token });
  ensure(answer.status === 200, `GET /countries answered ${String(answer.status)}`);
  // Without an Accept header the old API answers JSON-LD, a list under hydra:member.
  const items = Array.isArray(answer.body) ? answer.body : answer.body?.['hydra:member'];
  ensure(Array.isArray(items) && items.length > 0, 'the list has no item');
}

async function sendMail(address) {
  const result = await runIn('legacy-php', [
    'php',
    'bin/console',
    'mailer:test',
    address,
    `--from=${address}`,
  ]);
  ensure(result.exitCode === 0, `the command exited ${String(result.exitCode)}: ${result.stderr}`);
}

async function waitForMail(address) {
  for (let poll = 1; poll <= MAIL_POLLS; poll += 1) {
    const result = await runIn('legacy-mail', ['wget', '-qO-', MAILPIT_MESSAGES]);
    ensure(result.exitCode === 0, `wget exited ${String(result.exitCode)}: ${result.stderr}`);
    if (recipientsOf(result.stdout).includes(address)) {
      return;
    }
    await sleep(MAIL_POLL_MS);
  }
  throw new Error(`no mail to ${address} after ${String(MAIL_POLLS)} polls`);
}

// The addresses that the messages of a Mailpit list are sent to.
function recipientsOf(text) {
  const { messages = [] } = JSON.parse(text);
  return messages.flatMap((message) => (message.To ?? []).map((to) => to.Address));
}

function ensure(condition, message) {
  if (!condition) {
    throw new Error(message);
  }
}

runIfMain(import.meta.url, async () => {
  finish('legacy-smoke', await smokeProblems());
});
