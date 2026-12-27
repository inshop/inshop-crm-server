import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { startPostgres } from '../../test/support/postgres.ts';
import { finish, runIfMain } from './cli.mjs';
import { databaseEnv, sleep, startServer, stopServer, waitFor, waitForAnswer } from './server.mjs';

const ROOT = resolve(import.meta.dirname, '../..');
const LOG_LIMIT_MS = 5000;
const LOG_POLL_MS = 100;
const BAD_START_LIMIT_MS = 20000;

// Starts the server as a user would and checks that it answers. Takes the entry
// to start and the Dockerfile to read, so a proof can point it at a fixture.
export async function checkSmoke(entry, dockerfile) {
  const problems = checkDockerfile(readFileSync(dockerfile, 'utf8'));
  const cluster = await startPostgres();
  try {
    problems.push(...(await checkRunning(entry, cluster)));
  } finally {
    await cluster.stop();
  }
  return problems;
}

// The image must run as a user that is not root: the last USER it sets.
export function checkDockerfile(text) {
  const users = [...text.matchAll(/^USER\s+(\S+)/gm)].map((match) => match[1]);
  const last = users.at(-1);
  return last === undefined || last === 'root' || last === '0'
    ? ['the Dockerfile does not set a non-root USER']
    : [];
}

async function checkRunning(entry, cluster) {
  const server = await startServer(entry, databaseEnv(cluster));
  const answer = await waitForAnswer(server);
  if (answer === undefined) {
    await stopServer(server);
    return ['the server does not answer'];
  }
  const problems = await checkHealth(server, answer);
  problems.push(...(await checkDebugOff(server)));
  if (!(await stopServer(server))) {
    problems.push('the server does not stop on SIGTERM with code 0 or SIGTERM in its time limit');
  }
  problems.push(...(await checkBadSettings(entry, cluster)));
  return problems;
}

async function checkHealth(server, answer) {
  if (answer.status !== 200) {
    return [`health answers ${answer.status}, not 200`];
  }
  const problems = [];
  if ((await answer.text()) !== '{"status":"ok"}') {
    problems.push('health does not answer exactly {"status":"ok"}');
  }
  const requestId = answer.headers.get('x-request-id');
  if (requestId === null) {
    return [...problems, 'the answer has no x-request-id header'];
  }
  if (!(await waitUntilLogged(server, requestId))) {
    return [...problems, 'no log line carries the request id'];
  }
  const lines = server.output.stdout.split('\n').filter((line) => line.length > 0);
  if (lines.some((line) => !isJson(line))) {
    problems.push('a log line is not JSON');
  }
  return problems;
}

async function checkDebugOff(server) {
  const debug = /"level":"(debug|verbose)"/.test(server.output.stdout);
  return debug ? ['debug logs are written in production'] : [];
}

// A bad setting stops the start: the server exits with code 1, and every line it writes
// is JSON with no stack. The setting is named, and its value is never printed.
async function checkBadSettings(entry, cluster) {
  const bad = await startServer(entry, { ...databaseEnv(cluster), PORT: 'not-a-port-7777' });
  const exit = await waitFor(bad.exited, BAD_START_LIMIT_MS);
  if (exit === undefined) {
    await stopServer(bad);
    return ['a bad PORT does not stop the start'];
  }
  const text = bad.output.stdout + bad.output.stderr;
  const lines = text.split('\n').filter((line) => line.length > 0);
  const problems = [];
  if (exit.code !== 1) {
    problems.push('a bad PORT does not end with exit code 1');
  }
  if (lines.some((line) => !isJson(line))) {
    problems.push('a bad PORT start writes a line that is not JSON');
  }
  if (lines.some((line) => /"stack"\s*:/.test(line))) {
    problems.push('a bad PORT start writes a stack');
  }
  if (!text.includes('PORT')) {
    problems.push('a bad PORT is not named in the error');
  }
  if (text.includes('not-a-port-7777')) {
    problems.push('a bad PORT prints its value');
  }
  return problems;
}

// Waits until a log line carries the request id, for a time limit.
async function waitUntilLogged(server, requestId) {
  const deadline = Date.now() + LOG_LIMIT_MS;
  while (Date.now() < deadline) {
    if (server.output.stdout.includes(requestId)) {
      return true;
    }
    await sleep(LOG_POLL_MS);
  }
  return false;
}

function isJson(line) {
  try {
    JSON.parse(line);
    return true;
  } catch {
    return false;
  }
}

runIfMain(import.meta.url, async () => {
  const [entry = resolve(ROOT, 'dist/main.js'), dockerfile = resolve(ROOT, 'Dockerfile')] =
    process.argv.slice(2);
  finish('smoke', await checkSmoke(entry, dockerfile));
});
