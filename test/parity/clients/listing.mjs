import { send } from '../http.mjs';
import { answerOf } from './answer.mjs';

// One read of a collection of the clients area, as the list rows record it: the status, the total of
// the collection, the view links and the members in the order the old API returns them, each with its
// id and the fields asked for by dot path (such as `country.name`). A refused read is recorded as its
// plain answer.

/**
 * @param {string} token
 * @param {string} path the collection, such as /clients
 * @param {string} query the query string, without the leading ?
 * @param {string[]} fields dot paths of each member to record beside its id
 */
export async function listed(token, path, query, fields = []) {
  const answer = await send(query ? `${path}?${query}` : path, { token });
  if (answer.status !== 200) {
    return answerOf(answer);
  }
  const body = answer.body;
  return {
    status: answer.status,
    total: body['hydra:totalItems'],
    view: body['hydra:view'] ?? null,
    members: body['hydra:member'].map((item) =>
      Object.fromEntries([
        ['id', item.id],
        ...fields.map((field) => [field, valueAt(item, field)]),
      ]),
    ),
  };
}

/**
 * Reads the collection once per case; the reads are independent, so they run together.
 * @param {string} token
 * @param {string} path
 * @param {string[]} fields
 * @param {[string, string][]} cases a label for each case and its query string
 * @returns {Promise<Record<string, unknown>>} the read of each case, by its label
 */
export async function listedCases(token, path, fields, cases) {
  const reads = await Promise.all(cases.map(([, query]) => listed(token, path, query, fields)));
  return Object.fromEntries(cases.map(([label], index) => [label, reads[index]]));
}

/**
 * The bounds of a date filter: on the stored time and beside it, before and after.
 * @param {string} field the date field, such as createdAt
 * @param {string} time the stored time, in the form the filter takes
 * @returns {[string, string][]} a label and query string for each bound
 */
export function bounds(field, time) {
  return [
    [`${field} on before`, `${field}[before]=${time}`],
    [`${field} beside before`, `${field}[strictly_before]=${time}`],
    [`${field} on after`, `${field}[after]=${time}`],
    [`${field} beside after`, `${field}[strictly_after]=${time}`],
  ];
}

function valueAt(item, path) {
  return path.split('.').reduce((node, key) => node?.[key], item);
}
