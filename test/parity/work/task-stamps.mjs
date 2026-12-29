import { isRecord } from '../harness/values.mjs';

// The time stamps of a capture that holds more than one write. Each write stamps the time it ran,
// so two writes in one capture would differ between runs with no change in the code; the single
// write rows check the stamps themselves.
const BODY_STAMPS = ['createdAt', 'updatedAt'];
const ROW_STAMPS = ['created_at', 'updated_at'];

/**
 * @param {{ body?: unknown, rows?: Record<string, Record<string, unknown>[]> }} captured
 */
export function withoutStamps(captured) {
  const withRows =
    captured.rows === undefined
      ? {}
      : {
          rows: Object.fromEntries(
            Object.entries(captured.rows).map(([table, list]) => [
              table,
              list.map((row) => withoutKeys(row, ROW_STAMPS)),
            ]),
          ),
        };
  return { ...captured, ...withRows, body: withoutKeys(captured.body, BODY_STAMPS) };
}

function withoutKeys(value, keys) {
  if (!isRecord(value)) {
    return value;
  }
  return Object.fromEntries(Object.entries(value).filter(([key]) => !keys.includes(key)));
}
