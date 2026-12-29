import { beforeEach, describe, it } from 'vitest';
import { rows, runSql } from '../harness/database.mjs';
import type { Options } from '../harness/normalise.mjs';
import { row } from '../harness/row.mjs';
import { send } from '../http.mjs';
import { restoreSnapshot } from '../snapshot.mjs';
import {
  ADDRESS_PATTERN,
  answer,
  JSON_ACCEPT,
  loginRules,
  REFRESH_TOKEN,
  signIn,
  STORED_REFRESH_TOKENS,
} from './session.js';

// Each test starts from the restored snapshot, so the refresh rows it reads are its own.
beforeEach(async () => {
  await restoreSnapshot();
});

type Sent = Awaited<ReturnType<typeof send>>;
// One attempt at a refresh address, with the token of the case.
type Attempt = (token: string) => Promise<Sent>;

// A token that no sign-in made.
const UNKNOWN_TOKEN = '0'.repeat(128);

const OPTIONS: Options = {
  rules: [
    ...loginRules('*.signIn'),
    { field: '*.rows.*.refresh_token', form: 'random', pattern: REFRESH_TOKEN },
    { field: '*.refresh.*.body.detail', form: 'random', pattern: ADDRESS_PATTERN },
    // An error of a query-string attempt may print its request URI, which holds the token.
    { field: '*.refresh.*.body.detail', form: 'random', pattern: REFRESH_TOKEN },
  ],
  unordered: ['*.signIn.body.roles', '*.signIn.body.token.claims.roles'],
};

describe('the refresh addresses', () => {
  it('records the api refresh address as it behaves', async () => {
    await row('accounts-token-refresh-api', () => captureRefresh('/api/token/refresh'), OPTIONS);
  });

  it('records the frontend refresh address as it behaves', async () => {
    await row(
      'accounts-token-refresh-frontend',
      () => captureRefresh('/frontend/token/refresh'),
      OPTIONS,
    );
  });
});

// The cases of one refresh address. Each case signs in as demo for its own token; the rows after
// each case show what the address wrote.
async function captureRefresh(address: string) {
  const json: Attempt = (token) =>
    send(address, { method: 'POST', body: { refresh_token: token }, headers: JSON_ACCEPT });
  const form: Attempt = (token) =>
    send(address, {
      method: 'POST',
      rawBody: `refresh_token=${token}`,
      headers: { ...JSON_ACCEPT, 'content-type': 'application/x-www-form-urlencoded' },
    });
  const query: Attempt = (token) =>
    send(`${address}?refresh_token=${token}`, { headers: JSON_ACCEPT });
  const unknown: Attempt = () => json(UNKNOWN_TOKEN);
  const none: Attempt = () => send(address, { method: 'POST', body: {}, headers: JSON_ACCEPT });
  return {
    validJson: await refreshCase([json]),
    validForm: await refreshCase([form]),
    validQuery: await refreshCase([query]),
    reused: await refreshCase([json, json]),
    unknown: await refreshCase([unknown]),
    none: await refreshCase([none]),
    expired: await refreshCase([json], true),
  };
}

// One case: a fresh sign-in for its token, the attempts with that token, then the stored rows.
// `expire` moves the token's row into the past before the attempts.
async function refreshCase(attempts: Attempt[], expire = false) {
  const login = await signIn('demo', 'demo');
  const token = (login.body as { refresh_token: string }).refresh_token;
  if (expire) {
    await runSql(`update refresh_tokens set valid = '2000-01-01' where refresh_token = '${token}'`);
  }
  const refresh: Array<ReturnType<typeof answer>> = [];
  for (const attempt of attempts) {
    refresh.push(answer(await attempt(token)));
  }
  return { signIn: answer(login), refresh, rows: await rows(STORED_REFRESH_TOKENS) };
}
