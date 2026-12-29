import { clockNow } from '../clock.mjs';
import { execute, rows } from '../harness/database.mjs';
import { send } from '../http.mjs';
import { runIn } from '../services.mjs';
import { restoreSnapshot } from '../snapshot.mjs';

// What the portal specs share. Each test restores the snapshot before it runs and sets the state
// its own scenario needs: an active flag, the age of a link token. The seeded client's known
// password is set before each test by restoreKnownClient, outside the row's capture.

export const CLIENT = 'mara82@kautzer.biz';
export const PASSWORD = 'parity-password-1';

const HOUR_MS = 3_600_000;

// The headers that matter of an answer. A dev error answer's debug headers are not among them.
const KEPT_HEADERS = [
  'access-control-allow-credentials',
  'access-control-allow-headers',
  'access-control-allow-methods',
  'access-control-allow-origin',
  'access-control-expose-headers',
  'access-control-max-age',
  'allow',
  'cache-control',
  'content-type',
  'location',
  'referrer-policy',
  'set-cookie',
  'vary',
  'www-authenticate',
  'x-content-type-options',
  'x-frame-options',
];

/**
 * The answer as plain data: its status, the headers that matter and its body without a stack trace.
 * @param {{ status: number, headers: Headers, body: unknown }} answer
 */
export function answerOf({ status, headers, body }) {
  const kept = {};
  for (const name of KEPT_HEADERS) {
    const value = headers.get(name);
    if (value !== null) {
      kept[name] = value;
    }
  }
  return { status, headers: kept, body: withoutTrace(body) };
}

// A dev error answer carries a stack trace, which is the same for every row. A JSON answer keeps
// everything but its trace; an HTML debug page keeps only its exception line. The address of the
// target stays in the text: a row whose text repeats it names it with the EXCEPTION_ADDRESS rule.
function withoutTrace(body) {
  if (typeof body === 'string') {
    const exception = /^<!-- ([\s\S]*?) -->/.exec(body);
    return exception === null ? body : { exception: exception[1] };
  }
  if (body !== null && typeof body === 'object' && !Array.isArray(body)) {
    return Object.fromEntries(Object.entries(body).filter(([key]) => key !== 'trace'));
  }
  return body;
}

// The rule for the exception line of a debug page, which repeats the address of the target. The
// address differs by run (legacy-web in a run, the published port in CI), so it is replaced.
/** @type {import('../harness/normalise.mjs').Rule[]} */
export const EXCEPTION_ADDRESS = [{ field: 'body.exception', form: 'address' }];

/** @param {unknown} body */
export function signIn(body) {
  return send('/frontend/login', { method: 'POST', body });
}

/**
 * Signs a client in with its password and returns the token of the answer.
 * @returns {Promise<string>}
 */
export async function tokenFor(username, password) {
  const answer = await signIn({ username, password });
  return /** @type {{ token: string }} */ (answer.body).token;
}

// The hash the old encoder makes of a plain password. A spec file makes each hash once.
const hashes = new Map();

async function hashOf(plain) {
  if (!hashes.has(plain)) {
    const hashed = await runIn('legacy-php', [
      'php',
      '-r',
      'echo password_hash($argv[1], PASSWORD_BCRYPT);',
      plain,
    ]);
    if (hashed.exitCode !== 0) {
      throw new Error(`password_hash exited ${String(hashed.exitCode)}: ${hashed.stderr.trim()}`);
    }
    hashes.set(plain, hashed.stdout.trim());
  }
  return hashes.get(plain);
}

// The beforeEach of the specs that sign the seeded client in: the snapshot, then the known password.
export async function restoreKnownClient() {
  await restoreSnapshot();
  await execute(
    `update client set password = '${await hashOf(PASSWORD)}' where username = '${CLIENT}'`,
  );
}

export function setActive(username, active) {
  return execute(`update client set is_active = ${String(active)} where username = '${username}'`);
}

// The fixed clock the given hours from now (negative hours go back), in the form a timestamp column takes.
export function hoursFromClock(hours) {
  return new Date(clockNow().getTime() + hours * HOUR_MS)
    .toISOString()
    .slice(0, 19)
    .replace('T', ' ');
}

// The fixed clock the given hours back, in the form a timestamp column takes.
export function hoursBefore(hours) {
  return hoursFromClock(-hours);
}

// Stores a refresh token of user 1 (the user the sign-in stores), valid until the given timestamp.
export function storeRefreshToken(refreshToken, valid) {
  return execute(
    `insert into refresh_tokens (id, refresh_token, username, valid) values (nextval('refresh_tokens_id_seq'), '${refreshToken}', '1', '${valid}')`,
  );
}

// Sets the client's link token as created the given hours before the fixed clock.
export function setTokenAge(username, hours) {
  return execute(
    `update client set token_created_at = '${hoursBefore(hours)}' where username = '${username}'`,
  );
}

// Signs a JWT with the old API's key whose expiry is an hour before the fixed clock. PHP reads the
// key and its passphrase inside the container and prints only the token.
const SIGN_EXPIRED = `$env = file_get_contents('/var/www/.env');
preg_match('/^JWT_PASSPHRASE=(.*)$/m', $env, $m);
$key = openssl_pkey_get_private(file_get_contents('/var/www/config/jwt/private.pem'), trim($m[1]));
$b64 = fn ($s) => rtrim(strtr(base64_encode($s), '+/', '-_'), '=');
$head = $b64(json_encode(['alg' => 'RS256', 'typ' => 'JWT']));
$body = $b64(json_encode(['username' => $argv[1], 'iat' => (int) $argv[2] - 3600, 'exp' => (int) $argv[2]]));
openssl_sign("$head.$body", $sig, $key, OPENSSL_ALGO_SHA256);
echo "$head.$body.", $b64($sig);`;

export async function expiredTokenFor(username) {
  const exp = Math.floor(clockNow().getTime() / 1000) - 3600;
  const signed = await runIn('legacy-php', ['php', '-r', SIGN_EXPIRED, username, String(exp)]);
  if (signed.exitCode !== 0) {
    throw new Error(`token signing exited ${String(signed.exitCode)}: ${signed.stderr.trim()}`);
  }
  return signed.stdout.trim();
}

// The client rows the where clause names, without the times: the link token's age in hours.
export function clientsWhere(where) {
  return rows(
    `select id, name, username, is_active, token, round(extract(epoch from (localtimestamp - token_created_at)) / 3600) as token_age_hours from client where ${where} order by id`,
  );
}

// Every refresh token row, with the hours it is valid for from the fixed clock.
export function refreshTokens() {
  return rows(
    'select id, username, refresh_token, round(extract(epoch from (valid - localtimestamp)) / 3600) as valid_in_hours from refresh_tokens order by id',
  );
}
