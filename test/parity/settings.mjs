// The one reader of the environment of the parity harness. The other harness files take
// their settings from here.
const TARGETS = ['legacy', 'new'];

// The target the suite runs against: legacy by default, or new.
/**
 * @param {NodeJS.ProcessEnv} [env]
 * @returns {string}
 */
export function targetOf(env = process.env) {
  const target = env.PARITY_TARGET || 'legacy';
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
