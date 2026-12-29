import { baseUrl } from './settings.mjs';

// Sends one request to the target's address and returns its status, headers and body. The body
// is parsed as JSON when it is JSON, and is the text otherwise.
/**
 * @param {string} path
 * @param {{
 *   method?: string,
 *   body?: unknown,
 *   rawBody?: string,
 *   token?: string,
 *   headers?: Record<string, string>,
 * }} [options]
 *   `body` is sent as JSON. `rawBody` is sent as it is in place of that JSON, and the request is
 *   JSON either way. `headers` are merged over the headers send sets; their names are lowercased,
 *   so an override in another case replaces the value and does not join it.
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
  for (const [name, value] of Object.entries(extra)) {
    headers[name.toLowerCase()] = value;
  }
  const response = await fetch(`${baseUrl()}${path}`, {
    method,
    headers,
    body: payloadOf(body, rawBody),
  });
  return {
    status: response.status,
    headers: response.headers,
    body: parseBody(await response.text()),
  };
}

// The request body: the raw text when there is one, else the JSON of body, else none.
function payloadOf(body, rawBody) {
  if (rawBody !== undefined) {
    return rawBody;
  }
  return body === undefined ? undefined : JSON.stringify(body);
}

function parseBody(text) {
  try {
    return JSON.parse(text);
  } catch {
    return text;
  }
}
