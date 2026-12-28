import { randomBytes } from 'node:crypto';
import { clockNow } from '../../test/parity/clock.mjs';
import { listMail } from '../../test/parity/harness/mail.mjs';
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
const ANSWER_LIMIT_MS = 30000;
const TIMED_OUT = 124;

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
    {
      name: 'check the last day of the statistics',
      service: 'legacy-db',
      run: () => checkStatistics(state.token),
    },
    {
      name: 'time out a command and restart its service',
      service: 'legacy-mail',
      run: timeOutAndRestart,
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
    const messages = await listMail();
    if (messages.some((message) => message.recipients.includes(address))) {
      return;
    }
    await sleep(MAIL_POLL_MS);
  }
  throw new Error(`no mail to ${address} after ${String(MAIL_POLLS)} polls`);
}

// The dashboard counts the last 30 days from the database's current date, so the last day of its
// clients series is the clock day. The day is compared as the answer gives it.
async function checkStatistics(token) {
  const answer = await send('/users/dashboard', { token });
  ensure(answer.status === 200, `GET /users/dashboard answered ${String(answer.status)}`);
  const series = answer.body?.['hydra:member']?.[0]?.clients_30;
  ensure(Array.isArray(series) && series.length > 0, 'the statistics hold no clients_30 series');
  const lastDay = series.at(-1)?.name;
  const clockDay = clockNow().toISOString().slice(0, 10);
  ensure(
    lastDay === clockDay,
    `the last day of clients_30 is ${String(lastDay)}, not the clock day ${clockDay}`,
  );
}

// The sleep outlasts the limit, so the answer comes at the limit with exit code 124, and the
// service has restarted: the start time of its first process changes.
async function timeOutAndRestart() {
  const before = await startTimeOfFirstProcess();
  const started = performance.now();
  const result = await runIn('legacy-mail', ['sleep', '60'], { timeoutMs: 2000 });
  const elapsed = performance.now() - started;
  ensure(result.exitCode === TIMED_OUT, `the command exited ${String(result.exitCode)}, not 124`);
  ensure(result.timedOut === true, 'the answer does not say that the command timed out');
  ensure(
    elapsed < ANSWER_LIMIT_MS,
    `the answer took ${String(Math.round(elapsed))} ms, not under ${String(ANSWER_LIMIT_MS)} ms`,
  );
  const after = await startTimeOfFirstProcess();
  ensure(
    after !== before,
    'the service was not restarted: its first process started at the same time',
  );
}

// The start time is field 22 of the stat line of process 1. The command name in field 2 is in
// brackets and may hold spaces, so the fields are counted from after its closing bracket.
async function startTimeOfFirstProcess() {
  const result = await runIn('legacy-mail', ['cat', '/proc/1/stat']);
  ensure(
    result.exitCode === 0,
    `cat /proc/1/stat exited ${String(result.exitCode)}: ${result.stderr}`,
  );
  const fields = result.stdout
    .slice(result.stdout.lastIndexOf(')') + 2)
    .trim()
    .split(' ');
  return fields[19];
}

function ensure(condition, message) {
  if (!condition) {
    throw new Error(message);
  }
}

runIfMain(import.meta.url, async () => {
  finish('legacy-smoke', await smokeProblems());
});
