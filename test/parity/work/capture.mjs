import { rows } from '../harness/database.mjs';
import { isRecord } from '../harness/values.mjs';
import { send } from '../http.mjs';

// What the work specs capture: the answer of one request as plain data, and the rows the named
// tables hold after it. A spec gives the capture to row() with the rules this file exports.
const HEADERS = [
  'content-type',
  'cache-control',
  'vary',
  'location',
  'link',
  'allow',
  'content-disposition',
  'www-authenticate',
];
const ORDER = { project_document: 'project_id, document_id' };
const DATE_TIME =
  '\\d{4}-\\d{2}-\\d{2}[T ]\\d{2}:\\d{2}:\\d{2}(?:\\.\\d+)?(?:[+-]\\d{2}:?\\d{2}|Z)?';
// A link header holds its address inside <...>, so the rule matches the scheme and the host only.
const ADDRESS_IN_LINK = 'https?://[^/>\\s]+';
const TIME_STAMPS = [
  'body.createdAt',
  'body.updatedAt',
  'body.hydra:member.*.createdAt',
  'body.hydra:member.*.updatedAt',
  'rows.project.*.created_at',
  'rows.project.*.updated_at',
  'rows.task.*.created_at',
  'rows.task.*.updated_at',
];

// The shared normaliser rules of the work specs: each time stamp the old API writes, the address
// of the target in a Location header, and the address inside a Link header.
/** @type {import('../harness/normalise.mjs').Rule[]} */
export const rules = [
  ...TIME_STAMPS.map((field) => ({ field, form: 'random', pattern: DATE_TIME })),
  { field: 'headers.location', form: 'address' },
  { field: 'headers.link', form: 'random', pattern: ADDRESS_IN_LINK },
];

/**
 * Sends one request and returns what it answers as plain data: the status, the headers that
 * matter, the body without its debug trace and, when tables are named, their rows by key.
 * @param {string} path
 * @param {{ method?: string, body?: unknown, rawBody?: string, headers?: Record<string, string>, token?: string, tables?: string[] }} [request]
 * @returns {Promise<{ status: number, headers: Record<string, string>, body: unknown, rows?: Record<string, Record<string, unknown>[]> }>}
 */
export async function capture(path, { method, body, rawBody, headers, token, tables = [] } = {}) {
  const answer = await send(path, { method, body, rawBody, headers, token });
  const captured = {
    status: answer.status,
    headers: headersOf(answer.headers),
    body: withoutTrace(answer.body),
  };
  if (tables.length > 0) {
    captured.rows = await rowsOf(tables);
  }
  return captured;
}

function headersOf(headers) {
  return Object.fromEntries(
    HEADERS.filter((name) => headers.has(name)).map((name) => [name, headers.get(name)]),
  );
}

// A top-level debug trace is dropped; a body that is not an object, such as a list, is kept as it is.
function withoutTrace(body) {
  if (!isRecord(body)) {
    return body;
  }
  return Object.fromEntries(Object.entries(body).filter(([key]) => key !== 'trace'));
}

// One query per table, ordered by its key: id, or project_id and document_id for project_document.
async function rowsOf(tables) {
  const entries = await Promise.all(
    tables.map(async (table) => [
      table,
      await rows(`select * from ${table} order by ${ORDER[table] ?? 'id'}`),
    ]),
  );
  return Object.fromEntries(entries);
}
