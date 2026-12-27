import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
import { finish, runIfMain } from './cli.mjs';

const run = promisify(execFile);
const BLOCKING_SEVERITIES = new Set(['high', 'critical']);

// Returns the problems of an npm audit report. A high or critical hole that has a
// fixed version fails the check, and so does a report that npm did not give, which
// names npm's own error. Runs in CI only: the checks step of a run has no network.
export function auditProblems(output, stderr = '') {
  let report;
  try {
    report = JSON.parse(output);
  } catch {
    return [noReport('npm audit gave no report', undefined, stderr)];
  }
  if (!isRecord(report) || !isRecord(report.vulnerabilities)) {
    return [noReport('npm audit gave no answer', report, stderr)];
  }
  return Object.entries(report.vulnerabilities).flatMap(([name, hole]) => {
    const blocking = isRecord(hole) && BLOCKING_SEVERITIES.has(hole.severity) && hole.fixAvailable;
    return blocking ? [`${name} has a ${hole.severity} hole with a fixed version`] : [];
  });
}

// npm audit exits with an error when it finds holes, so its output is read whatever the code.
async function auditOutput() {
  try {
    const { stdout, stderr } = await run('npm', ['audit', '--json']);
    return { stdout, stderr };
  } catch (error) {
    return { stdout: error.stdout ?? '', stderr: error.stderr ?? '' };
  }
}

// npm's own error: the message or the error summary of its answer, else its error output.
function npmError(report, stderr) {
  if (isRecord(report) && typeof report.message === 'string') {
    return report.message;
  }
  if (isRecord(report) && isRecord(report.error) && typeof report.error.summary === 'string') {
    return report.error.summary;
  }
  return stderr.trim();
}

function noReport(problem, report, stderr) {
  const error = npmError(report, stderr);
  return error === '' ? problem : `${problem}: ${error}`;
}

function isRecord(value) {
  return typeof value === 'object' && value !== null;
}

runIfMain(import.meta.url, async () => {
  const { stdout, stderr } = await auditOutput();
  finish('audit', auditProblems(stdout, stderr));
});
