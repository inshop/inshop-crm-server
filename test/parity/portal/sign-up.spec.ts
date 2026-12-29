import { beforeEach, it } from 'vitest';
import { mailsAfter } from '../harness/mail.mjs';
import { row } from '../harness/row.mjs';
import { send } from '../http.mjs';
import { restoreSnapshot } from '../snapshot.mjs';
import { answerOf, clientsWhere } from './fixtures.mjs';
import type { Rule } from '../harness/normalise.mjs';

// POST /frontend/signup and its confirmation mail. The old templates sit in src/Resources/views
// while Twig reads templates/, so the mail is never rendered and never sent (see the rows' text).
const NEW = 'new.person@example.test';
const SIGN_UP = '/frontend/signup';
const LINK_RULES: Rule[] = [{ field: 'mails.*.html', form: 'random', pattern: '[0-9a-f]{64}' }];

beforeEach(restoreSnapshot);

function signUp(body: unknown, headers: Record<string, string> = {}) {
  return send(SIGN_UP, { method: 'POST', body, headers });
}

const VALID = { name: 'New Person', username: NEW, plainPassword: 'parity-password-1' };

it('answers the sign-up of a valid client and stores no client', async () => {
  await row('portal-route-api-clients-signup-collection', async () => ({
    answer: answerOf(await signUp(VALID)),
    clients: await clientsWhere(`username = '${NEW}'`),
  }));
});

it('refuses the sign-up with all violations at once', async () => {
  await row('portal-validation-rules', async () => ({
    answer: answerOf(await signUp({ name: '', username: 'not-an-email', plainPassword: '' })),
    clients: await clientsWhere(`username = 'not-an-email'`),
  }));
});

it('refuses a blank name', async () => {
  await row('portal-signup-blank-name', async () => answerOf(await signUp({ ...VALID, name: '' })));
});

it('refuses a blank username', async () => {
  await row('portal-signup-blank-username', async () =>
    answerOf(await signUp({ ...VALID, username: '' })),
  );
});

it('refuses a username that is not an email', async () => {
  await row('portal-signup-invalid-username', async () =>
    answerOf(await signUp({ ...VALID, username: 'not-an-email' })),
  );
});

it('refuses a blank password', async () => {
  await row('portal-signup-blank-password', async () =>
    answerOf(await signUp({ ...VALID, plainPassword: '' })),
  );
});

it('refuses a body with no password', async () => {
  await row('portal-signup-missing-password', async () =>
    answerOf(await signUp({ name: VALID.name, username: NEW })),
  );
});

it('gives a 256-character name the same answer as a valid one', async () => {
  await row('portal-signup-name-too-long', async () =>
    answerOf(await signUp({ ...VALID, name: 'n'.repeat(256) })),
  );
});

it('gives an existing username the same answer as a new one', async () => {
  await row('portal-signup-duplicate-username', async () =>
    answerOf(await signUp({ ...VALID, username: 'mara82@kautzer.biz' })),
  );
});

it('answers a sign-up that sets the fields a client must not set, and stores no client', async () => {
  await row('portal-signup-protected-fields', async () => ({
    answer: answerOf(
      await signUp({
        ...VALID,
        isActive: true,
        token: 'chosen-token',
        roles: ['ROLE_CLIENT_ADMIN'],
      }),
    ),
    clients: await clientsWhere(`username = '${NEW}'`),
  }));
});

it('refuses a sign-up that sets the id of a client', async () => {
  await row('portal-signup-protected-id', async () => ({
    answer: answerOf(await signUp({ ...VALID, id: 999 })),
    clients: await clientsWhere(`username = '${NEW}'`),
  }));
});

it("refuses a sign-up that names another client's contact", async () => {
  await row('portal-signup-protected-contacts', async () => ({
    answer: answerOf(await signUp({ ...VALID, contacts: [{ id: 3 }] })),
    clients: await clientsWhere(`username = '${NEW}'`),
  }));
});

it('answers the sign-up in Polish like in English', async () => {
  await row('portal-signup-language-pl', async () =>
    answerOf(await signUp(VALID, { 'accept-language': 'pl' })),
  );
});

it('answers the sign-up in German', async () => {
  await row('portal-signup-language-de', async () =>
    answerOf(await signUp(VALID, { 'accept-language': 'de' })),
  );
});

it('answers the sign-up in Ukrainian', async () => {
  await row('portal-signup-language-ua', async () =>
    answerOf(await signUp(VALID, { 'accept-language': 'ua' })),
  );
});

it('sends no confirmation mail, and the answer is the one of the sign-up', async () => {
  await row(
    'portal-mail-signup-confirmation',
    async () => {
      const sent = { answer: null as unknown };
      const mails = await mailsAfter(async () => {
        sent.answer = answerOf(await signUp(VALID));
      });
      return { answer: sent.answer, mails };
    },
    { rules: LINK_RULES },
  );
});
