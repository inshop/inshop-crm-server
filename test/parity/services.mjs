import { spawn } from 'node:child_process';
import { resolve } from 'node:path';
import { servicesUrl } from './settings.mjs';

// Runs a command in a legacy service, with no shell, and returns its output and exit code.
// In a run it goes through the services call; in CI, which has none, through docker compose
// from the repository root.
const ROOT = resolve(import.meta.dirname, '../..');
const DEFAULT_TIMEOUT_MS = 60000;
const TIMED_OUT = 124;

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
      const exitCode = timedOut ? TIMED_OUT : (code ?? 1);
      done({ stdout, stderr, exitCode, timedOut });
    });
    // The write fails when the command exits before it reads its input; close reports that exit.
    child.stdin.on('error', () => undefined);
    child.stdin.end(input ?? '');
  });
}
