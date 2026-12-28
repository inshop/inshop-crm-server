import { resolve } from 'node:path';
import { startPostgres } from '../../test/support/postgres.ts';
import { finish, runIfMain } from './cli.mjs';
import { databaseEnv, startAnswering, stopServer } from './server.mjs';

const ROOT = resolve(import.meta.dirname, '../..');
const SECRET = 'errors-check-secret-4d2e';
const UNKNOWN_PATH = '/errors-check-missing-path';

// Calls an unknown path and a health whose database has stopped, and refuses an answer
// or a log line with a stack, a query or the password, an answer with the path, or an
// answer without the request id.
export async function checkErrors(entry) {
  const cluster = await startPostgres();
  const problems = [];
  let server;
  try {
    const started = await startAnswering(entry, {
      ...databaseEnv(cluster),
      DATABASE_PASSWORD: SECRET,
    });
    server = started.server;
    if (started.problem !== undefined) {
      return [started.problem];
    }
    const unknown = await fetch(`${server.base}${UNKNOWN_PATH}`);
    problems.push(...(await refusalProblems('an unknown path', unknown, UNKNOWN_PATH)));

    await cluster.stop();
    const down = await fetch(`${server.base}/health`);
    if (down.status !== 503) {
      problems.push(`health answers ${down.status} with the database stopped, not 503`);
    }
    problems.push(...(await refusalProblems('health with the database stopped', down)));
    problems.push(...logProblems(server.output.stdout));
  } finally {
    if (server !== undefined) {
      await stopServer(server);
    }
    await cluster.stop().catch(() => undefined);
  }
  return problems;
}

async function refusalProblems(label, answer, path) {
  const text = await answer.text();
  const problems = answerProblems(text).map((problem) => `${label}: ${problem}`);
  if (path !== undefined && text.includes(path)) {
    problems.push(`${label}: the answer has the path`);
  }
  const requestId = answer.headers.get('x-request-id');
  if (requestId === null || !text.includes(requestId)) {
    problems.push(`${label}: the answer has no request id`);
  }
  return problems;
}

function answerProblems(text) {
  return [
    ...(STACK.test(text) ? ['the answer has a stack'] : []),
    ...(QUERY.test(text) ? ['the answer has a query'] : []),
    ...(text.includes(SECRET) ? ['the answer has the password'] : []),
  ];
}

function logProblems(stdout) {
  return [
    ...(STACK.test(stdout) ? ['a log line has a stack'] : []),
    ...(QUERY.test(stdout) ? ['a log line has a query'] : []),
    ...(stdout.includes(SECRET) ? ['a log line has the password'] : []),
  ];
}

// A stack line of a JavaScript error, and a SQL statement.
const STACK = /\n\s+at\s|\bError: |\.(?:[cm]?js|ts):\d+/;
const QUERY = /\b(?:SELECT|INSERT|UPDATE|DELETE)\s+\w|\bquery\b/i;

runIfMain(import.meta.url, async () => {
  const [entry = resolve(ROOT, 'dist/main.js')] = process.argv.slice(2);
  finish('errors', await checkErrors(entry));
});
