// The title of an HTML page, or undefined when the answer is not a page. The API docs page holds a
// debug toolbar and a nonce that change on every request, so a row keeps its title alone.
/**
 * @param {unknown} body
 * @returns {string | undefined}
 */
export function titleOf(body) {
  return typeof body === 'string' ? body.match(/<title>([^<]*)<\/title>/)?.[1] : undefined;
}
