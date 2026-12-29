import { rules } from './capture.mjs';

// The fixtures the project specs share: the roles of a principal with every project right, a valid
// project body, the SQL that gives a project a document link or another owner, and the rules of a
// capture. A capture that holds more than one answer nests each answer one level down, so the
// header rules are applied to that level too.
export const PROJECT_ROLES = [
  'ROLE_PROJECT_LIST',
  'ROLE_PROJECT_CREATE',
  'ROLE_PROJECT_SHOW',
  'ROLE_PROJECT_UPDATE',
  'ROLE_PROJECT_DELETE',
];

// The IRIs of the client, status and type of the snapshot's first rows, as the old API names them.
export const PROJECT_BODY = {
  name: 'Work spec project',
  description: 'Recorded for the parity suite',
  client: '/clients/1',
  status: '/project_statuses/1',
  type: '/project_types/1',
};
export const RENAMED_PROJECT = { ...PROJECT_BODY, name: 'Work spec renamed' };

export const ROW_RULES = [
  ...rules,
  ...rules
    .filter((rule) => rule.field.startsWith('headers.'))
    .map((rule) => ({ ...rule, field: `*.${rule.field}` })),
];

// A document row of the client and its link to a project, in one statement. No document route is
// called.
export function documentLinkSql(projectId) {
  return `
  with d as (
    insert into document (id, client_id, name, created_at, updated_at, is_active)
    values (nextval('document_id_seq'), 1, 'Work spec document', '2026-01-15 12:00:00', '2026-01-15 12:00:00', true)
    returning id
  )
  insert into project_document (project_id, document_id) select ${String(projectId)}, id from d;
`;
}

// A project with no task and no document, under its own id. A null owner leaves created_by empty.
export function insertProjectSql(id, name, createdBy) {
  const owner = createdBy === null ? 'null' : `'${createdBy}'`;
  return `
  insert into project (id, client_id, status_id, type_id, name, description, created_at, updated_at,
    created_by, updated_by, is_active)
  values (${String(id)}, 1, 1, 1, '${name}', null, '2026-01-15 12:00:00', '2026-01-15 12:00:00',
    ${owner}, null, true);
`;
}
