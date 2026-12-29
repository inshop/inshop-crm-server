import { describe, expect, it } from 'vitest';
import { normalise, type Rule } from '../parity/harness/normalise.mjs';
import { jwt } from '../support/token.js';

const ADDRESS = 'http://127.0.0.1:8080';

describe('the time form', () => {
  it('replaces a date-time on the day, in the T form and the space form, and counts it', () => {
    const rules: Rule[] = [
      { field: 'created', form: 'time', day: '2026-01-15' },
      { field: 'updated', form: 'time', day: '2026-01-15' },
    ];

    const { value, replaced } = normalise(
      { created: '2026-01-15T12:00:00.000Z', updated: '2026-01-15 12:00:00' },
      { rules },
      ADDRESS,
    );

    expect(value).toStrictEqual({ created: '<time>', updated: '<time>' });
    expect(replaced).toStrictEqual({ 'time:created': 1, 'time:updated': 1 });
  });

  it('keeps a date-time on another day, a date alone and a text that is not a date', () => {
    const seen = { other: '2026-01-14T12:00:00.000Z', date: '2026-01-15', text: 'not a time' };
    const rules: Rule[] = [
      { field: 'other', form: 'time', day: '2026-01-15' },
      { field: 'date', form: 'time', day: '2026-01-15' },
      { field: 'text', form: 'time', day: '2026-01-15' },
    ];

    const { value, replaced } = normalise(seen, { rules }, ADDRESS);

    expect(value).toStrictEqual(seen);
    expect(replaced).toStrictEqual({ 'time:other': 0, 'time:date': 0, 'time:text': 0 });
  });

  it('refuses a time rule that names no day', () => {
    const rules: Rule[] = [{ field: 'created', form: 'time' }];

    expect(() => normalise({ created: '2026-01-15T12:00:00Z' }, { rules }, ADDRESS)).toThrow(
      'names no day',
    );
  });
});

describe('the unordered roles of a token claim', () => {
  const rules: Rule[] = [{ field: 'token', form: 'token' }];
  const first = { token: jwt({ sub: 'demo', roles: ['ROLE_A', 'ROLE_B'] }) };
  const second = { token: jwt({ sub: 'demo', roles: ['ROLE_B', 'ROLE_A'] }) };

  it('gives equal values for two orders of the roles when the claim is named as unordered, and keeps them apart when it is not', () => {
    const options = { rules, unordered: ['token.claims.roles'] };

    expect(normalise(first, options, ADDRESS).value).toStrictEqual(
      normalise(second, options, ADDRESS).value,
    );
    expect(normalise(first, { rules }, ADDRESS).value).not.toStrictEqual(
      normalise(second, { rules }, ADDRESS).value,
    );
  });
});
