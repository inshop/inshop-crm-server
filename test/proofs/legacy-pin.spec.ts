import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';

// The old API is pinned in legacy-pins.json. The default build source of compose.yaml and
// the checkout of the CI legacy job must name the same repository and commit as the pin.
const ROOT = resolve(import.meta.dirname, '../..');
const REPOSITORY = 'inshop-crm-api';

const pins = JSON.parse(readFileSync(resolve(ROOT, 'legacy-pins.json'), 'utf8')) as Record<
  string,
  { address: string; commit: string }
>;
const pin = pins[REPOSITORY];

const compose = readFileSync(resolve(ROOT, 'compose.yaml'), 'utf8');
const ci = readFileSync(resolve(ROOT, '.github/workflows/ci.yml'), 'utf8');

// Each legacy build context defaults to `${LEGACY_SOURCE:-<address>#<commit>}`.
const defaults = [...compose.matchAll(/LEGACY_SOURCE:-([^}\s]+)#([0-9a-f]{40})\}/g)].map(
  (match) => ({ address: match[1], commit: match[2] }),
);

describe('the pin of the old API', () => {
  it('gives each legacy build context the pinned address and commit by default', () => {
    expect(defaults).toHaveLength(2);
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
});
