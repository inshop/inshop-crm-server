import { baseUrl } from './settings.mjs';

// Sends one request to the target's address and returns its status, headers and body. The body
// is parsed as JSON when it is JSON, and is the text otherwise. A string body is sent as written,
// the headers given are set over the defaults, and a redirect is returned as it is, not followed.
/**
 * @param {string} path
 * @param {{ method?: string, body?: unknown, token?: string, headers?: Record<string, string> }} [options]
 * @returns {Promise<{ status: number, headers: Headers, body: unknown }>}
 */
export async function send(path, { method = 'GET', body, token, headers = {} } = {}) {
  const sent = new Headers();
  if (body !== undefined) {
    sent.set('content-type', 'application/json');
  }
  if (token !== undefined) {
    sent.set('authorization', `Bearer ${token}`);
  }
  for (const [name, value] of Object.entries(headers)) {
    sent.set(name, value);
  }
  const response = await fetch(`${baseUrl()}${path}`, {
    method,
    headers: sent,
    body: body === undefined ? undefined : bodyText(body),
    redirect: 'manual',
  });
  return {
    status: response.status,
    headers: response.headers,
    body: parseBody(await response.text()),
  };
}

function bodyText(body) {
  return typeof body === 'string' ? body : JSON.stringify(body);
}

function parseBody(text) {
  try {
    return JSON.parse(text);
  } catch {
    return text;
  }
}
