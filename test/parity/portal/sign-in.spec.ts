import { beforeEach, it } from 'vitest';
import { row } from '../harness/row.mjs';
import { send } from '../http.mjs';
import {
  answerOf,
  CLIENT,
  EXCEPTION_ADDRESS,
  PASSWORD,
  refreshTokens,
  restoreKnownClient,
  setActive,
  signIn,
} from './fixtures.mjs';
import type { Rule } from '../harness/normalise.mjs';

// POST /frontend/login: the client sign-in, its refusals and the refresh token it stores.
const LOGIN = '/frontend/login';
const ANSWER_RULES: Rule[] = [
  { field: 'body.token', form: 'token' },
  { field: 'body.refresh_token', form: 'random', pattern: '[0-9a-f]{128}' },
];

beforeEach(restoreKnownClient);

it('answers a token and a refresh token to an active client with the right password', async () => {
  await row(
    'portal-route-client-login',
    async () => answerOf(await signIn({ username: CLIENT, password: PASSWORD })),
    { rules: ANSWER_RULES },
  );
});

it('stores one refresh token for the client that signed in', async () => {
  await row(
    'portal-table-refresh-tokens',
    async () => {
      await signIn({ username: CLIENT, password: PASSWORD });
      return { tokens: await refreshTokens() };
    },
    { rules: [{ field: 'tokens.*.refresh_token', form: 'random', pattern: '[0-9a-f]{128}' }] },
  );
});

it('refuses a wrong password with the failure answer', async () => {
  await row('portal-login-wrong-password', async () =>
    answerOf(await signIn({ username: CLIENT, password: 'wrong-password' })),
  );
});

it('refuses a username that no client has', async () => {
  await row('portal-login-unknown-username', async () =>
    answerOf(await signIn({ username: 'nobody@example.test', password: PASSWORD })),
  );
});

it('refuses a body with no fields', async () => {
  await row('portal-login-missing-fields', async () => answerOf(await signIn({})));
});

it('refuses a body with blank fields', async () => {
  await row('portal-login-blank-fields', async () =>
    answerOf(await signIn({ username: '', password: '' })),
  );
});

it('refuses a malformed JSON body', async () => {
  await row('portal-login-malformed-json', async () =>
    answerOf(await send(LOGIN, { method: 'POST', body: '{"username":' })),
  );
});

it('refuses a form body sent with the wrong content type', async () => {
  await row('portal-login-wrong-content-type', async () =>
    answerOf(
      await send(LOGIN, {
        method: 'POST',
        headers: { 'content-type': 'application/x-www-form-urlencoded' },
        body: `username=${CLIENT}&password=${PASSWORD}`,
      }),
    ),
  );
});

it('does not answer a GET on the sign-in route', async () => {
  await row('portal-login-wrong-method', async () => answerOf(await send(LOGIN)), {
    rules: EXCEPTION_ADDRESS,
  });
});

it('refuses an inactive client with the right password', async () => {
  await setActive(CLIENT, false);
  await row('portal-login-inactive-right-password', async () =>
    answerOf(await signIn({ username: CLIENT, password: PASSWORD })),
  );
});

it('refuses an inactive client with the wrong password', async () => {
  await setActive(CLIENT, false);
  await row('portal-login-inactive-wrong-password', async () =>
    answerOf(await signIn({ username: CLIENT, password: 'wrong-password' })),
  );
});

it('refuses the admin account on the client route', async () => {
  await row('portal-login-admin-user', async () =>
    answerOf(await signIn({ username: 'demo', password: 'demo' })),
  );
});

it('answers a CORS preflight of the sign-in route', async () => {
  await row('portal-login-cors-preflight', async () =>
    answerOf(
      await send(LOGIN, {
        method: 'OPTIONS',
        headers: {
          origin: 'https://portal.example.test',
          'access-control-request-method': 'POST',
          'access-control-request-headers': 'content-type',
        },
      }),
    ),
  );
});

it('refuses a username that is not a string', async () => {
  await row('portal-login-non-string-username', async () =>
    answerOf(await signIn({ username: 12, password: PASSWORD })),
  );
});
