import { execFile, spawn } from 'node:child_process';
import { resolve } from 'node:path';
import { promisify } from 'node:util';
import { servicesUrl } from './settings.mjs';

// Runs a command in a legacy service, with no shell, and returns its output and exit code.
// In a run it goes through the services call; in CI, which has none, through docker compose
// from the repository root. In CI a command that runs out of its time restarts its service
// before it answers with exit code 124.
const ROOT = resolve(import.meta.dirname, '../..');
const DEFAULT_TIMEOUT_MS = 60000;
const TIMED_OUT = 124;
const execFileAsync = promisify(execFile);

/**
 * @param {string} service
 * @param {string[]} args
 * @param {{ input?: string, timeoutMs?: number }} [options]
 * @returns {Promise<{ stdout: string, stderr: string, exitCode: number, timedOut: boolean }>}
 */
export async function runIn(service, args, { input, timeoutMs = DEFAULT_TIMEOUT_MS } = {}) {
  const url = servicesUrl();
  if (url === undefined) {
    return runWithCompose(service, args, input, timeoutMs);
  }
  return runThroughCall(url, { service, args, input, timeoutMs });
}

async function runThroughCall(url, request) {
  const response = await fetch(`${url}/exec`, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify(request),
  });
  if (!response.ok) {
    throw new Error(`the services call answered ${String(response.status)} for ${request.service}`);
  }
  return response.json();
}

function runWithCompose(service, args, input, timeoutMs) {
  return new Promise((done, fail) => {
    const child = spawn(
      'docker',
      ['compose', '--profile', 'legacy', 'exec', '-T', service, ...args],
      { cwd: ROOT },
    );
    let stdout = '';
    let stderr = '';
    let timedOut = false;
    child.stdout.setEncoding('utf8');
    child.stderr.setEncoding('utf8');
    child.stdout.on('data', (chunk) => {
      stdout += chunk;
    });
    child.stderr.on('data', (chunk) => {
      stderr += chunk;
    });
    const timer = setTimeout(() => {
      timedOut = true;
      child.kill('SIGKILL');
    }, timeoutMs);
    child.on('error', (error) => {
      clearTimeout(timer);
      fail(error);
    });
    child.on('close', (code) => {
      clearTimeout(timer);
      if (!timedOut) {
        done({ stdout, stderr, exitCode: code ?? 1, timedOut });
        return;
      }
      restart(service).then(() => done({ stdout, stderr, exitCode: TIMED_OUT, timedOut }), fail);
    });
    // The write fails when the command exits before it reads its input; close reports that exit.
    child.stdin.on('error', () => undefined);
    child.stdin.end(input ?? '');
  });
}

// A failed restart rejects with its error, whose message carries the restart's error output.
function restart(service) {
  return execFileAsync('docker', ['compose', '--profile', 'legacy', 'restart', service], {
    cwd: ROOT,
  });
}
