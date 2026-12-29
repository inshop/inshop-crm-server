import { beforeEach, describe, it } from 'vitest';
import { execute } from '../harness/database.mjs';
import { row } from '../harness/row.mjs';
import { principalWith } from '../harness/session.mjs';
import { restoreSnapshot } from '../snapshot.mjs';
import { capture } from './capture.mjs';
import {
  documentLinkSql,
  insertProjectSql,
  PROJECT_BODY,
  PROJECT_ROLES,
  RENAMED_PROJECT,
  ROW_RULES,
} from './project-fixtures.mjs';
import { unstamped } from './unstamped.mjs';

// Deletes, cascades and orphan removal of a project. A delete that should succeed uses project 900,
// which has no task and no document. A delete of a project with a task or a document is refused.
// The document link is inserted with its document row, and no document route is called.
const NEW_TASK = { name: 'Spec nested task', deadline: '2026-02-10', status: '/task_statuses/1' };
const BLANK_TASK = { ...NEW_TASK, name: '' };
const PROJECT_TABLES = ['project', 'task'];
const PROJECT_900 = insertProjectSql(900, 'Spec project without links', null);

// The nested tasks of a project answer carry their own time stamps, which the shared rules do not list.
const DATE_TIME =
  '\\d{4}-\\d{2}-\\d{2}[T ]\\d{2}:\\d{2}:\\d{2}(?:\\.\\d+)?(?:[+-]\\d{2}:?\\d{2}|Z)?';
const NESTED_RULES = [
  { field: 'body.tasks.*.createdAt', form: 'random' as const, pattern: DATE_TIME },
  { field: 'body.tasks.*.updatedAt', form: 'random' as const, pattern: DATE_TIME },
];
const TASK_RULES = [...ROW_RULES, ...NESTED_RULES];

describe('project deletes', () => {
  let token = '';

  beforeEach(async () => {
    await restoreSnapshot();
    token = await principalWith(PROJECT_ROLES);
  });

  it('answers work-project-delete-success', async () => {
    await execute(PROJECT_900);
    await row(
      'work-project-delete-success',
      () => capture('/projects/900', { method: 'DELETE', token }),
      { rules: ROW_RULES },
    );
  });

  it('answers work-project-delete-not-found', async () => {
    await row(
      'work-project-delete-not-found',
      () => capture('/projects/999999', { method: 'DELETE', token }),
      { rules: ROW_RULES },
    );
  });

  it('answers work-project-delete-refused-with-task', async () => {
    await row(
      'work-project-delete-refused-with-task',
      () =>
        capture('/projects/1', {
          method: 'DELETE',
          token,
          tables: ['project', 'task'],
        }),
      { rules: ROW_RULES },
    );
  });

  it('answers work-project-delete-refused-with-document', async () => {
    await execute(`${PROJECT_900}${documentLinkSql(900)}`);
    await row(
      'work-project-delete-refused-with-document',
      () =>
        capture('/projects/900', {
          method: 'DELETE',
          token,
          tables: ['project', 'project_document'],
        }),
      { rules: ROW_RULES },
    );
  });

  it('answers work-project-delete-without-links', async () => {
    await execute(PROJECT_900);
    await row(
      'work-project-delete-without-links',
      () =>
        capture('/projects/900', {
          method: 'DELETE',
          token,
          tables: ['project', 'project_document'],
        }),
      { rules: ROW_RULES },
    );
  });

  it('answers work-project-table-delete-state', async () => {
    await execute(PROJECT_900);
    await row(
      'work-project-table-delete-state',
      () => capture('/projects/900', { method: 'DELETE', token, tables: ['project'] }),
      { rules: ROW_RULES },
    );
  });

  // Three writes: a create and an update without documents, then a refused delete of a project
  // with a document. The time stamps are left out, and the project_document rows are compared.
  it('answers work-project-document-table-state', async () => {
    await execute(`${PROJECT_900}${documentLinkSql(900)}`);
    await row(
      'work-project-document-table-state',
      async () => {
        const created = await capture('/projects', { method: 'POST', body: PROJECT_BODY, token });
        const changed = await capture('/projects/1', {
          method: 'PUT',
          body: RENAMED_PROJECT,
          token,
        });
        const refused = await capture('/projects/900', {
          method: 'DELETE',
          token,
          tables: ['project_document'],
        });
        return unstamped({ created, changed, refused });
      },
      { rules: ROW_RULES },
    );
  });

  it('answers work-project-create-cascades-tasks', async () => {
    await row(
      'work-project-create-cascades-tasks',
      () =>
        capture('/projects', {
          method: 'POST',
          body: { ...PROJECT_BODY, tasks: [NEW_TASK] },
          token,
          tables: PROJECT_TABLES,
        }),
      { rules: TASK_RULES },
    );
  });

  it('answers work-project-put-orphan-removed', async () => {
    await row(
      'work-project-put-orphan-removed',
      () =>
        capture('/projects/1', {
          method: 'PUT',
          body: { ...RENAMED_PROJECT, tasks: ['/tasks/1', '/tasks/2'] },
          token,
          tables: PROJECT_TABLES,
        }),
      { rules: TASK_RULES },
    );
  });

  it('answers work-project-put-orphan-kept', async () => {
    await row(
      'work-project-put-orphan-kept',
      () =>
        capture('/projects/1', {
          method: 'PUT',
          body: { ...RENAMED_PROJECT, tasks: ['/tasks/1', '/tasks/2', '/tasks/3'] },
          token,
          tables: PROJECT_TABLES,
        }),
      { rules: TASK_RULES },
    );
  });

  it('answers work-project-put-adds-nested-task', async () => {
    await row(
      'work-project-put-adds-nested-task',
      () =>
        capture('/projects/1', {
          method: 'PUT',
          body: { ...RENAMED_PROJECT, tasks: ['/tasks/1', '/tasks/2', '/tasks/3', NEW_TASK] },
          token,
          tables: PROJECT_TABLES,
        }),
      { rules: TASK_RULES },
    );
  });

  it('answers work-project-create-nested-task-invalid-refused', async () => {
    await row(
      'work-project-create-nested-task-invalid-refused',
      () =>
        capture('/projects', {
          method: 'POST',
          body: { ...PROJECT_BODY, tasks: [BLANK_TASK] },
          token,
          tables: PROJECT_TABLES,
        }),
      { rules: TASK_RULES },
    );
  });
});
