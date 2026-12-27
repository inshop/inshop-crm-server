import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';

// The old API is pinned in legacy-pins.json. The default build source of compose.yaml, the
// checkout of the CI legacy job and the fetch of Dockerfile.php-fpm must name the same
// repository and commit as the pin. The run's copy of the old API is the `code` of legacy-php
// in .swarmloop.json: the directory the image copies the old API into, and legacy-php takes no clock.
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
  services: { use: { 'legacy-php'?: { code?: string; clock?: unknown } } };
};
const legacyPhp = swarmloop.services.use['legacy-php'];

// The old API's files sit in the directory the Dockerfile copies them to.
const oldCodeDir = /^COPY --from=legacy \. (\S+)\s*$/m.exec(dockerfile)?.[1];
if (oldCodeDir === undefined) {
  throw new Error('Dockerfile.php-fpm has no `COPY --from=legacy . <dir>` line');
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

describe('the code path of legacy-php', () => {
  it('is the directory the image copies the old API into', () => {
    expect(legacyPhp?.code ?? '').toBe(oldCodeDir);
  });

  it('takes no clock', () => {
    expect(legacyPhp ?? {}).not.toHaveProperty('clock');
  });
});
