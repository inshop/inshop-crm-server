import { beforeEach, describe, it } from 'vitest';
import { row } from '../harness/row.mjs';
import { send } from '../http.mjs';
import { restoreSnapshot } from '../snapshot.mjs';
import {
  answerOf,
  CLIENT,
  clientsWhere,
  hoursFromClock,
  PASSWORD,
  refreshTokens,
  storeRefreshToken,
} from './fixtures.mjs';
import type { Rule } from '../harness/normalise.mjs';

// Scenario rows: several portal routes in one flow, each step on the answer of the step before.
const NEW = 'new.person@example.test';
const LIVE_REFRESH_TOKEN = 'a'.repeat(128);
const RULES: Rule[] = [
  { field: 'steps.*.body.token', form: 'token' },
  { field: 'tokens.*.refresh_token', form: 'random', pattern: '[0-9a-f]{128}' },
  { field: 'clients.*.token', form: 'random', pattern: '[0-9a-f]{64}' },
];

beforeEach(restoreSnapshot);

it('stops the sign-up flow at the sign-up, since no client is stored to follow a link of', async () => {
  await row('portal-scenario-sign-up-confirm-profile', async () => {
    const signUp = await send('/frontend/signup', {
      method: 'POST',
      body: { name: 'New Person', username: NEW, plainPassword: PASSWORD },
    });
    return {
      answer: answerOf(signUp),
      clients: await clientsWhere(`username = '${NEW}'`),
    };
  });
});

describe('the reminder flow', () => {
  // The refresh token a sign-in stores for the client, valid for the bundle's 8 hours. The spec
  // writes it itself: no sign-in issues it, so the flow does not pay for the sign-in's password check
  // inside its own time.
  beforeEach(() => storeRefreshToken(LIVE_REFRESH_TOKEN, hoursFromClock(8)));

  it('follows the reminder, its stored link, the profile PUT, the refresh and the profile read', async () => {
    await row(
      'portal-scenario-reminder-link-refresh-profile',
      async () => {
        const steps: unknown[] = [];
        const reminder = await send('/frontend/remind/password', {
          method: 'POST',
          body: { username: CLIENT },
        });
        steps.push({ name: 'reminder', ...answerOf(reminder) });
        const [client] = await clientsWhere(`username = '${CLIENT}'`);
        const link = await send(`/frontend/login/${String(client.token)}`);
        const linked = answerOf(link);
        const token = (link.body as { token: string }).token;
        steps.push({ name: 'link', ...linked });
        const put = await send('/frontend/profile/me', {
          method: 'PUT',
          token,
          body: { name: 'Renamed Person', username: CLIENT },
        });
        steps.push({ name: 'put', ...answerOf(put) });
        const refreshed = await send('/frontend/token/refresh', {
          method: 'POST',
          body: { refresh_token: LIVE_REFRESH_TOKEN },
        });
        steps.push({ name: 'refresh', ...answerOf(refreshed) });
        const profile = await send('/frontend/profile/me', { token });
        steps.push({ name: 'profile', ...answerOf(profile) });
        const [clients, tokens] = await Promise.all([
          clientsWhere(`username = '${CLIENT}'`),
          refreshTokens(),
        ]);
        return { steps, clients, tokens };
      },
      { rules: RULES },
    );
  });
});
