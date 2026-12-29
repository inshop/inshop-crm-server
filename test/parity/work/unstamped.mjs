// The time stamps the old API writes, by the key they hold in a body or a row. A capture of more
// than one write leaves them out: the writes of one row share no value to number, so the stamps
// are checked by the single-write rows instead.
const STAMPS = new Set(['createdAt', 'updatedAt', 'created_at', 'updated_at']);

/**
 * Returns the value with every time stamp key removed, at any depth.
 * @param {unknown} value
 * @returns {unknown}
 */
export function unstamped(value) {
  if (Array.isArray(value)) {
    return value.map(unstamped);
  }
  if (value !== null && typeof value === 'object') {
    return Object.fromEntries(
      Object.entries(value)
        .filter(([key]) => !STAMPS.has(key))
        .map(([key, item]) => [key, unstamped(item)]),
    );
  }
  return value;
}
