import { describe, it } from 'vitest';
import { mailsAfter } from '../../../../parity/harness/mail.mjs';
import { row } from '../../../../parity/harness/row.mjs';
import { rows } from '../../../../parity/harness/database.mjs';
import { send } from '../../../../parity/http.mjs';

// The rows of the report proof: one row of each of the eleven groups, each answered by its own path
// of the fake old system, and one joint row, whose answer, database rows and mail come together.
const GROUPS = [
  'api',
  'pages',
  'access',
  'commands',
  'background',
  'data',
  'files',
  'outbound',
  'scenarios',
  'settings',
  'speed',
];

describe('the groups', () => {
  for (const group of GROUPS) {
    it(`answers the ${group} row`, async () => {
      await row(`area-${group}`, async () => {
        const answer = await send(`/${group}`);
        return { status: answer.status, body: answer.body };
      });
    });
  }
});

it('answers the joint row with its answer, its database rows and its mail', async () => {
  await row('area-together', async () => {
    let answer: { status: number; body: unknown } | undefined;
    const mails = await mailsAfter(async () => {
      const reply = await send('/together', { method: 'POST' });
      answer = { status: reply.status, body: reply.body };
    });
    const stored = await rows('select id, name, total from invoices order by id');
    return { answer, rows: stored, mails };
  });
});
