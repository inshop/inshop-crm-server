import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';

// The old API is pinned in legacy-pins.json. The default build source of compose.yaml, the
// checkout of the CI legacy job and the fetch of Dockerfile.php-fpm must name the same
// repository and commit as the pin. It also guards the `code` path of legacy-php in
// .swarmloop.json: a run's copy of the code must not cover the old API's directories.
const ROOT = resolve(import.meta.dirname, '../..');
const REPOSITORY = 'inshop-crm-api';

const pins = JSON.parse(readFileSync(resolve(ROOT, 'legacy-pins.json'), 'utf8')) as Record<
  string,
  { address: string; commit: string }
>;
const pin = pins[REPOSITORY];

const compose = readFileSync(resolve(ROOT, 'compose.yaml'), 'utf8');
const ci = readFileSync(resolve(ROOT, '.github/workflows/ci.yml'), 'utf8');
const dockerfile = readFileSync(resolve(ROOT, 'test/parity/legacy/Dockerfile.php-fpm'), 'utf8');
const swarmloop = JSON.parse(readFileSync(resolve(ROOT, '.swarmloop.json'), 'utf8')) as {
  services: { use: { 'legacy-php'?: { code?: string } } };
};
const legacyPhpCode = swarmloop.services.use['legacy-php']?.code;

// The old API's files sit in the directory the Dockerfile copies them to, and the image keeps
// its dependencies and start script in two others. Compose mounts the clock file at
// /swarmloop/clock, where legacy-php reads the time, so no run's code may cover that either.
const oldCodeDir = /^COPY --from=legacy \. (\S+)\s*$/m.exec(dockerfile)?.[1];
if (oldCodeDir === undefined) {
  throw new Error('Dockerfile.php-fpm has no `COPY --from=legacy . <dir>` line');
}
const GUARDED_DIRS = [oldCodeDir, '/opt/legacy', '/opt/legacy-deps', '/swarmloop/clock'];

// A path with a trailing slash, so that startsWith compares whole path segments.
function segments(path: string): string {
  return resolve(path).replace(/\/?$/, '/');
}

// Whether a path is one of the guarded directories, a parent of one or inside one.
function covers(path: string | undefined): boolean {
  if (path === undefined) return false;
  const given = segments(path);
  return GUARDED_DIRS.some((dir) => {
    const old = segments(dir);
    return given.startsWith(old) || old.startsWith(given);
  });
}

// The legacy build context defaults to `${LEGACY_SOURCE:-<address>#<commit>}`.
const defaults = [...compose.matchAll(/LEGACY_SOURCE:-([^}\s]+)#([0-9a-f]{40})\}/g)].map(
  (match) => ({ address: match[1], commit: match[2] }),
);

describe('the pin of the old API', () => {
  it('gives the legacy build context the pinned address and commit by default', () => {
    expect(defaults).toHaveLength(1);
    for (const source of defaults) {
      expect(source).toEqual({ address: pin.address, commit: pin.commit });
    }
  });

  it('checks out the pinned repository and commit in the CI legacy job', () => {
    // A missing field reads as '', which never equals the pin, so the test fails.
    const repository = /repository:\s+(\S+)/.exec(ci)?.[1] ?? '';
    const ref = /ref:\s+([0-9a-f]{40})/.exec(ci)?.[1] ?? '';
    expect(`https://github.com/${repository}.git`).toBe(pin.address);
    expect(ref).toBe(pin.commit);
  });

  it('fetches the pinned repository and commit in Dockerfile.php-fpm', () => {
    // A Dockerfile with no fetch reads as '', which never equals the pin, so the test fails.
    const fetch = /git fetch --depth 1 (\S+) ([0-9a-f]{40})/.exec(dockerfile);
    expect(fetch?.[1] ?? '').toBe(pin.address);
    expect(fetch?.[2] ?? '').toBe(pin.commit);
  });
});

describe('the run code path of legacy-php', () => {
  it('does not cover the guarded directories', () => {
    expect(covers(legacyPhpCode)).toBe(false);
  });

  it.each([
    '/var/www',
    '/var/www/',
    '/var',
    '/',
    '/var/www/public',
    '/opt',
    '/opt/legacy',
    '/opt/legacy-deps',
    '/swarmloop',
    '/swarmloop/clock',
  ])('refuses %s, which covers a guarded directory', (path) => {
    expect(covers(path)).toBe(true);
  });

  it.each(['/srv/swarmloop-code', '/var/www-code'])(
    'accepts %s, which shares only a name prefix',
    (path) => {
      expect(covers(path)).toBe(false);
    },
  );

  it('covers nothing when code is absent', () => {
    expect(covers(undefined)).toBe(false);
  });
});
