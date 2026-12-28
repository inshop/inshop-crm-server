// The environment a child parity run inherits: this run's own variables are left out, because the
// child run sets its own, as a proof's fake services and coverage folder need.
const PARITY_VARIABLE = /^(VITEST|PARITY_)|^(GITHUB_SHA|SWARMLOOP_SERVICES_URL)$/;

export function inheritedEnvironment(): NodeJS.ProcessEnv {
  return Object.fromEntries(
    Object.entries(process.env).filter(([key]) => !PARITY_VARIABLE.test(key)),
  );
}
