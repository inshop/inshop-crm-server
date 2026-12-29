import { beforeEach, it } from 'vitest';
import { execute } from '../harness/database.mjs';
import { row } from '../harness/row.mjs';
import { send } from '../http.mjs';
import { runIn } from '../services.mjs';
import {
  answerOf,
  CLIENT,
  EXCEPTION_ADDRESS,
  hoursBefore,
  PASSWORD,
  refreshTokens,
  restoreKnownClient,
  setActive,
  signIn,
  storeRefreshToken,
} from './fixtures.mjs';
import type { Rule } from '../harness/normalise.mjs';

// The refresh routes: /frontend/token/refresh (the gesdinet bundle's refresh, under the frontend
// firewall), /api/token/refresh (named in the bundle's routes file) and the bundle's clear command.
const REFRESH = '/frontend/token/refresh';
const RULES: Rule[] = [
  { field: 'tokens.*.refresh_token', form: 'random', pattern: '[0-9a-f]{128}' },
];

beforeEach(restoreKnownClient);

// Signs the client in and returns the refresh token of the answer.
async function refreshTokenFor(username: string, password: string): Promise<string> {
  const answer = await signIn({ username, password });
  return (answer.body as { refresh_token: string }).refresh_token;
}

function refresh(body: unknown, method = 'POST', path = REFRESH) {
  return send(path, { method, body });
}

it('answers the refresh of a live refresh token and stores the new one', async () => {
  const refreshToken = await refreshTokenFor(CLIENT, PASSWORD);
  await row(
    'portal-route-gesdinet-jwt-refresh-token',
    async () => ({
      answer: answerOf(await refresh({ refresh_token: refreshToken })),
      tokens: await refreshTokens(),
    }),
    { rules: RULES },
  );
});

it('answers a GET on the refresh route', async () => {
  await row('portal-refresh-get', async () => answerOf(await send(REFRESH)));
});

it('refuses a refresh with no token', async () => {
  await row('portal-refresh-missing-token', async () => answerOf(await refresh({})));
});

it('refuses a refresh token that no client holds', async () => {
  await row('portal-refresh-unknown-token', async () =>
    answerOf(await refresh({ refresh_token: '0'.repeat(128) })),
  );
});

it('refuses an expired refresh token', async () => {
  const refreshToken = await refreshTokenFor(CLIENT, PASSWORD);
  await execute(
    `update refresh_tokens set valid = '${hoursBefore(1)}' where refresh_token = '${refreshToken}'`,
  );
  await row(
    'portal-refresh-expired-token',
    async () => ({
      answer: answerOf(await refresh({ refresh_token: refreshToken })),
      tokens: await refreshTokens(),
    }),
    { rules: RULES },
  );
});

it('answers the second use of a refresh token the same way', async () => {
  const refreshToken = await refreshTokenFor(CLIENT, PASSWORD);
  await row(
    'portal-refresh-used-twice',
    async () => {
      await refresh({ refresh_token: refreshToken });
      return {
        second: answerOf(await refresh({ refresh_token: refreshToken })),
        tokens: await refreshTokens(),
      };
    },
    { rules: RULES },
  );
});

it('refuses the refresh of a client made inactive', async () => {
  const refreshToken = await refreshTokenFor(CLIENT, PASSWORD);
  await setActive(CLIENT, false);
  await row('portal-refresh-inactive-client', async () =>
    answerOf(await refresh({ refresh_token: refreshToken })),
  );
});

it('refuses the refresh token of the admin account on the client route', async () => {
  const admin = await send('/login', {
    method: 'POST',
    body: { username: 'demo', password: 'demo' },
  });
  const refreshToken = (admin.body as { refresh_token: string }).refresh_token;
  await row('portal-refresh-admin-token-client-route', async () =>
    answerOf(await refresh({ refresh_token: refreshToken })),
  );
});

it('answers the refresh on the API address', async () => {
  const refreshToken = await refreshTokenFor(CLIENT, PASSWORD);
  await row(
    'portal-route-api-token-refresh',
    async () =>
      answerOf(await refresh({ refresh_token: refreshToken }, 'POST', '/api/token/refresh')),
    { rules: EXCEPTION_ADDRESS },
  );
});

it('clears the expired refresh token and keeps the live one', async () => {
  await refreshTokenFor(CLIENT, PASSWORD);
  await storeRefreshToken('e'.repeat(128), hoursBefore(1));
  await row(
    'portal-background-clear-refresh-tokens',
    async () => {
      const cleared = await runIn('legacy-php', [
        'php',
        '/var/www/bin/console',
        'gesdinet:jwt:clear',
      ]);
      return {
        exitCode: cleared.exitCode,
        stdout: cleared.stdout,
        stderr: cleared.stderr,
        tokens: await refreshTokens(),
      };
    },
    { rules: RULES },
  );
});
