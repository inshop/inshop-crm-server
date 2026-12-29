// The task bodies the task specs send. TASK is a valid task: its name, project, deadline and status,
// as IRIs. EDITED is the same task with every field the old API writes on PUT.
export const TASK = {
  name: 'Parity task',
  project: '/projects/1',
  deadline: '2026-02-01',
  status: '/task_statuses/1',
};

export const EDITED = {
  name: 'Parity task edited',
  description: 'Edited by the parity suite',
  project: '/projects/2',
  deadline: '2026-03-01',
  assignee: '/users/1',
  status: '/task_statuses/2',
  timeEstimated: 90,
  timeSpent: 45,
};

// SQL that adds a user with the next user id: demo's password and language, the given username and
// name, and the given stamp for both time stamps. The task specs arrange their second users with it.
export function userLikeDemoSql({ username, name, stamp }) {
  return `insert into "user" (id, language_id, username, password, name, email, is_google_sync_enabled,
    google_access_token, google_calendars, google_calendar_id, created_at, updated_at,
    created_by, updated_by, is_active)
  select nextval('user_id_seq'), d.language_id, '${username}', d.password, '${name}',
    '${username}@example.test', false, null, null, null, '${stamp}', '${stamp}', null, null, true
  from "user" d where d.username = 'demo';`;
}
