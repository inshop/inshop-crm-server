import { beforeEach, it } from 'vitest';
import { rows } from '../harness/database.mjs';
import { row } from '../harness/row.mjs';
import { send } from '../http.mjs';
import {
  answerOf,
  CLIENT,
  clientsWhere,
  expiredTokenFor,
  PASSWORD,
  restoreKnownClient,
  setActive,
  tokenFor,
} from './fixtures.mjs';

// GET and PUT /frontend/profile/me: the signed-in client's own record. The PUT route has no id in
// its path, and the old API answers 404 "Invalid identifier value" to it, so no PUT below reaches
// its validation or writes a record. The rows record that answer as it is.
const PROFILE = '/frontend/profile/me';

beforeEach(restoreKnownClient);

function put(body: unknown, token?: string) {
  return send(PROFILE, { method: 'PUT', body, token });
}

// The client rows of the two clients the profile specs touch, read without the times.
function bothClients() {
  return clientsWhere('id in (1, 2)');
}

function contactsOf(clientIds: string) {
  return rows(
    `select id, client_id, value from contact where client_id in (${clientIds}) order by id`,
  );
}

function addressesOf(clientIds: string) {
  return rows(
    `select id, client_id, city, street, is_active from address where client_id in (${clientIds}) order by id`,
  );
}

it('answers the signed-in client its own record', async () => {
  const token = await tokenFor(CLIENT, PASSWORD);
  await row('portal-route-api-clients-clientGet-item', async () =>
    answerOf(await send(PROFILE, { token })),
  );
});

it('answers the PUT of the signed-in client with the 404 of the route', async () => {
  const token = await tokenFor(CLIENT, PASSWORD);
  await row('portal-route-api-clients-clientPut-item', async () => ({
    answer: answerOf(await put({ name: 'Renamed Person', username: CLIENT }, token)),
    clients: await clientsWhere(`username = '${CLIENT}'`),
  }));
});

it('refuses an anonymous GET and PUT of the profile', async () => {
  await row('portal-access-rights', async () => ({
    get: answerOf(await send(PROFILE)),
    put: answerOf(await put({ name: 'Renamed Person' })),
  }));
});

it('refuses a token that is not a JWT', async () => {
  await row('portal-profile-malformed-token', async () =>
    answerOf(await send(PROFILE, { token: 'not.a.token' })),
  );
});

it('refuses the admin token on the client profile', async () => {
  const admin = await send('/login', {
    method: 'POST',
    body: { username: 'demo', password: 'demo' },
  });
  const token = (admin.body as { token: string }).token;
  await row('portal-profile-admin-token', async () => answerOf(await send(PROFILE, { token })));
});

it('answers the profile of an inactive client with a valid token', async () => {
  const token = await tokenFor(CLIENT, PASSWORD);
  await setActive(CLIENT, false);
  await row('portal-profile-inactive-token', async () => answerOf(await send(PROFILE, { token })));
});

it('refuses a token whose expiry is an hour before the clock', async () => {
  const token = await expiredTokenFor(CLIENT);
  await row('portal-profile-expired-token', async () => answerOf(await send(PROFILE, { token })));
});

it('answers a blank name on the PUT with the 404 of the route', async () => {
  const token = await tokenFor(CLIENT, PASSWORD);
  await row('portal-profile-put-blank-name', async () =>
    answerOf(await put({ name: '', username: CLIENT }, token)),
  );
});

it('answers an invalid email on the PUT with the 404 of the route', async () => {
  const token = await tokenFor(CLIENT, PASSWORD);
  await row('portal-profile-put-invalid-email', async () =>
    answerOf(await put({ name: 'Renamed Person', username: 'not-an-email' }, token)),
  );
});

it('answers a PUT of the fields a client must not change, and changes nothing', async () => {
  const token = await tokenFor(CLIENT, PASSWORD);
  await row('portal-profile-put-protected-fields', async () => ({
    answer: answerOf(
      await put(
        {
          name: 'Renamed Person',
          username: 'changed@example.test',
          isActive: false,
          password: 'x',
          token: 'x',
        },
        token,
      ),
    ),
    clients: await clientsWhere(`username = '${CLIENT}'`),
  }));
});

it('answers a PUT with own contacts added, changed and removed, and changes nothing', async () => {
  const token = await tokenFor(CLIENT, PASSWORD);
  // The second contact of client 1 is left out of the list, which asks for its removal.
  await row('portal-profile-put-nested-own', async () => {
    const answer = answerOf(
      await put(
        {
          name: 'Renamed Person',
          username: CLIENT,
          contacts: [{ id: 1, value: 'changed@example.test' }, { value: 'added@example.test' }],
        },
        token,
      ),
    );
    const [contacts, addresses] = await Promise.all([contactsOf('1'), addressesOf('1')]);
    return { answer, contacts, addresses };
  });
});

it('answers a PUT naming another client, and changes no record of either client', async () => {
  const token = await tokenFor(CLIENT, PASSWORD);
  await row('portal-profile-put-other-client-records', async () => {
    const answer = answerOf(
      await put(
        {
          id: 2,
          name: 'Renamed Person',
          username: CLIENT,
          contacts: [{ id: 3, value: 'changed@example.test' }],
          addresses: [{ id: 1, city: 'Changed' }],
        },
        token,
      ),
    );
    const [clients, contacts, addresses] = await Promise.all([
      bothClients(),
      contactsOf('1, 2'),
      addressesOf('1, 2'),
    ]);
    return { answer, clients, contacts, addresses };
  });
});
