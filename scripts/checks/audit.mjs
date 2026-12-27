import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
import { finish, runIfMain } from './cli.mjs';

const run = promisify(execFile);
const BLOCKING_SEVERITIES = new Set(['high', 'critical']);

// Returns the problems of an npm audit report. A high or critical hole that has a
// fixed version fails the check, and so does a report that npm did not give.
export function auditProblems(output) {
  let report;
  try {
    report = JSON.parse(output);
  } catch {
    return ['npm audit gave no report'];
  }
  if (!isRecord(report) || !isRecord(report.vulnerabilities)) {
    return ['npm audit gave no answer'];
  }
  return Object.entries(report.vulnerabilities).flatMap(([name, hole]) => {
    const blocking = isRecord(hole) && BLOCKING_SEVERITIES.has(hole.severity) && hole.fixAvailable;
    return blocking ? [`${name} has a ${hole.severity} hole with a fixed version`] : [];
  });
}

// npm audit exits with an error when it finds holes, so its output is read whatever the code.
async function auditOutput() {
  try {
    const { stdout } = await run('npm', ['audit', '--json']);
    return stdout;
  } catch (error) {
    return error.stdout ?? '';
  }
}

function isRecord(value) {
  return typeof value === 'object' && value !== null;
}

runIfMain(import.meta.url, async () => {
  finish('audit', auditProblems(await auditOutput()));
});
