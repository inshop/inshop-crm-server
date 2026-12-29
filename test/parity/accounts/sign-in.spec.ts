import { Buffer } from 'node:buffer';
import { beforeEach, describe, it } from 'vitest';
import type { Rule } from '../harness/normalise.mjs';
import { rows, runSql } from '../harness/database.mjs';
import { row } from '../harness/row.mjs';
import { send } from '../http.mjs';
import { runIn } from '../services.mjs';
import { restoreSnapshot } from '../snapshot.mjs';
import {
  ADDRESS_PATTERN,
  answer,
  JSON_ACCEPT,
  loginRules,
  makeAccount,
  REFRESH_TOKEN,
  signIn,
  STORED_REFRESH_TOKENS,
  timeRule,
  userListRules,
} from './session.js';

// A sign-in writes rows, so each test starts from the restored snapshot, and the accounts a test
// needs are made after the restore.
beforeEach(async () => {
  await restoreSnapshot();
});

// The bcrypt hash that a history row's data can hold.
const BCRYPT = '\\$2[aby]\\$\\d\\d\\$[./A-Za-z0-9]{53}';
// The expiry that the old code writes into a refresh token's history data, day-month-year and a
// time of day. Only the time of day is replaced, because it moves with the clock; the date stays,
// so a write that sets another expiry day still differs.
const OLD_TIME = '(?<=\\d{2}-\\d{2}-\\d{4} )\\d{2}:\\d{2}:\\d{2}';
// A compact JWT: three base64url parts.
const WHOLE_TOKEN = /^[\w-]+\.[\w-]+\.[\w-]+$/;

// Signs a token inside legacy-php with the old API's own key, from the header and claims it reads
// from stdin. Only the token is printed: the key and the passphrase are read here and never printed.
const SIGN_SCRIPT = `
$in = json_decode(stream_get_contents(STDIN), true);
$algorithm = ['RS256' => OPENSSL_ALGO_SHA256][$in['header']['alg']] ?? null;
if ($algorithm === null) { exit(2); }
preg_match('/^JWT_PASSPHRASE=(.*)$/m', file_get_contents('/var/www/.env'), $found);
$key = openssl_pkey_get_private('file:///var/www/config/jwt/private.pem', trim($found[1] ?? ''));
if ($key === false) { exit(3); }
function b64($bytes) { return rtrim(strtr(base64_encode($bytes), '+/', '-_'), '='); }
function enc($value) { return b64(json_encode($value, JSON_UNESCAPED_SLASHES)); }
$data = enc($in['header']).'.'.enc($in['claims']);
if (!openssl_sign($data, $signature, $key, $algorithm)) { exit(4); }
echo $data.'.'.b64($signature);
`;

// The rules of the history data at path `at`: a password hash, a refresh token and the expiry that
// the old code writes there are each replaced, so no secret stays in the record.
function historyDataRules(at: string): Rule[] {
  const field = `${at}.*.data`;
  return [
    { field, form: 'random', pattern: BCRYPT },
    { field, form: 'random', pattern: REFRESH_TOKEN },
    { field, form: 'random', pattern: OLD_TIME },
  ];
}

function decodePart(part: string): Record<string, unknown> {
  return JSON.parse(Buffer.from(part, 'base64url').toString('utf8')) as Record<string, unknown>;
}

// The token with its exp moved to its iat plus `offset` seconds, signed by legacy-php. Its header
// and its other claims are the token's own, so only the lifetime differs. The signed token is
// checked for its shape only; a failure names the exit code and nothing from the output.
async function tokenWithLifetime(token: string, offset: number): Promise<string> {
  const [headerPart, claimsPart] = token.split('.');
  const header = decodePart(headerPart);
  const claims = decodePart(claimsPart);
  const input = JSON.stringify({ header, claims: { ...claims, exp: Number(claims.iat) + offset } });
  const result = await runIn('legacy-php', ['php', '-r', SIGN_SCRIPT], { input });
  const signed = result.stdout.trim();
  if (result.exitCode !== 0 || !WHOLE_TOKEN.test(signed)) {
    throw new Error(`the token was not signed: exit code ${String(result.exitCode)}`);
  }
  return signed;
}

describe('admin sign-in', () => {
  it('answers the sign-in route as the old API does', async () => {
    await row(
      'accounts-route-login',
      async () => ({
        success: answer(await signIn('demo', 'demo')),
        wrongPassword: answer(await signIn('demo', 'wrong-password')),
        unknownUser: answer(await signIn('no-such-user', 'demo')),
        missingPassword: answer(
          await send('/login', { method: 'POST', body: { username: 'demo' } }),
        ),
        missingUsername: answer(
          await send('/login', { method: 'POST', body: { password: 'demo' } }),
        ),
        missingBoth: answer(await send('/login', { method: 'POST', body: {} })),
        malformed: answer(await send('/login', { method: 'POST', rawBody: '{"username":' })),
        getMethod: answer(await send('/login', { method: 'GET', headers: JSON_ACCEPT })),
        putMethod: answer(
          await send('/login', {
            method: 'PUT',
            body: { username: 'demo', password: 'demo' },
            headers: JSON_ACCEPT,
          }),
        ),
      }),
      {
        rules: [
          ...loginRules('success'),
          { field: '*.body.detail', form: 'random', pattern: ADDRESS_PATTERN },
        ],
        unordered: ['success.body.roles', 'success.body.token.claims.roles'],
      },
    );
  });

  it('records the claims and lifetime of the token, and of two tokens signed with the old key', async () => {
    await row(
      'accounts-login-claims',
      async () => {
        const login = await signIn('demo', 'demo');
        const { token } = login.body as { token: string };
        const after = await tokenWithLifetime(token, 3600);
        const before = await tokenWithLifetime(token, -3600);
        return {
          signIn: answer(login),
          stored: await rows(STORED_REFRESH_TOKENS),
          signed: {
            after: { token: after, read: answer(await send('/users', { token: after })) },
            before: { token: before, read: answer(await send('/users', { token: before })) },
          },
        };
      },
      {
        rules: [
          ...loginRules('signIn'),
          { field: 'stored.*.refresh_token', form: 'random', pattern: REFRESH_TOKEN },
          { field: 'signed.after.token', form: 'token' },
          { field: 'signed.before.token', form: 'token' },
          ...userListRules('signed.*.read'),
        ],
        unordered: [
          'signIn.body.roles',
          'signIn.body.token.claims.roles',
          'signed.after.token.claims.roles',
          'signed.before.token.claims.roles',
        ],
      },
    );
  });

  it('records the login history rows of a successful and of a failed sign-in', async () => {
    await row(
      'accounts-login-history',
      async () => {
        const [{ max }] = await rows('select coalesce(max(id), 0) as max from history');
        const mark = Number(max);
        // The version is the unix time of the write, shown as a time so the time rule hides it.
        const historySince = `select action, logged_at, object_id, object_class, to_char(to_timestamp(version) at time zone 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS') as version, data, username from history where id > ${String(mark)} order by id`;
        const login = await signIn('demo', 'demo');
        const afterSuccess = await rows(historySince);
        const failed = await signIn('demo', 'wrong-password');
        const afterFailure = await rows(historySince);
        return { signIn: answer(login), afterSuccess, failed: answer(failed), afterFailure };
      },
      {
        rules: [
          ...loginRules('signIn'),
          timeRule('afterSuccess.*.logged_at'),
          timeRule('afterFailure.*.logged_at'),
          timeRule('afterSuccess.*.version'),
          timeRule('afterFailure.*.version'),
          ...historyDataRules('afterSuccess'),
          ...historyDataRules('afterFailure'),
        ],
        unordered: ['signIn.body.roles', 'signIn.body.token.claims.roles'],
      },
    );
  });
});

describe('the password of an account', () => {
  let account = { userId: '', username: '' };

  beforeEach(async () => {
    account = await makeAccount({ roles: [], active: true });
  });

  it('records the right and wrong passwords, the stored hash, and the attempts before the right one', async () => {
    const userRow = `select username, password, is_active from "user" where id = ${account.userId}`;
    await row(
      'accounts-login-password',
      async () => {
        const right = await signIn(account.username, 'demo');
        const wrong = await signIn(account.username, 'wrong-password');
        const storedBefore = await rows(userRow);
        const attempts: Array<ReturnType<typeof answer>> = [];
        for (let count = 0; count < 10; count += 1) {
          attempts.push(answer(await signIn(account.username, 'wrong-password')));
        }
        const rightAfter = await signIn(account.username, 'demo');
        return {
          right: answer(right),
          wrong: answer(wrong),
          storedBefore,
          attempts,
          rightAfter: answer(rightAfter),
          storedAfter: await rows(userRow),
        };
      },
      {
        rules: [
          ...loginRules('right'),
          ...loginRules('rightAfter'),
          { field: 'storedBefore.*.password', form: 'hash' },
          { field: 'storedAfter.*.password', form: 'hash' },
        ],
        unordered: [
          'right.body.roles',
          'right.body.token.claims.roles',
          'rightAfter.body.roles',
          'rightAfter.body.token.claims.roles',
        ],
      },
    );
  });
});

describe('an account that is not active', () => {
  let inactive = { userId: '', username: '' };
  let live = { userId: '', username: '' };

  beforeEach(async () => {
    inactive = await makeAccount({ roles: [], active: true });
    live = await makeAccount({ roles: [], active: true });
    await runSql(`update "user" set is_active = false where id = ${inactive.userId}`);
  });

  it('records the refusal of an inactive user, and a user deactivated after sign-in', async () => {
    await row(
      'accounts-login-inactive',
      async () => {
        const refused = await signIn(inactive.username, 'demo');
        const login = await signIn(live.username, 'demo');
        const { token, refresh_token: refreshToken } = login.body as {
          token: string;
          refresh_token: string;
        };
        await runSql(`update "user" set is_active = false where id = ${live.userId}`);
        const read = await send('/users', { token });
        const refresh = await send('/api/token/refresh', {
          method: 'POST',
          body: { refresh_token: refreshToken },
          headers: JSON_ACCEPT,
        });
        return {
          refused: answer(refused),
          signIn: answer(login),
          read: answer(read),
          refresh: answer(refresh),
          stored: await rows(STORED_REFRESH_TOKENS),
        };
      },
      {
        rules: [
          ...loginRules('signIn'),
          { field: 'stored.*.refresh_token', form: 'random', pattern: REFRESH_TOKEN },
          { field: 'refresh.body.detail', form: 'random', pattern: ADDRESS_PATTERN },
          ...userListRules('read'),
        ],
        unordered: ['signIn.body.roles', 'signIn.body.token.claims.roles'],
      },
    );
  });
});
