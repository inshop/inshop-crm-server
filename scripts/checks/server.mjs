import { spawn } from 'node:child_process';
import { createServer } from 'node:net';

// Time limits of the checks, in milliseconds. A server that does not answer or stop
// in time fails its check; the limits are never raised to make a run pass.
const ANSWER_LIMIT_MS = 30000;
const EXIT_LIMIT_MS = 15000;
const POLL_MS = 200;
// The most characters of a server's error output that a problem line shows.
const CUT_CHARS = 2000;

// The settings a server needs to reach a throwaway cluster, as a user sets them.
export function databaseEnv(cluster) {
  return {
    DATABASE_HOST: cluster.host,
    DATABASE_PORT: String(cluster.port),
    DATABASE_USER: cluster.user,
    DATABASE_NAME: cluster.database,
    NODE_ENV: 'production',
  };
}

// Starts the server entry as a separate process, with a clean environment and a free
// port. The settings in env are given after the port, so they may set their own.
export async function startServer(entry, env) {
  const port = await freePort();
  const child = spawn(process.execPath, [entry], {
    env: { PATH: process.env.PATH ?? '', PORT: String(port), ...env },
    stdio: ['ignore', 'pipe', 'pipe'],
  });
  const output = { stdout: '', stderr: '' };
  child.stdout.on('data', (chunk) => {
    output.stdout += chunk;
  });
  child.stderr.on('data', (chunk) => {
    output.stderr += chunk;
  });
  // Resolves on close, when all the output of the child has arrived.
  const exited = new Promise((resolve) => {
    child.on('close', (code, signal) => resolve({ code, signal }));
  });
  return { child, port, base: `http://127.0.0.1:${port}`, output, exited };
}

// Starts the server entry and waits for its answer, within one time limit for all its
// attempts. A port taken between choosing it and listening starts it again on another
// port. Returns { server, answer }, or { server, problem } when there is no answer.
export async function startAnswering(entry, env) {
  const deadline = Date.now() + ANSWER_LIMIT_MS;
  // The line of the last attempt that ended by itself, kept when a later attempt is cut off.
  let endedLine;
  for (;;) {
    const server = await startServer(entry, env);
    const answer = await waitForAnswer(server, deadline);
    if (answer !== undefined) {
      return { server, answer };
    }
    if (!hasEnded(server.child)) {
      await stopServer(server);
      return { server, problem: endedLine ?? 'the server does not answer' };
    }
    const exit = await server.exited;
    endedLine = endedProblem(entry, exit, server.output);
    if (Date.now() < deadline && portTaken(server.output)) {
      continue;
    }
    return { server, problem: endedLine };
  }
}

// Sends SIGTERM and waits for the exit. The stop is clean when the process ends with
// code 0 or by SIGTERM in time; otherwise it is killed and the stop is not clean.
export async function stopServer(server) {
  server.child.kill('SIGTERM');
  const exit = await waitFor(server.exited, EXIT_LIMIT_MS);
  if (exit === undefined) {
    server.child.kill('SIGKILL');
    await server.exited;
    return false;
  }
  return exit.code === 0 || exit.signal === 'SIGTERM';
}

// Resolves with the value of the promise, or undefined when the limit runs out first.
export async function waitFor(promise, limitMs) {
  let timer;
  const limit = new Promise((resolve) => {
    timer = setTimeout(() => resolve(undefined), limitMs);
  });
  const value = await Promise.race([promise, limit]);
  clearTimeout(timer);
  return value;
}

export function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

// Polls the health path until it answers, the child ends or the deadline passes. A pending
// request is aborted when the child ends or at the deadline. Once an answer arrives nothing
// aborts it, so its body can still be read.
async function waitForAnswer(server, deadline) {
  const controller = new AbortController();
  let waiting = true;
  const timer = setTimeout(() => controller.abort(), Math.max(0, deadline - Date.now()));
  server.exited.then(() => {
    if (waiting) {
      controller.abort();
    }
  });
  try {
    while (!controller.signal.aborted) {
      try {
        return await fetch(`${server.base}/health`, { signal: controller.signal });
      } catch {
        await sleep(POLL_MS);
      }
    }
    return undefined;
  } finally {
    waiting = false;
    clearTimeout(timer);
  }
}

function hasEnded(child) {
  return child.exitCode !== null || child.signalCode !== null;
}

function portTaken(output) {
  return (output.stdout + output.stderr).includes('EADDRINUSE');
}

function endedProblem(entry, exit, output) {
  const how = exit.signal === null ? `exit code ${exit.code}` : `signal ${exit.signal}`;
  return `the server does not answer: it ended with ${how}; error output: ${errorEnd(entry, output)}`;
}

// The end of the error output: stderr and the stdout lines of level error or fatal, or
// the end of stdout when those are empty. A text longer than CUT_CHARS keeps its last part
// and says so, with the command that shows all of it.
function errorEnd(entry, output) {
  const errors = output.stdout.split('\n').filter((line) => /"level":"(error|fatal)"/.test(line));
  const text = [output.stderr, ...errors].join('\n').trim() || output.stdout.trim();
  if (text.length === 0) {
    return 'none';
  }
  if (text.length <= CUT_CHARS) {
    return text;
  }
  return `${text.slice(-CUT_CHARS)}\n(cut to the last ${CUT_CHARS} characters; run node ${entry} with the check's settings to see all of it)`;
}

function freePort() {
  return new Promise((resolve, reject) => {
    const probe = createServer();
    probe.on('error', reject);
    probe.listen(0, '127.0.0.1', () => {
      const address = probe.address();
      const port = typeof address === 'object' && address !== null ? address.port : 0;
      probe.close(() => resolve(port));
    });
  });
}
