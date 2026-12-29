import { beforeEach, describe, it } from 'vitest';
import { rows } from '../harness/database.mjs';
import type { Rule } from '../harness/normalise.mjs';
import { row } from '../harness/row.mjs';
import { send } from '../http.mjs';
import { restoreSnapshot } from '../snapshot.mjs';
import { answer, signIn, timeRule } from './session.js';
import type { Case, Values } from './validation-cases.js';
import { ACTIVE_VALUES, fieldCases, runCases, textValues } from './validation-cases.js';
import {
  addedHistory,
  backdate,
  bodyTimes,
  changedRows,
  cookieRules,
  historyRules,
  idOf,
  JSON_HEADERS,
  traceRules,
} from './writes.js';

// A sign-in writes rows, so each test starts from the restored snapshot and signs in as demo.
let token = '';

beforeEach(async () => {
  await restoreSnapshot();
  const signed = await signIn('demo', 'demo');
  token = (signed.body as { token: string }).token;
});

// The valid values of each unique name and link are the snapshot's own, so a duplicate is the
// value of another row: Demo for a group, Address for a module, ROLE_ADDRESS_LIST for a role.
function casesOf(ids: { group: string; module: string; role: string }): Case[] {
  const groupPath = `/groups/${ids.group}`;
  const modulePath = `/modules/${ids.module}`;
  const rolePath = `/roles/${ids.role}`;
  const ROLES: Values = [
    ['missing', undefined],
    ['empty', []],
    ['existing role', [`/roles/${ids.role}`]],
    ['unknown role', ['/roles/999999']],
    ['not an IRI', ['Target role']],
  ];
  const MODULES: Values = [
    ['missing', undefined],
    ['null', null],
    ['existing module', `/modules/${ids.module}`],
    ['unknown module', '/modules/999999'],
    ['not an IRI', 'Target module'],
  ];
  let n = 0;
  // Each base gives a fresh unique name, so the create cases that succeed do not clash.
  const named = () => {
    n += 1;
    return { name: `Case ${String(n)}` };
  };
  const roleBase = () => {
    n += 1;
    return {
      name: `Case ${String(n)}`,
      role: `ROLE_CASE_${String(n)}`,
      module: `/modules/${ids.module}`,
    };
  };
  const none = () => ({});
  return [
    ...fieldCases('POST', '/groups', none, 'name', [
      ...textValues('p', '   '),
      ['duplicate of Demo', 'Demo'],
    ]),
    ...fieldCases('POST', '/groups', named, 'isActive', ACTIVE_VALUES),
    ...fieldCases('POST', '/groups', named, 'roles', ROLES),
    ...fieldCases('PUT', groupPath, none, 'name', [
      ...textValues('q', '    '),
      ['duplicate of Demo', 'Demo'],
    ]),
    ...fieldCases('PUT', groupPath, none, 'isActive', ACTIVE_VALUES),
    ...fieldCases('PUT', groupPath, none, 'roles', ROLES),
    ...fieldCases('POST', '/modules', none, 'name', [
      ...textValues('p', '   '),
      ['duplicate of Address', 'Address'],
    ]),
    ...fieldCases('POST', '/modules', named, 'isActive', ACTIVE_VALUES),
    ...fieldCases('POST', '/modules', named, 'roles', ROLES),
    ...fieldCases('PUT', modulePath, none, 'name', [
      ...textValues('q', '    '),
      ['duplicate of Address', 'Address'],
    ]),
    ...fieldCases('PUT', modulePath, none, 'isActive', ACTIVE_VALUES),
    ...fieldCases('PUT', modulePath, none, 'roles', ROLES),
    ...fieldCases('POST', '/roles', roleBase, 'name', textValues('p', '   ')),
    ...fieldCases('POST', '/roles', roleBase, 'role', [
      ...textValues('p', '   '),
      ['duplicate of ROLE_ADDRESS_LIST', 'ROLE_ADDRESS_LIST'],
    ]),
    ...fieldCases('POST', '/roles', roleBase, 'module', MODULES),
    ...fieldCases('POST', '/roles', roleBase, 'isActive', ACTIVE_VALUES),
    ...fieldCases('PUT', rolePath, none, 'name', textValues('q', '    ')),
    ...fieldCases('PUT', rolePath, none, 'role', [
      ...textValues('q', '    '),
      ['duplicate of ROLE_ADDRESS_LIST', 'ROLE_ADDRESS_LIST'],
    ]),
    ...fieldCases('PUT', rolePath, none, 'module', MODULES),
    ...fieldCases('PUT', rolePath, none, 'isActive', ACTIVE_VALUES),
  ];
}

// Makes the rows the updates change, then backdates them, so a change of updated_at shows.
async function capture() {
  const group = await send('/groups', {
    method: 'POST',
    body: { name: 'Target group' },
    token,
    headers: JSON_HEADERS,
  });
  const module = await send('/modules', {
    method: 'POST',
    body: { name: 'Target module' },
    token,
    headers: JSON_HEADERS,
  });
  const role = await send('/roles', {
    method: 'POST',
    body: { name: 'Target role', role: 'ROLE_TARGET_LIST', module: `/modules/${idOf(module)}` },
    token,
    headers: JSON_HEADERS,
  });
  await backdate(['"group"', 'module', 'role']);
  const ids = { group: idOf(group), module: idOf(module), role: idOf(role) };
  return {
    setup: { group: answer(group), module: answer(module), role: answer(role) },
    cases: await runCases(token, casesOf(ids)),
    rows: {
      group: await changedRows('"group"'),
      group_role: await rows('SELECT * FROM group_role ORDER BY group_id, role_id'),
      module: await changedRows('module'),
      role: await changedRows('role'),
      history: await addedHistory(),
    },
  };
}

// The times of the answers and the rows: the clock day is hidden, a backdated date is not. The
// random ids of the error traces, the redirect cookies and the history are replaced.
function rulesOf(): Rule[] {
  const tables = ['group', 'module', 'role'];
  return [
    ...bodyTimes(['setup.*.body', 'cases.*.answer.body']),
    ...tables.flatMap((table) => [
      timeRule(`rows.${table}.*.created_at`),
      timeRule(`rows.${table}.*.updated_at`),
    ]),
    ...historyRules('rows.history'),
    ...traceRules('cases.*.answer'),
    ...cookieRules('cases.*.answer'),
    ...cookieRules('setup.*'),
  ];
}

describe('the validation of groups, modules and roles', () => {
  it('answers each value of their fields on create and on update the way the old API does', async () => {
    await row('accounts-validation-rules', capture, { rules: rulesOf() });
  });
});
