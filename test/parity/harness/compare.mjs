import { isRecord, joinPath } from './values.mjs';

// Compares two normalised values and lists every changed, added or removed value, deep. Lists
// are compared by position. A value that exists on one side only is one difference, and its
// difference leaves out the side that has no value.
const MISSING = Symbol('missing');

/**
 * @param {unknown} expected
 * @param {unknown} actual
 * @returns {{ path: string, expected?: unknown, actual?: unknown }[]}
 */
export function compare(expected, actual) {
  const differences = [];
  walk('', expected, actual, differences);
  return differences;
}

function walk(path, expected, actual, differences) {
  if (expected === MISSING || actual === MISSING) {
    differences.push(differenceAt(path, expected, actual));
    return;
  }
  if (Array.isArray(expected) && Array.isArray(actual)) {
    const length = Math.max(expected.length, actual.length);
    for (let index = 0; index < length; index += 1) {
      const at = joinPath(path, String(index));
      walk(at, childOf(expected, index), childOf(actual, index), differences);
    }
    return;
  }
  if (isRecord(expected) && isRecord(actual)) {
    const keys = [...new Set([...Object.keys(expected), ...Object.keys(actual)])].sort();
    for (const key of keys) {
      walk(joinPath(path, key), childOf(expected, key), childOf(actual, key), differences);
    }
    return;
  }
  if (expected !== actual) {
    differences.push(differenceAt(path, expected, actual));
  }
}

function childOf(container, key) {
  return Object.hasOwn(container, key) ? container[key] : MISSING;
}

function differenceAt(path, expected, actual) {
  const difference = { path };
  if (expected !== MISSING) {
    difference.expected = expected;
  }
  if (actual !== MISSING) {
    difference.actual = actual;
  }
  return difference;
}
