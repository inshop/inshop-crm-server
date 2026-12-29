import { beforeEach, describe, expect, it } from 'vitest';
import { row } from '../harness/row.mjs';
import { signIn } from '../harness/session.mjs';
import { restoreSnapshot } from '../snapshot.mjs';
import { capture, rules } from './capture.mjs';
import { TASK as VALID } from './task-fixtures.mjs';
import { nestedRules, nestedStampRules } from './task-rules.mjs';
import { withoutStamps } from './task-stamps.mjs';

// The shape of the body: fields the old API reads, ignores, or refuses before it reads them.
const options = { rules: [...rules, ...nestedRules(rules)] };
// The read-only row holds two captures, so its stamps sit one level down.
const nestedStampOptions = { rules: [...options.rules, ...nestedStampRules(rules)] };

describe('work task body', () => {
  let token: string;

  beforeEach(async () => {
    await restoreSnapshot();
    token = await signIn('demo', 'demo');
  });

  // The old API refuses a body that sends id (400, nothing written), so the refusal and the create
  // that sends only the two stamps are both captured. The stamps of the create are not recorded: they
  // are the server's clock, which differs between runs. The test checks that the 2020 stamp sent does
  // not reach the body or the row, and the record keeps the two answers.
  it('work-task-readonly-fields-ignored', async () => {
    const stamp = '2020-01-01T00:00:00+00:00';
    await row(
      'work-task-readonly-fields-ignored',
      async () => {
        const withId = await capture('/tasks', {
          method: 'POST',
          body: { ...VALID, id: 500, createdAt: stamp, updatedAt: stamp },
          token,
          tables: ['task'],
        });
        const withStamps = await capture('/tasks', {
          method: 'POST',
          body: { ...VALID, createdAt: stamp, updatedAt: stamp },
          token,
          tables: ['task'],
        });
        expect(JSON.stringify(withStamps)).not.toContain('2020-01-01');
        return { withId, withStamps: withoutStamps(withStamps) };
      },
      nestedStampOptions,
    );
  });

  it('work-task-unknown-field-ignored', async () => {
    const body = { ...VALID, unknownField: 'ignored' };
    await row(
      'work-task-unknown-field-ignored',
      async () => {
        const created = await capture('/tasks', { method: 'POST', body, token, tables: ['task'] });
        const updated = await capture('/tasks/1', { method: 'PUT', body, token, tables: ['task'] });
        return [withoutStamps(created), withoutStamps(updated)];
      },
      options,
    );
  });

  it('work-task-project-iri-of-other-type-refused', async () => {
    await row(
      'work-task-project-iri-of-other-type-refused',
      () =>
        capture('/tasks', {
          method: 'POST',
          body: { ...VALID, project: '/users/1' },
          token,
          tables: ['task'],
        }),
      options,
    );
  });

  it('work-task-malformed-json-refused', async () => {
    await row(
      'work-task-malformed-json-refused',
      () =>
        capture('/tasks', {
          method: 'POST',
          rawBody: '{"name": "Parity task",',
          token,
          tables: ['task'],
        }),
      options,
    );
  });

  it('work-task-body-not-object-refused', async () => {
    await row(
      'work-task-body-not-object-refused',
      () => capture('/tasks', { method: 'POST', body: [VALID], token, tables: ['task'] }),
      options,
    );
  });

  it('work-task-name-wrong-type-refused', async () => {
    await row(
      'work-task-name-wrong-type-refused',
      () =>
        capture('/tasks', {
          method: 'POST',
          body: { ...VALID, name: 12345 },
          token,
          tables: ['task'],
        }),
      options,
    );
  });

  it('work-task-language-en-message', async () => {
    await row(
      'work-task-language-en-message',
      () =>
        capture('/tasks', {
          method: 'POST',
          body: { ...VALID, name: '' },
          token,
          headers: { 'Accept-Language': 'en' },
          tables: ['task'],
        }),
      options,
    );
  });

  it('work-task-language-pl-message', async () => {
    await row(
      'work-task-language-pl-message',
      () =>
        capture('/tasks', {
          method: 'POST',
          body: { ...VALID, name: '' },
          token,
          headers: { 'Accept-Language': 'pl' },
          tables: ['task'],
        }),
      options,
    );
  });
});
