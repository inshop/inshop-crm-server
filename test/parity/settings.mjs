import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';

// The one reader of the environment of the parity harness. The other harness files take
// their settings from here.
const ROOT = resolve(import.meta.dirname, '../..');
const TARGETS = ['legacy', 'new'];
const MARKER = 'target';
export const SUITE = import.meta.dirname;
const PINS = resolve(ROOT, 'legacy-pins.json');
// The pins file, read once per process.
let pinned;
const COVERAGE = resolve(ROOT, 'docs/parity');
const REPORT = resolve(ROOT, 'coverage/parity-report');

// The target that the marker file beside the spec sets, or undefined when there is none.
let markerTarget;

// The areas of the suite: each folder under test/parity that holds a target marker, by name.
/** @returns {string[]} */
export function suiteAreas() {
  return readdirSync(SUITE, { withFileTypes: true })
    .filter((entry) => entry.isDirectory() && existsSync(join(SUITE, entry.name, MARKER)))
    .map((entry) => entry.name)
    .sort();
}

// Reads the marker file `target` beside a spec file, which sets the target of the spec's area. A
// value other than legacy or new is refused, and a folder with no marker leaves the target to
// PARITY_TARGET, or to legacy.
/** @param {string} specPath */
export function applyMarker(specPath) {
  const file = join(dirname(specPath), MARKER);
  if (!existsSync(file)) {
    markerTarget = undefined;
    return;
  }
  const value = readFileSync(file, 'utf8').trim();
  if (!TARGETS.includes(value)) {
    throw new Error(`${file} must hold legacy or new, not ${value}`);
  }
  markerTarget = value;
}

// The target the suite runs against: PARITY_TARGET, else the marker of the area, else legacy.
/**
 * @param {NodeJS.ProcessEnv} [env]
 * @returns {string}
 */
export function targetOf(env = process.env) {
  const target = env.PARITY_TARGET || markerTarget || 'legacy';
  if (!TARGETS.includes(target)) {
    throw new Error(`PARITY_TARGET must be legacy or new, not ${target}`);
  }
  return target;
}

// The address the target answers at; PARITY_URL overrides it. Inside a run the legacy target
// is legacy-web, and in CI it is the port that compose publishes. The new target has no
// service yet, so it needs PARITY_URL.
export function baseUrl(env = process.env) {
  const target = targetOf(env);
  if (env.PARITY_URL) {
    return env.PARITY_URL;
  }
  if (target === 'new') {
    throw new Error('PARITY_TARGET=new needs PARITY_URL: the new server has no service yet');
  }
  return env.SWARMLOOP_SERVICES_URL ? 'http://legacy-web' : 'http://127.0.0.1:8080';
}

// The services call of a run, or undefined in CI, which has none.
export function servicesUrl(env = process.env) {
  return env.SWARMLOOP_SERVICES_URL || undefined;
}

// Record mode writes the records of the legacy target: PARITY_RECORD=1.
/**
 * @param {NodeJS.ProcessEnv} [env]
 * @returns {boolean}
 */
export function recordMode(env = process.env) {
  return env.PARITY_RECORD === '1';
}

// The folder of the coverage files: docs/parity/ unless PARITY_COVERAGE names another.
/**
 * @param {NodeJS.ProcessEnv} [env]
 * @returns {string}
 */
export function coverageFolder(env = process.env) {
  return env.PARITY_COVERAGE || COVERAGE;
}

// The folder of the parity report: PARITY_REPORT_DIR when it is set (the proofs use it), else the
// default folder, which git ignores and a check keeps as its artifacts.
/**
 * @param {NodeJS.ProcessEnv} [env]
 * @returns {string}
 */
export function reportFolder(env = process.env) {
  return env.PARITY_REPORT_DIR ? resolve(env.PARITY_REPORT_DIR) : REPORT;
}

// The commit of each side: the old API's pinned commit, and the commit under test of the new
// side (GITHUB_SHA in CI), or unknown.
/**
 * @param {NodeJS.ProcessEnv} [env]
 * @returns {{ legacy: string, new: string }}
 */
export function commits(env = process.env) {
  pinned ??= JSON.parse(readFileSync(PINS, 'utf8'));
  return { legacy: pinned['inshop-crm-api'].commit, new: env.GITHUB_SHA || 'unknown' };
}
