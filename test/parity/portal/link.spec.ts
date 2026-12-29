import { beforeEach, it } from 'vitest';
import { execute } from '../harness/database.mjs';
import { row } from '../harness/row.mjs';
import { send } from '../http.mjs';
import { restoreSnapshot } from '../snapshot.mjs';
import {
  answerOf,
  CLIENT,
  clientsWhere,
  EXCEPTION_ADDRESS,
  setActive,
  setTokenAge,
} from './fixtures.mjs';
import type { Rule } from '../harness/normalise.mjs';

// GET /frontend/login/{token}: the sign-in through the link of the confirmation or reminder mail.
// The old code accepts a link token that is at most one day old (ClientLoginByTokenCollectionAction).
const TOKEN = '9553010621259'; // the link token the snapshot holds for CLIENT
const CLIENT_CLAUSE = `username = '${CLIENT}'`;
const TOKEN_RULES: Rule[] = [{ field: 'body.token', form: 'token' }];

beforeEach(restoreSnapshot);

function follow(token: string) {
  return send(`/frontend/login/${token}`);
}

it('answers a token for the client of a valid link', async () => {
  await row(
    'portal-route-api-clients-loginByToken-item',
    async () => ({
      answer: answerOf(await follow(TOKEN)),
      clients: await clientsWhere(CLIENT_CLAUSE),
    }),
    { rules: TOKEN_RULES },
  );
});

it('refuses a link token that no client has', async () => {
  await row('portal-link-unknown-token', async () => answerOf(await follow('0000000000000')));
});

it('refuses an empty link token', async () => {
  await row('portal-link-empty-token', async () => answerOf(await send('/frontend/login/')), {
    rules: EXCEPTION_ADDRESS,
  });
});

it('answers a link token that is used twice, each time', async () => {
  await row(
    'portal-link-used-twice',
    async () => ({
      first: answerOf(await follow(TOKEN)),
      second: answerOf(await follow(TOKEN)),
    }),
    {
      rules: [
        { field: 'first.body.token', form: 'token' },
        { field: 'second.body.token', form: 'token' },
      ],
    },
  );
});

it('answers a link token created 23 hours ago', async () => {
  await setTokenAge(CLIENT, 23);
  await row(
    'portal-link-aged-23h',
    async () => ({
      answer: answerOf(await follow(TOKEN)),
      clients: await clientsWhere(CLIENT_CLAUSE),
    }),
    { rules: TOKEN_RULES },
  );
});

it('refuses a link token created 25 hours ago', async () => {
  await setTokenAge(CLIENT, 25);
  await row('portal-link-aged-25h', async () => ({
    answer: answerOf(await follow(TOKEN)),
    clients: await clientsWhere(CLIENT_CLAUSE),
  }));
});

it('answers an inactive client with a valid link and activates it', async () => {
  await setActive(CLIENT, false);
  await row(
    'portal-link-inactive-client',
    async () => ({
      answer: answerOf(await follow(TOKEN)),
      clients: await clientsWhere(CLIENT_CLAUSE),
    }),
    { rules: TOKEN_RULES },
  );
});

it('refuses a link whose client has no token', async () => {
  await execute(`update client set token = null where username = '${CLIENT}'`);
  await row('portal-link-cleared-token', async () => answerOf(await follow(TOKEN)));
});
