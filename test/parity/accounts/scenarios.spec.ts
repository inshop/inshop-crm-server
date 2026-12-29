import { beforeEach, describe, expect, it } from 'vitest';
import { row } from '../harness/row.mjs';
import { send } from '../http.mjs';
import { restoreSnapshot } from '../snapshot.mjs';
import { answer, loginRules, makeAccount, signIn, timeRule } from './session.js';

// A sign-in writes rows, so each test starts from the restored snapshot, and the accounts a test
// needs are made after the restore.
beforeEach(async () => {
  await restoreSnapshot();
});

describe('the accounts scenarios', () => {
  it('signs in as demo, then reads the user list with the token', async () => {
    await row(
      'accounts-scenario-sign-in-then-list',
      async () => {
        const signed = await signIn('demo', 'demo');
        const { token } = signed.body as { token: string };
        const users = await send('/users', { token });
        return { signIn: answer(signed), users: answer(users) };
      },
      {
        rules: [
          ...loginRules('signIn'),
          timeRule('users.body.hydra:member.*.createdAt'),
          timeRule('users.body.hydra:member.*.updatedAt'),
          timeRule('users.body.hydra:member.*.groups.*.createdAt'),
          timeRule('users.body.hydra:member.*.groups.*.updatedAt'),
          { field: 'users.body.hydra:member.*.password', form: 'hash' },
        ],
        unordered: ['signIn.body.roles', 'signIn.body.token.claims.roles'],
      },
    );
  });

  describe('an account made for the test', () => {
    let username = '';

    beforeEach(async () => {
      ({ username } = await makeAccount({ roles: [], active: true }));
    });

    it('signs in as the account that makeAccount made', async () => {
      const signed = await signIn(username, 'demo');

      expect(signed.status).toBe(200);
      const body = signed.body as { token?: unknown };
      expect(typeof body.token).toBe('string');
    });
  });
});
