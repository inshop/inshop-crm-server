import { baseUrl } from './settings.mjs';

// Sends one request to the target's address and returns its status, headers and body. The body
// is parsed as JSON when it is JSON, and is the text otherwise. `rawBody` is sent as it is, for a
// malformed body; `headers` are extra request headers, applied last so they can override one.
/**
 * @param {string} path
 * @param {{ method?: string, body?: unknown, rawBody?: string, token?: string, headers?: Record<string, string> }} [options]
 * @returns {Promise<{ status: number, headers: Headers, body: unknown }>}
 */
export async function send(
  path,
  { method = 'GET', body, rawBody, token, headers: extra = {} } = {},
) {
  const headers = {};
  if (body !== undefined || rawBody !== undefined) {
    headers['content-type'] = 'application/json';
  }
  if (token !== undefined) {
    headers.authorization = `Bearer ${token}`;
  }
  Object.assign(headers, extra);
  const payload = rawBody ?? (body === undefined ? undefined : JSON.stringify(body));
  const response = await fetch(`${baseUrl()}${path}`, { method, headers, body: payload });
  return {
    status: response.status,
    headers: response.headers,
    body: parseBody(await response.text()),
  };
}

function parseBody(text) {
  try {
    return JSON.parse(text);
  } catch {
    return text;
  }
}
