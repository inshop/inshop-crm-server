import { beforeAll, beforeEach, it } from 'vitest';
import { rows } from '../harness/database.mjs';
import { timeRules } from '../harness/normalise.mjs';
import { row } from '../harness/row.mjs';
import { signIn } from '../harness/sign-in.mjs';
import { restoreSnapshot } from '../snapshot.mjs';
import { answerOf } from './scenario.js';

// A value added through the dictionary's route is offered by its list, and a client record can
// choose it. The scenario adds a country, finds it in GET /countries, posts a client, then posts an
// address of that client that names the country by its IRI, and reads back the address row that
// stores the reference. The client route does not take the address's fields, so the address goes
// through its own route.
const CLIENT_USERNAME = 'value-listed@example.test';

let token = '';
beforeAll(async () => {
  token = await signIn();
});
beforeEach(() => restoreSnapshot());

async function valueListed() {
  const created = await answerOf('/countries', {
    method: 'POST',
    token,
    body: { name: 'Atlantis' },
  });
  const countryId = (created.body as { id?: unknown } | null)?.id;
  const listed = await answerOf('/countries?name=Atlantis', { token });
  const client = await answerOf('/clients', {
    method: 'POST',
    token,
    body: {
      name: 'Value listed',
      username: CLIENT_USERNAME,
      plainPassword: 'value-listed-secret',
    },
  });
  const clientId = (client.body as { id?: unknown } | null)?.id;
  const address = await answerOf('/addresses', {
    method: 'POST',
    token,
    body: {
      client: `/clients/${String(clientId)}`,
      country: `/countries/${String(countryId)}`,
      city: 'Riga',
      street: 'Main',
      building: '1',
    },
  });
  const stored = await rows(
    `select a.id, a.client_id, a.country_id, a.city, a.street, a.building, c.username from address a join client c on c.id = a.client_id where c.username = '${CLIENT_USERNAME}' order by a.id`,
  );
  return { created, listed, client, address, stored };
}

it('dictionaries-scenario-value-listed', () =>
  row('dictionaries-scenario-value-listed', valueListed, { rules: timeRules() }));
