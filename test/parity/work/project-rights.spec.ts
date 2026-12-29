import { beforeEach, describe, it } from 'vitest';
import { execute } from '../harness/database.mjs';
import { row } from '../harness/row.mjs';
import { principalWith } from '../harness/session.mjs';
import { restoreSnapshot } from '../snapshot.mjs';
import { capture } from './capture.mjs';
import {
  insertProjectSql,
  PROJECT_BODY,
  PROJECT_ROLES,
  RENAMED_PROJECT,
  ROW_RULES,
} from './project-fixtures.mjs';

// Who may do what in the old API: a refusal for each project route when the principal lacks its
// one ROLE_PROJECT_* right, a refusal for an anonymous call, and the other-user cases, where a
// role alone decides on a project another user created. Each test makes one row() call.

// The snapshot's project 1 becomes the work of another user, the demo user.
const OTHER_USER_OWNS_PROJECT_1 = "update project set created_by = 'demo' where id = 1";

// One refusal per project route: the principal holds every right but the one under test.
const REFUSALS = [
  {
    id: 'work-project-role-list-refused',
    role: 'ROLE_PROJECT_LIST',
    method: 'GET',
    path: '/projects',
  },
  {
    id: 'work-project-role-create-refused',
    role: 'ROLE_PROJECT_CREATE',
    method: 'POST',
    path: '/projects',
    body: PROJECT_BODY,
    tables: ['project'],
  },
  {
    id: 'work-project-role-show-refused',
    role: 'ROLE_PROJECT_SHOW',
    method: 'GET',
    path: '/projects/1',
  },
  {
    id: 'work-project-role-update-refused',
    role: 'ROLE_PROJECT_UPDATE',
    method: 'PUT',
    path: '/projects/1',
    body: RENAMED_PROJECT,
    tables: ['project'],
  },
  {
    id: 'work-project-role-delete-refused',
    role: 'ROLE_PROJECT_DELETE',
    method: 'DELETE',
    path: '/projects/1',
    tables: ['project'],
  },
];

// The five project routes, called with no token. They are captured in one answer, in this order.
const ANONYMOUS_CALLS = [
  { method: 'GET', path: '/projects' },
  { method: 'POST', path: '/projects', body: PROJECT_BODY },
  { method: 'GET', path: '/projects/1' },
  { method: 'PUT', path: '/projects/1', body: RENAMED_PROJECT },
  { method: 'DELETE', path: '/projects/1' },
];

describe('project rights', () => {
  beforeEach(async () => {
    await restoreSnapshot();
  });

  it.each(REFUSALS)('answers $id', async ({ id, role, method, path, body, tables }) => {
    const token = await principalWith(PROJECT_ROLES.filter((name) => name !== role));
    await row(id, () => capture(path, { method, body, token, tables }), { rules: ROW_RULES });
  });

  it('answers work-project-anonymous-refused', async () => {
    await row(
      'work-project-anonymous-refused',
      () =>
        Promise.all(
          ANONYMOUS_CALLS.map(({ path, method, body }) => capture(path, { method, body })),
        ),
      { rules: ROW_RULES },
    );
  });

  it('answers work-project-other-user-read', async () => {
    await execute(OTHER_USER_OWNS_PROJECT_1);
    const token = await principalWith(['ROLE_PROJECT_SHOW']);
    await row('work-project-other-user-read', () => capture('/projects/1', { token }), {
      rules: ROW_RULES,
    });
  });

  it('answers work-project-other-user-update', async () => {
    await execute(OTHER_USER_OWNS_PROJECT_1);
    const token = await principalWith(['ROLE_PROJECT_UPDATE']);
    await row(
      'work-project-other-user-update',
      () => capture('/projects/1', { method: 'PUT', body: RENAMED_PROJECT, token }),
      { rules: ROW_RULES },
    );
  });

  it('answers work-project-other-user-delete', async () => {
    await execute(insertProjectSql(900, 'Other user project', 'demo'));
    const token = await principalWith(['ROLE_PROJECT_DELETE']);
    await row(
      'work-project-other-user-delete',
      () => capture('/projects/900', { method: 'DELETE', token }),
      { rules: ROW_RULES },
    );
  });
});
