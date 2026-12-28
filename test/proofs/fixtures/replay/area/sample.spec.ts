import { it } from 'vitest';
import { row } from '../../../../parity/harness/row.mjs';
import { send } from '../../../../parity/http.mjs';

// The sample row of the replay proof. Its answer holds a token, a link to the target, a list the
// old system does not order, with a password hash in each item.
it('answers the sample row', async () => {
  await row(
    'area-sample',
    async () => {
      const answer = await send('/sample');
      return { status: answer.status, body: answer.body };
    },
    {
      rules: [
        { field: 'body.token', form: 'token' },
        { field: 'body.link', form: 'address' },
        { field: 'body.items.*.password', form: 'hash' },
      ],
      unordered: ['body.items'],
    },
  );
});
