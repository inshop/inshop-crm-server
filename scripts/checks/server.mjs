import { spawn } from 'node:child_process';
import { createServer } from 'node:net';

// Time limits of the checks, in milliseconds. A server that does not answer or stop
// in time fails its check; the limits are never raised to make a run pass.
const ANSWER_LIMIT_MS = 30000;
const EXIT_LIMIT_MS = 15000;
const POLL_MS = 200;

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
  const exited = new Promise((resolve) => {
    child.on('exit', (code, signal) => resolve({ code, signal }));
  });
  return { child, port, base: `http://127.0.0.1:${port}`, output, exited };
}

// Waits until the health path answers, and returns that answer, or undefined when it
// does not answer in time.
export async function waitForAnswer(server) {
  const deadline = Date.now() + ANSWER_LIMIT_MS;
  while (Date.now() < deadline) {
    try {
      return await fetch(`${server.base}/health`);
    } catch {
      await sleep(POLL_MS);
    }
  }
  return undefined;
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
