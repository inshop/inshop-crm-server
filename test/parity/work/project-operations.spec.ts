import { beforeEach, describe, it } from 'vitest';
import { execute } from '../harness/database.mjs';
import { mailsAfter } from '../harness/mail.mjs';
import { row } from '../harness/row.mjs';
import { principalWith } from '../harness/session.mjs';
import { restoreSnapshot } from '../snapshot.mjs';
import { capture } from './capture.mjs';
import {
  documentLinkSql,
  PROJECT_BODY,
  PROJECT_ROLES,
  RENAMED_PROJECT,
  ROW_RULES,
} from './project-fixtures.mjs';

// The project operations of the old API: list, create, read, update and their not-found, format,
// header and table cases, plus the mail and outside-call cases of a write. Each test makes one
// row() call. The principal holds every ROLE_PROJECT_* right, so only the answer is under test.
const FORMATS = [
  { id: 'work-project-format-jsonld-default', path: '/projects' },
  { id: 'work-project-format-jsonld-suffix', path: '/projects.jsonld' },
  { id: 'work-project-format-json', path: '/projects.json' },
  { id: 'work-project-format-unsupported', path: '/projects.xml' },
];

const ACCEPTS = [
  { id: 'work-project-accept-json', accept: 'application/json' },
  { id: 'work-project-accept-unsupported', accept: 'text/csv' },
];

// The title of an HTML page, or undefined when the answer is not a page.
function titleOf(body: unknown): string | undefined {
  return typeof body === 'string' ? body.match(/<title>([^<]*)<\/title>/)?.[1] : undefined;
}

describe('project operations', () => {
  let token = '';

  beforeEach(async () => {
    await restoreSnapshot();
    token = await principalWith(PROJECT_ROLES);
  });

  it('answers work-project-list-success', async () => {
    await row('work-project-list-success', () => capture('/projects', { token }), {
      rules: ROW_RULES,
    });
  });

  it('answers work-project-create-success', async () => {
    await row(
      'work-project-create-success',
      () => capture('/projects', { method: 'POST', body: PROJECT_BODY, token }),
      { rules: ROW_RULES },
    );
  });

  it('answers work-project-get-success', async () => {
    await execute(documentLinkSql(1));
    await row('work-project-get-success', () => capture('/projects/1', { token }), {
      rules: ROW_RULES,
    });
  });

  it('answers work-project-put-success', async () => {
    await row(
      'work-project-put-success',
      () => capture('/projects/1', { method: 'PUT', body: RENAMED_PROJECT, token }),
      { rules: ROW_RULES },
    );
  });

  it('answers work-project-get-not-found', async () => {
    await row('work-project-get-not-found', () => capture('/projects/999999', { token }), {
      rules: ROW_RULES,
    });
  });

  it('answers work-project-put-not-found', async () => {
    await row(
      'work-project-put-not-found',
      () => capture('/projects/999999', { method: 'PUT', body: RENAMED_PROJECT, token }),
      { rules: ROW_RULES },
    );
  });

  it('answers work-project-get-id-not-integer', async () => {
    await row('work-project-get-id-not-integer', () => capture('/projects/abc', { token }), {
      rules: ROW_RULES,
    });
  });

  it.each(FORMATS)('answers $id', async ({ id, path }) => {
    await row(id, () => capture(path, { token }), { rules: ROW_RULES });
  });

  it.each(ACCEPTS)('answers $id', async ({ id, accept }) => {
    await row(id, () => capture('/projects', { token, headers: { accept } }), {
      rules: ROW_RULES,
    });
  });

  it('answers work-project-headers-create', async () => {
    await row(
      'work-project-headers-create',
      () => capture('/projects', { method: 'POST', body: PROJECT_BODY, token }),
      { rules: ROW_RULES },
    );
  });

  // The 405 page holds a debug toolbar with per-request tokens, so the row keeps its status and
  // headers, which is what the row names.
  it('answers work-project-headers-method-not-allowed', async () => {
    await row(
      'work-project-headers-method-not-allowed',
      async () => {
        const answer = await capture('/projects/1', {
          method: 'PATCH',
          body: RENAMED_PROJECT,
          token,
        });
        return { status: answer.status, headers: answer.headers };
      },
      { rules: ROW_RULES },
    );
  });

  // The HTML page is the API docs, whose body holds a debug toolbar and a nonce that change on
  // every request. The row keeps its status, content type and page title.
  it('answers work-project-format-html', async () => {
    await row(
      'work-project-format-html',
      async () => {
        const answer = await capture('/projects.html', { token });
        return { status: answer.status, headers: answer.headers, title: titleOf(answer.body) };
      },
      { rules: ROW_RULES },
    );
  });

  it('answers work-project-table-create-state', async () => {
    await row(
      'work-project-table-create-state',
      () =>
        capture('/projects', {
          method: 'POST',
          body: PROJECT_BODY,
          token,
          tables: ['project'],
        }),
      { rules: ROW_RULES },
    );
  });

  it('answers work-project-table-update-state', async () => {
    await row(
      'work-project-table-update-state',
      () =>
        capture('/projects/1', {
          method: 'PUT',
          body: RENAMED_PROJECT,
          token,
          tables: ['project'],
        }),
      { rules: ROW_RULES },
    );
  });

  // The two writes of this case leave the time stamps out: each answer keeps its status and body
  // without them, and the mails the writes sent are what is compared.
  it('answers work-project-mail-none', async () => {
    await row('work-project-mail-none', async () => {
      const answers: number[] = [];
      const mails = await mailsAfter(async () => {
        answers.push(
          (await capture('/projects', { method: 'POST', body: PROJECT_BODY, token })).status,
        );
        answers.push(
          (await capture('/projects/1', { method: 'PUT', body: RENAMED_PROJECT, token })).status,
        );
      });
      return { answers, mails };
    });
  });

  // A write makes no outside call. The answer is recorded with the outside services as the legacy
  // runs them; running them absent is not part of this row.
  it('answers work-project-outside-none', async () => {
    await row(
      'work-project-outside-none',
      () => capture('/projects/1', { method: 'PUT', body: RENAMED_PROJECT, token }),
      { rules: ROW_RULES },
    );
  });
});
