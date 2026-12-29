import { beforeEach, describe, it } from 'vitest';
import { rows, runSql } from '../harness/database.mjs';
import type { Rule } from '../harness/normalise.mjs';
import { row } from '../harness/row.mjs';
import { send } from '../http.mjs';
import { restoreSnapshot } from '../snapshot.mjs';
import { answer, loginRules, makeAccount, signIn, timeRule } from './session.js';
import { ADDRESS_PATTERN, addedHistory, bodyTimes, historyRules, JSON_HEADERS } from './writes.js';

// A sign-in writes rows, so each test starts from the restored snapshot. The account it signs in as
// is made after the restore: it has the rights to list and update users, and its username is the
// email below, which the old API's username rule accepts.
const EMAIL = 'password.user@example.test';
const OLD_PASSWORD = 'demo';
const NEW_PASSWORD = 'second-password';

// The refresh token as the old code makes it: 128 lowercase hex digits.
const REFRESH_TOKEN = '[0-9a-f]{128}';

beforeEach(async () => {
  await restoreSnapshot();
});

// The stored password of a user, read from the database.
function passwordOf(userId: string) {
  return rows(`SELECT id, password FROM "user" WHERE id = ${userId}`);
}

// The account signs in with the old password, changes its password with its own token, and signs in
// with the old and the new one. The earlier token and refresh token are used after the change, and
// a PUT without a password runs last.
async function capture() {
  const account = await makeAccount({
    roles: ['ROLE_USER_LIST', 'ROLE_USER_UPDATE'],
    active: true,
  });
  const userId = account.userId;
  await runSql(`UPDATE "user" SET username = '${EMAIL}', email = '${EMAIL}' WHERE id = ${userId}`);

  const signedIn = await signIn(EMAIL, OLD_PASSWORD);
  const earlier = signedIn.body as { token: string; refresh_token: string };
  const passwordAfterCreate = await passwordOf(userId);

  const changed = await send(`/users/${userId}`, {
    method: 'PUT',
    body: { plainPassword: NEW_PASSWORD },
    token: earlier.token,
    headers: JSON_HEADERS,
  });
  const passwordAfterChange = await passwordOf(userId);
  const oldSignIn = await signIn(EMAIL, OLD_PASSWORD);
  const newSignIn = await signIn(EMAIL, NEW_PASSWORD);
  const newToken = (newSignIn.body as { token: string }).token;

  const listed = await send('/users', { token: earlier.token, headers: JSON_HEADERS });
  const refreshedApi = await send('/api/token/refresh', {
    method: 'POST',
    body: { refresh_token: earlier.refresh_token },
    headers: JSON_HEADERS,
  });
  const refreshedFrontend = await send('/frontend/token/refresh', {
    method: 'POST',
    body: { refresh_token: earlier.refresh_token },
    headers: JSON_HEADERS,
  });

  const renamed = await send(`/users/${userId}`, {
    method: 'PUT',
    body: { name: 'Renamed password user' },
    token: newToken,
    headers: JSON_HEADERS,
  });
  const passwordAfterRename = await passwordOf(userId);
  const finalSignIn = await signIn(EMAIL, NEW_PASSWORD);

  return {
    signedIn: answer(signedIn),
    passwordAfterCreate,
    changed: answer(changed),
    passwordAfterChange,
    oldSignIn: answer(oldSignIn),
    newSignIn: answer(newSignIn),
    listedWithEarlierToken: answer(listed),
    refreshApi: answer(refreshedApi),
    refreshFrontend: answer(refreshedFrontend),
    renamed: answer(renamed),
    passwordAfterRename,
    finalSignIn: answer(finalSignIn),
    refreshTokens: await rows('SELECT * FROM refresh_tokens ORDER BY id'),
    history: await addedHistory(),
  };
}

// The sign-in answers keep their roles unordered, and their token and refresh token are replaced.
const SIGN_INS = ['signedIn', 'newSignIn', 'finalSignIn'];

function rulesOf(): Rule[] {
  const hashes = ['passwordAfterCreate', 'passwordAfterChange', 'passwordAfterRename'];
  return [
    ...SIGN_INS.flatMap(loginRules),
    ...hashes.map((at): Rule => ({ field: `${at}.*.password`, form: 'hash' })),
    { field: 'refreshTokens.*.refresh_token', form: 'random', pattern: REFRESH_TOKEN },
    timeRule('refreshTokens.*.valid'),
    ...historyRules('history'),
    ...bodyTimes(['changed.body', 'renamed.body', 'listedWithEarlierToken.body.*']),
    ...['refreshApi', 'refreshFrontend'].map((at): Rule => ({
      field: `${at}.body.detail`,
      form: 'random',
      pattern: ADDRESS_PATTERN,
    })),
  ];
}

function optionsOf() {
  return {
    rules: rulesOf(),
    unordered: SIGN_INS.flatMap((at) => [`${at}.body.roles`, `${at}.body.token.claims.roles`]),
  };
}

describe('the password change of a user', () => {
  it('changes the password through its own update, and keeps the earlier tokens and the hash of an update without one', async () => {
    await row('accounts-password-change', capture, optionsOf());
  });
});
