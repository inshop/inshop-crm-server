import { beforeEach, describe, it } from 'vitest';
import { row } from '../harness/row.mjs';
import { principalWith } from '../harness/session.mjs';
import { restoreSnapshot } from '../snapshot.mjs';
import { capture } from './capture.mjs';
import { PROJECT_BODY, PROJECT_ROLES, ROW_RULES } from './project-fixtures.mjs';
import { unstamped } from './unstamped.mjs';

// What the old API accepts and refuses in a project body. Each case changes one field of a valid
// base body; a field set to undefined is left out of the body. A case that names both POST and PUT
// makes both writes in its one capture, with the time stamps left out.
const PROJECT_TABLE = ['project'];

const CASES = [
  { id: 'work-project-name-accepted', change: { name: 'A' }, both: true },
  { id: 'work-project-name-blank-refused', change: { name: '' }, both: true },
  { id: 'work-project-name-spaces-refused', change: { name: '   ' }, both: true },
  { id: 'work-project-name-missing-refused', change: { name: undefined } },
  { id: 'work-project-name-255-accepted', change: { name: 'a'.repeat(255) } },
  { id: 'work-project-name-256-refused', change: { name: 'a'.repeat(256) } },
  { id: 'work-project-name-wrong-type-refused', change: { name: 123 } },
  { id: 'work-project-client-present-accepted', change: {} },
  { id: 'work-project-client-missing-refused', change: { client: undefined } },
  { id: 'work-project-status-present-accepted', change: {}, both: true },
  { id: 'work-project-status-missing-refused', change: { status: undefined }, both: true },
  { id: 'work-project-status-iri-of-other-type-refused', change: { status: '/project_types/1' } },
  { id: 'work-project-status-iri-unknown-refused', change: { status: '/project_statuses/999' } },
  { id: 'work-project-type-present-accepted', change: {}, both: true },
  { id: 'work-project-type-missing-refused', change: { type: undefined }, both: true },
  { id: 'work-project-description-null-accepted', change: { description: null } },
  {
    id: 'work-project-readonly-fields-ignored',
    change: {
      id: 999,
      createdAt: '2020-01-01T00:00:00+00:00',
      updatedAt: '2020-01-01T00:00:00+00:00',
    },
  },
  { id: 'work-project-is-active-written', change: { isActive: false } },
  { id: 'work-project-unknown-field-ignored', change: { unknownField: 'ignored' }, both: true },
];

// Makes the POST and the PUT of one body, and returns both answers with the time stamps left out.
async function writeBoth(body: Record<string, unknown>, token: string) {
  const created = await capture('/projects', {
    method: 'POST',
    body,
    token,
    tables: PROJECT_TABLE,
  });
  const changed = await capture('/projects/1', {
    method: 'PUT',
    body,
    token,
    tables: PROJECT_TABLE,
  });
  return unstamped({ created, changed });
}

describe('project validation', () => {
  let token = '';

  beforeEach(async () => {
    await restoreSnapshot();
    token = await principalWith(PROJECT_ROLES);
  });

  it.each(CASES)('answers $id', async ({ id, change, both }) => {
    const body = { ...PROJECT_BODY, ...change };
    await row(
      id,
      () =>
        both
          ? writeBoth(body, token)
          : capture('/projects', { method: 'POST', body, token, tables: PROJECT_TABLE }),
      { rules: ROW_RULES },
    );
  });

  it('answers work-project-malformed-json-refused', async () => {
    await row(
      'work-project-malformed-json-refused',
      () =>
        capture('/projects', {
          method: 'POST',
          rawBody: '{"name": ',
          token,
          tables: PROJECT_TABLE,
        }),
      { rules: ROW_RULES },
    );
  });

  // A JSON list and a JSON string are both sent, and both answers are the one capture.
  it('answers work-project-body-not-object-refused', async () => {
    await row(
      'work-project-body-not-object-refused',
      () =>
        Promise.all(
          ['[]', '"text"'].map((rawBody) =>
            capture('/projects', { method: 'POST', rawBody, token }),
          ),
        ),
      { rules: ROW_RULES },
    );
  });

  it.each([
    { id: 'work-project-language-en-message', language: 'en' },
    { id: 'work-project-language-pl-message', language: 'pl' },
  ])('answers $id', async ({ id, language }) => {
    await row(
      id,
      () =>
        capture('/projects', {
          method: 'POST',
          body: { ...PROJECT_BODY, name: '' },
          token,
          headers: { 'accept-language': language },
        }),
      { rules: ROW_RULES },
    );
  });
});
