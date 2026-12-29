import { beforeEach, describe, it } from 'vitest';
import { rows, runSql } from '../harness/database.mjs';
import type { Rule } from '../harness/normalise.mjs';
import { row } from '../harness/row.mjs';
import { restoreSnapshot } from '../snapshot.mjs';
import { signIn, timeRule } from './session.js';
import type { Case, Values } from './validation-cases.js';
import { ACTIVE_VALUES, fieldCases, runCases, textValues } from './validation-cases.js';
import {
  ADMIN_EMAIL,
  addedHistory,
  backdate,
  bodyTimes,
  changedRows,
  cookieRules,
  giveDemoAnEmail,
  historyRules,
  traceRules,
} from './writes.js';

// The demo account, which every user write is signed in as: the requests act on it, so its id is
// the id of the user that a PUT names.
const SIGNED_IN_ID = '1';

// A sign-in writes rows, so each test starts from the restored snapshot. The signed-in account
// gets an email as its username, and signs in with its password demo.
let token = '';

beforeEach(async () => {
  await restoreSnapshot();
  await giveDemoAnEmail();
  const signed = await signIn(ADMIN_EMAIL, 'demo');
  token = (signed.body as { token: string }).token;
});

// The columns of a user that a record keeps: google_access_token and the other Google columns are
// left out, as they hold a secret of the account.
const USER_COLUMNS =
  'id, language_id, username, password, name, email, is_active, created_at, updated_at, created_by, updated_by';

// The other user, with an email as username, that the duplicate cases name. It copies the signed-in
// account's password and language.
const OTHER_USER = `
INSERT INTO "user" (id, username, email, name, password, language_id, is_active, created_at, updated_at)
SELECT nextval('user_id_seq'), 'other@example.test', 'other@example.test', 'Other user', password,
  language_id, true, now(), now()
FROM "user" WHERE username = '${ADMIN_EMAIL}'`;

// Puts the signed-in account back as the setup left it. A case that deactivates it, empties its
// groups or changes its username refuses the requests after it, so each of those runs alone.
const RESET_SIGNED_IN = `
UPDATE "user" SET username = '${ADMIN_EMAIL}', email = '${ADMIN_EMAIL}', is_active = true WHERE id = ${SIGNED_IN_ID};
DELETE FROM user_group WHERE user_id = ${SIGNED_IN_ID};
INSERT INTO user_group (user_id, group_id) VALUES (${SIGNED_IN_ID}, 1);`;

// A username is an email address (html5 mode), unique, and checked for its 255-character limit.
function usernameValues(tag: string): Values {
  return [
    ['missing', undefined],
    ['null', null],
    ['empty', ''],
    ['not an email', 'not-an-email'],
    ['duplicate of the other user', 'other@example.test'],
    ['one past the 255 limit', `${tag.repeat(243)}@example.test`],
    ['number', 5],
  ];
}

// The value at the 255-character limit, apart from the others: it changes the signed-in username.
function usernameLimit(tag: string): Values {
  return [['at the 255 limit', `${tag.repeat(242)}@example.test`]];
}

// An email has no format check, only the non-blank, unique and 255-character rules.
function emailValues(tag: string): Values {
  return [
    ['missing', undefined],
    ['null', null],
    ['empty', ''],
    ['duplicate of the other user', 'other@example.test'],
    ['at the 255 limit', tag.repeat(255)],
    ['one past the 255 limit', tag.repeat(256)],
    ['number', 5],
  ];
}

const LANGUAGE_VALUES: Values = [
  ['missing', undefined],
  ['null', null],
  ['existing language', '/languages/1'],
  ['unknown language', '/languages/999'],
  ['not an IRI', 'English'],
];

// An empty list of groups takes the signed-in account out of its rights, so it runs apart.
const GROUP_VALUES: Values = [
  ['missing', undefined],
  ['existing group', ['/groups/1']],
  ['unknown group', ['/groups/999999']],
  ['not an IRI', ['1']],
];

const EMPTY_GROUPS: Values = [['empty', []]];

// A deactivated account is refused, so the false value runs apart.
const ACTIVE_WITHOUT_FALSE: Values = ACTIVE_VALUES.filter(([, value]) => value !== false);
const DEACTIVATE: Values = [['false', false]];

// The values of the password, sent as plainPassword. The stored password is kept as its hash, and the
// record reads it before the first password case and after each one, so a value that replaces, keeps
// or clears it shows as a change or as the same hash. POST /users writes no user, so its values leave
// the stored password as it was.
const PASSWORD_VALUES: Values = [
  ['missing', undefined],
  ['null', null],
  ['empty', ''],
  ['blank', '   '],
  ['one character', 'a'],
  ['72 bytes', 'p'.repeat(72)],
  ['73 bytes', 'p'.repeat(73)],
  ['markup', `<b>"x" & 'y'</b>`],
  ['number', 12345],
  ['list', ['x']],
];

// The password column is not an input: a value sent under its own name is ignored.
const DIRECT_PASSWORD: Values = [['given under its own name', 'direct-password']];

// The cases of the user fields, on create and on update. A create sends a valid user with unique
// values; an update names the signed-in account and changes only the field under test. The cases
// that would refuse the cases after them are returned apart.
function casesOf(userId: string): { safe: Case[]; password: Case[]; breaking: Case[] } {
  const path = `/users/${userId}`;
  let n = 0;
  const valid = () => {
    n += 1;
    return {
      username: `case${String(n)}@example.test`,
      email: `case${String(n)}@example.test`,
      name: `Case ${String(n)}`,
      plainPassword: 'case-password',
      language: '/languages/1',
      groups: [],
      isActive: true,
    };
  };
  const none = () => ({});
  const safe = [
    ...fieldCases('POST', '/users', valid, 'username', [
      ...usernameValues('u'),
      ...usernameLimit('u'),
    ]),
    ...fieldCases('POST', '/users', valid, 'email', emailValues('e')),
    ...fieldCases('POST', '/users', valid, 'name', textValues('p', '   ')),
    ...fieldCases('POST', '/users', valid, 'language', LANGUAGE_VALUES),
    ...fieldCases('POST', '/users', valid, 'groups', [...GROUP_VALUES, ...EMPTY_GROUPS]),
    ...fieldCases('POST', '/users', valid, 'isActive', ACTIVE_VALUES),
    ...fieldCases('PUT', path, none, 'email', emailValues('f')),
    ...fieldCases('PUT', path, none, 'name', textValues('q', '    ')),
    ...fieldCases('PUT', path, none, 'language', LANGUAGE_VALUES),
    ...fieldCases('PUT', path, none, 'groups', GROUP_VALUES),
    ...fieldCases('PUT', path, none, 'isActive', ACTIVE_WITHOUT_FALSE),
    ...fieldCases('PUT', path, none, 'username', usernameValues('v')),
  ];
  const password = [
    ...fieldCases('POST', '/users', valid, 'plainPassword', PASSWORD_VALUES),
    ...fieldCases('POST', '/users', valid, 'password', DIRECT_PASSWORD),
    ...fieldCases('PUT', path, none, 'plainPassword', PASSWORD_VALUES),
    ...fieldCases('PUT', path, none, 'password', DIRECT_PASSWORD),
  ];
  const breaking = [
    ...fieldCases('PUT', path, none, 'groups', EMPTY_GROUPS),
    ...fieldCases('PUT', path, none, 'isActive', DEACTIVATE),
    ...fieldCases('PUT', path, none, 'username', usernameLimit('v')),
  ];
  return { safe, password, breaking };
}

// The stored password of the signed-in account, as its hash row.
const storedPassword = () => rows(`SELECT password FROM "user" WHERE id = ${SIGNED_IN_ID}`);

// Makes the other user, backdates the users, runs the cases and reads the rows the writes changed.
// The password cases keep the stored password after each case. Each breaking case runs after the
// signed-in account is reset, and so do the cases that follow it.
async function capture() {
  await runSql(OTHER_USER);
  await backdate(['"user"']);
  const { safe, password, breaking } = casesOf(SIGNED_IN_ID);
  const passwordBefore = await storedPassword();
  const cases = [
    ...(await runCases(token, safe)),
    ...(await runCases(token, password, storedPassword)),
  ];
  for (const single of breaking) {
    await runSql(RESET_SIGNED_IN);
    cases.push(...(await runCases(token, [single])));
  }
  return {
    passwordBefore,
    cases,
    rows: {
      user: await changedRows('"user"', USER_COLUMNS),
      user_group: await rows('SELECT * FROM user_group ORDER BY user_id, group_id'),
      history: await addedHistory(),
    },
  };
}

// The stored hash of a password is a bcrypt hash, so each one is replaced by its placeholder. The
// times of the answers and the rows are replaced as in the other validation spec.
function rulesOf(): Rule[] {
  return [
    { field: 'passwordBefore.*.password', form: 'hash' },
    { field: 'cases.*.watched.*.password', form: 'hash' },
    { field: 'rows.user.*.password', form: 'hash' },
    timeRule('rows.user.*.created_at'),
    timeRule('rows.user.*.updated_at'),
    ...historyRules('rows.history'),
    ...bodyTimes(['cases.*.answer.body']),
    ...traceRules('cases.*.answer'),
    ...cookieRules('cases.*.answer'),
  ];
}

describe('the validation of users', () => {
  it('answers each value of each user field and password on create and on update the way the old API does', async () => {
    await row('accounts-validation-users', capture, { rules: rulesOf() });
  });
});
