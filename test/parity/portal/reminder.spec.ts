import { beforeEach, it } from 'vitest';
import { mailsAfter } from '../harness/mail.mjs';
import { row } from '../harness/row.mjs';
import { send } from '../http.mjs';
import { restoreSnapshot } from '../snapshot.mjs';
import { answerOf, CLIENT, clientsWhere, setActive, setTokenAge } from './fixtures.mjs';
import type { Rule } from '../harness/normalise.mjs';

// POST /frontend/remind/password and its reminder mail. The handler stores a new random token and
// flushes it before it renders the mail, so the token is stored even when the mail's template fails.
const CLIENT_CLAUSE = `username = '${CLIENT}'`;
const REMIND = '/frontend/remind/password';
const STORED_TOKEN: Rule[] = [
  { field: 'clients.*.token', form: 'random', pattern: '[0-9a-f]{64}' },
];
const LINK_RULES: Rule[] = [
  { field: 'mails.*.html', form: 'random', pattern: '[0-9a-f]{64}' },
  { field: 'mails.*.text', form: 'random', pattern: '[0-9a-f]{64}' },
];

beforeEach(restoreSnapshot);

function remind(body: unknown, headers: Record<string, string> = {}) {
  return send(REMIND, { method: 'POST', body, headers });
}

it('stores a reset token for the client and answers the template error', async () => {
  await row(
    'portal-route-api-clients-remindPassword-item',
    async () => ({
      answer: answerOf(await remind({ username: CLIENT })),
      clients: await clientsWhere(CLIENT_CLAUSE),
    }),
    { rules: STORED_TOKEN },
  );
});

it('refuses a username that no client has, on the username field', async () => {
  await row('portal-reminder-unknown-username', async () =>
    answerOf(await remind({ username: 'nobody@example.test' })),
  );
});

it('refuses a blank username', async () => {
  await row('portal-reminder-blank-username', async () => answerOf(await remind({ username: '' })));
});

it('refuses a username that is not an email', async () => {
  await row('portal-reminder-non-email-username', async () =>
    answerOf(await remind({ username: 'not-an-email' })),
  );
});

it('refuses a body with no username', async () => {
  await row('portal-reminder-missing-username', async () => answerOf(await remind({})));
});

it('stores a reset token for an inactive client too', async () => {
  await setActive(CLIENT, false);
  await row(
    'portal-reminder-inactive-client',
    async () => ({
      answer: answerOf(await remind({ username: CLIENT })),
      clients: await clientsWhere(CLIENT_CLAUSE),
    }),
    { rules: STORED_TOKEN },
  );
});

it('replaces the link token of a client whose token is 23 hours old', async () => {
  await setTokenAge(CLIENT, 23);
  await row(
    'portal-reminder-repeat-23h',
    async () => ({
      answer: answerOf(await remind({ username: CLIENT })),
      clients: await clientsWhere(CLIENT_CLAUSE),
    }),
    { rules: STORED_TOKEN },
  );
});

it('replaces the link token of a client whose token is 25 hours old', async () => {
  await setTokenAge(CLIENT, 25);
  await row(
    'portal-reminder-repeat-25h',
    async () => ({
      answer: answerOf(await remind({ username: CLIENT })),
      clients: await clientsWhere(CLIENT_CLAUSE),
    }),
    { rules: STORED_TOKEN },
  );
});

it('answers the reminder in Polish like in English', async () => {
  await row('portal-reminder-language-pl', async () =>
    answerOf(await remind({ username: CLIENT }, { 'accept-language': 'pl' })),
  );
});

it('answers the reminder in German', async () => {
  await row('portal-reminder-language-de', async () =>
    answerOf(await remind({ username: CLIENT }, { 'accept-language': 'de' })),
  );
});

it('answers the reminder in Ukrainian', async () => {
  await row('portal-reminder-language-ua', async () =>
    answerOf(await remind({ username: CLIENT }, { 'accept-language': 'ua' })),
  );
});

it('leads the stored token to the sign-in by link', async () => {
  await row(
    'portal-reminder-stored-token-leads-to-login',
    async () => {
      const reminder = answerOf(await remind({ username: CLIENT }));
      const [client] = await clientsWhere(CLIENT_CLAUSE);
      const link = answerOf(await send(`/frontend/login/${String(client.token)}`));
      return { reminder, link };
    },
    { rules: [{ field: 'link.body.token', form: 'token' }] },
  );
});

it('sends no reminder mail, and the answer is the one of the reminder', async () => {
  await row(
    'portal-mail-password-reminder',
    async () => {
      const sent = { answer: null as unknown };
      const mails = await mailsAfter(async () => {
        sent.answer = answerOf(await remind({ username: CLIENT }));
      });
      return { answer: sent.answer, mails };
    },
    { rules: LINK_RULES },
  );
});
