import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';

// legacy-pins.json names each legacy repository by its address and the commit the parity
// suite runs it at. The address is set, holds no credentials, and the commit is a full SHA.
const ROOT = resolve(import.meta.dirname, '..');

interface Pin {
  address: string;
  commit: string;
}

const pins = JSON.parse(readFileSync(resolve(ROOT, 'legacy-pins.json'), 'utf8')) as Record<
  string,
  Pin
>;
const oldApi = pins['inshop-crm-api'];

// A URL address carries credentials in its user, password, query or fragment, except that
// an ssh login name is not a credential. Any other address (git@host:path) must not hold
// a user:password@ part.
function hasCredentials(address: string): boolean {
  if (!address.includes('://')) {
    return /^[^/@]+:[^/@]+@/.test(address);
  }
  const url = new URL(address);
  const loginIsAllowed = url.protocol === 'ssh:';
  return (
    url.password !== '' ||
    url.search !== '' ||
    url.hash !== '' ||
    (url.username !== '' && !loginIsAllowed)
  );
}

describe('legacy-pins.json', () => {
  it('sets the address of inshop-crm-api', () => {
    expect(oldApi.address).toMatch(/\S/);
  });

  it('holds no credentials in the address of inshop-crm-api', () => {
    expect(hasCredentials(oldApi.address)).toBe(false);
  });

  it('pins inshop-crm-api at a full commit SHA', () => {
    expect(oldApi.commit).toMatch(/^[0-9a-f]{40}$/);
  });
});
