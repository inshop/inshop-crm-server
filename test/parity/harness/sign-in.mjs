import { send } from '../http.mjs';

// Signs in to the old API, as demo by default, and returns the token it issues. It throws with the
// status when POST /login does not answer 200, and when the answer holds no token.
/**
 * @param {string} [username]
 * @param {string} [password]
 * @returns {Promise<string>}
 */
export async function signIn(username = 'demo', password = 'demo') {
  const answer = await send('/login', {
    method: 'POST',
    body: { username, password },
  });
  if (answer.status !== 200) {
    throw new Error(`POST /login answered ${String(answer.status)}`);
  }
  const token = answer.body?.token;
  if (typeof token !== 'string' || token === '') {
    throw new Error('the answer holds no token');
  }
  return token;
}
