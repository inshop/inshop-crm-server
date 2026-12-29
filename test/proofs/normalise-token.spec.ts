import { describe, expect, it } from 'vitest';
import { normalise, type Rule } from '../parity/harness/normalise.mjs';
import { jwt } from '../support/token.js';

const ADDRESS = 'http://127.0.0.1:8080';
const rules: Rule[] = [
  { field: 'first', form: 'token' },
  { field: 'second', form: 'token' },
];

// The token number of each of the two values, which is the number it is replaced by.
function numbersOf(first: string, second: string): [string, string] {
  const { value } = normalise({ first, second }, { rules }, ADDRESS);
  const shown = value as { first: { token: string }; second: { token: string } };
  return [shown.first.token, shown.second.token];
}

describe('the token number', () => {
  // Tokens that differ only in iat and exp, with the same lifetime, share a number, which the raw
  // string would not give; a token with other claims or another lifetime gets its own.
  it('gives tokens of the same claims and lifetime one number, and other claims or lifetime their own', () => {
    const base = jwt({ sub: 'demo', iat: 1000, exp: 4600 });
    const later = jwt({ sub: 'demo', iat: 5000, exp: 8600 });
    const otherClaims = jwt({ sub: 'other', iat: 1000, exp: 4600 });
    const otherLifetime = jwt({ sub: 'demo', iat: 1000, exp: 1000 - 3600 });

    expect(numbersOf(base, later)).toStrictEqual(['<token:1>', '<token:1>']);

    const [a, otherClaimsNumber] = numbersOf(base, otherClaims);
    expect(otherClaimsNumber).not.toBe(a);

    const [, otherLifetimeNumber] = numbersOf(base, otherLifetime);
    expect(otherLifetimeNumber).not.toBe(a);
  });
});
