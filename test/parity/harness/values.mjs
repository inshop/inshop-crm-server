// Helpers of the values of a capture. A value's path is its object keys and list positions joined
// with dots. A field of a rule or of an unordered list is a path whose `*` segment matches any key
// or position.

/**
 * @param {string} path
 * @param {string} key
 * @returns {string}
 */
export function joinPath(path, key) {
  return path === '' ? key : `${path}.${key}`;
}

/**
 * @param {string} field
 * @param {string} path
 * @returns {boolean}
 */
export function matchesField(field, path) {
  const wanted = field.split('.');
  const actual = path.split('.');
  return (
    wanted.length === actual.length &&
    wanted.every((segment, index) => segment === '*' || segment === actual[index])
  );
}

// True for a plain object of JSON, from any realm: a class instance, a Map or Headers is not one.
/**
 * @param {unknown} value
 * @returns {value is Record<string, unknown>}
 */
export function isRecord(value) {
  if (typeof value !== 'object' || value === null || Array.isArray(value)) {
    return false;
  }
  const proto = Object.getPrototypeOf(value);
  return proto === null || Object.getPrototypeOf(proto) === null;
}
