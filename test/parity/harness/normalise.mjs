import { Buffer } from 'node:buffer';
import { isRecord, joinPath, matchesField } from './values.mjs';

// The one normaliser of the parity harness, for both targets. It makes what a capture saw plain
// data, and replaces the values that cannot be fixed (a token, a salted hash, the address of the
// target, an opaque random token) by numbered placeholders, so both targets compare the same way.
const FORMS = ['token', 'hash', 'address', 'random'];
const HASH = /^\$(?:2[aby]|argon2[a-z]*)\$/;
const JWT = /^[\w-]+\.[\w-]+\.[\w-]+$/;

/**
 * A rule names one field. A `random` rule also names its `pattern`, a regular expression that
 * matches the token itself, so a lookbehind can pick it out of a link or a mail body.
 * @typedef {{ field: string, form: 'token' | 'hash' | 'address' | 'random', pattern?: string }} Rule
 * @typedef {{ rules?: Rule[], unordered?: string[] }} Options
 */

// Returns the normalised value and, for every rule, how many values it replaced, keyed by its
// form and field. A list named as unordered is sorted before the numbering.
/**
 * @param {unknown} seen
 * @param {Options} options
 * @param {string} address
 * @returns {{ value: unknown, replaced: Record<string, number> }}
 */
export function normalise(seen, { rules = [], unordered = [] }, address) {
  for (const rule of rules) {
    if (!FORMS.includes(rule.form)) {
      throw new Error(`the rule of ${rule.field} names no form: ${rule.form}`);
    }
    if (rule.form === 'random' && typeof rule.pattern !== 'string') {
      throw new Error(`the rule of ${rule.field} is random and names no pattern`);
    }
  }
  const plain = plainAt(seen, '');
  const ordered = orderAt(plain, '', { rules, unordered, address });
  const state = {
    numbers: new Map(),
    replaced: Object.fromEntries(rules.map((rule) => [keyOf(rule), 0])),
  };
  const value = replaceAt(ordered, '', { rules, address, state });
  return { value, replaced: state.replaced };
}

// Checks that the value is plain data, and returns it with its object keys sorted. A Date becomes
// its ISO string. Any other value that JSON cannot hold throws, with its path.
function plainAt(value, path) {
  if (value instanceof Date) {
    if (Number.isNaN(value.getTime())) {
      throw new Error(`the value at "${path}" is an invalid date`);
    }
    return value.toISOString();
  }
  if (Array.isArray(value)) {
    return value.map((item, index) => plainAt(item, joinPath(path, String(index))));
  }
  if (isRecord(value)) {
    return Object.fromEntries(
      Object.keys(value)
        .sort()
        .map((key) => [key, plainAt(value[key], joinPath(path, key))]),
    );
  }
  if (value === null || typeof value === 'string' || typeof value === 'boolean') {
    return value;
  }
  if (typeof value === 'number' && Number.isFinite(value)) {
    return value;
  }
  throw new Error(
    `the value at "${path}" is not plain data: ${Object.prototype.toString.call(value)}`,
  );
}

// Sorts each list the caller names as unordered. The inner lists are sorted first, so an item is
// compared by its finished inner order.
function orderAt(value, path, ctx) {
  if (Array.isArray(value)) {
    const items = value.map((item, index) => orderAt(item, joinPath(path, String(index)), ctx));
    return ctx.unordered.some((field) => matchesField(field, path))
      ? sortItems(items, path, ctx)
      : items;
  }
  if (isRecord(value)) {
    return Object.fromEntries(
      Object.keys(value).map((key) => [key, orderAt(value[key], joinPath(path, key), ctx)]),
    );
  }
  return value;
}

// Orders the items of an unordered list by their stable JSON, taken from sortKeyAt.
function sortItems(items, path, ctx) {
  const keyed = items.map((item, index) => ({
    item,
    key: JSON.stringify(sortKeyAt(item, joinPath(path, String(index)), ctx)),
  }));
  return keyed.sort((a, b) => byText(a.key, b.key)).map(({ item }) => item);
}

// The value that an item is ordered by: each value a rule matches is rendered as its placeholder
// with number 0. A link keeps its path, and a token keeps its claims and lifetime; only which
// hash or token string it is does not count.
function sortKeyAt(value, path, ctx) {
  if (Array.isArray(value)) {
    return value.map((item, index) => sortKeyAt(item, joinPath(path, String(index)), ctx));
  }
  if (isRecord(value)) {
    return Object.fromEntries(
      Object.keys(value).map((key) => [key, sortKeyAt(value[key], joinPath(path, key), ctx)]),
    );
  }
  const text = randomAt(value, path, ctx, () => 0);
  const hit = ruleFor(ctx, path, text);
  return hit === undefined ? text : hit.found.render(0);
}

// Replaces each value that a rule matches by its placeholder, numbered per form.
function replaceAt(value, path, ctx) {
  if (Array.isArray(value)) {
    return value.map((item, index) => replaceAt(item, joinPath(path, String(index)), ctx));
  }
  if (isRecord(value)) {
    return Object.fromEntries(
      Object.keys(value).map((key) => [key, replaceAt(value[key], joinPath(path, key), ctx)]),
    );
  }
  const text = randomAt(value, path, ctx, (rule, token) => {
    ctx.state.replaced[keyOf(rule)] += 1;
    return numberFor(ctx.state, 'random', token);
  });
  const hit = ruleFor(ctx, path, text);
  if (hit === undefined) {
    return text;
  }
  ctx.state.replaced[keyOf(hit.rule)] += 1;
  return hit.found.render(numberFor(ctx.state, hit.rule.form, hit.found.key));
}

// Replaces each token that a random rule of this path matches inside the string, by
// `<random:n>`, where numberOf gives its number. The token is the match itself, so a link or a
// mail body keeps its other text. A value that is not a string, or holds no match, stays.
function randomAt(value, path, ctx, numberOf) {
  if (typeof value !== 'string') {
    return value;
  }
  return ctx.rules
    .filter((rule) => rule.form === 'random' && matchesField(rule.field, path))
    .reduce(
      (text, rule) =>
        text.replace(
          new RegExp(rule.pattern, 'g'),
          (token) => `<random:${String(numberOf(rule, token))}>`,
        ),
      value,
    );
}

// The first rule whose field is this path and whose form the value has. A random rule is applied
// inside the string by randomAt, so it has no whole-value form.
function ruleFor({ rules, address }, path, value) {
  for (const rule of rules) {
    if (!matchesField(rule.field, path) || rule.form === 'random') {
      continue;
    }
    const found = formOf(rule.form, value, address);
    if (found !== undefined) {
      return { rule, found };
    }
  }
  return undefined;
}

// The form of a value: its key, which equal values share, and how to render it with its number.
// A value of another form, or an empty one, has none.
function formOf(form, value, address) {
  if (typeof value !== 'string' || value === '') {
    return undefined;
  }
  if (form === 'token') {
    return tokenOf(value);
  }
  if (form === 'hash') {
    return HASH.test(value) ? { key: value, render: (number) => `<hash:${number}>` } : undefined;
  }
  return addressOf(value, address);
}

// A JWT whose header and payload are JSON objects. Its claims without iat and exp, and its
// lifetime, are kept; the token itself is replaced.
function tokenOf(value) {
  if (!JWT.test(value)) {
    return undefined;
  }
  const [headerPart, claimsPart] = value.split('.');
  const header = jsonOf(headerPart);
  const claims = jsonOf(claimsPart);
  if (!isRecord(header) || !isRecord(claims)) {
    return undefined;
  }
  const { iat, exp, ...rest } = claims;
  const lifetime = typeof iat === 'number' && typeof exp === 'number' ? exp - iat : null;
  return {
    key: value,
    render: (number) => ({ token: `<token:${number}>`, header, claims: rest, lifetime }),
  };
}

// An address of the target, or a link under it; only the address is replaced.
function addressOf(value, address) {
  const under = value.startsWith(`${address}/`) || value.startsWith(`${address}?`);
  if (value !== address && !under) {
    return undefined;
  }
  const rest = value.slice(address.length);
  return { key: address, render: (number) => `<address:${number}>${rest}` };
}

function jsonOf(part) {
  try {
    return JSON.parse(Buffer.from(part, 'base64url').toString('utf8'));
  } catch {
    return undefined;
  }
}

function numberFor(state, form, key) {
  if (!state.numbers.has(form)) {
    state.numbers.set(form, new Map());
  }
  const numbers = state.numbers.get(form);
  if (!numbers.has(key)) {
    numbers.set(key, numbers.size + 1);
  }
  return numbers.get(key);
}

function keyOf(rule) {
  return `${rule.form}:${rule.field}`;
}

function byText(a, b) {
  if (a === b) {
    return 0;
  }
  return a < b ? -1 : 1;
}
