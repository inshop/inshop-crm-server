import { Buffer } from 'node:buffer';
import { clockNow } from '../clock.mjs';
import { isRecord, joinPath, matchesField } from './values.mjs';

// The one normaliser of the parity harness, for both targets. It makes what a capture saw plain
// data, and replaces the values that cannot be fixed (a token, a salted hash, the address of the
// target, an opaque random token, a time of day) by placeholders, so both targets compare the same
// way. A numbered placeholder keeps which values are equal; a clock placeholder keeps no number,
// since two times of day that coincide in one run need not coincide in the next.
const FORMS = ['token', 'hash', 'address', 'random', 'clock'];
// The forms replaced inside a string, by the text they match, and not as a whole value.
const IN_TEXT = ['address', 'random', 'clock'];
// The forms whose rule names a pattern, which matches the text the rule replaces.
const PATTERN_FORMS = ['random', 'clock'];
const HASH = /^\$(?:2[aby]|argon2[a-z]*)\$/;
const JWT = /^[\w-]+\.[\w-]+\.[\w-]+$/;

/**
 * A rule names one field. A `random` or `clock` rule also names its `pattern`, a regular expression
 * that matches the token itself, so a lookbehind can pick it out of a link or a mail body.
 * @typedef {{ field: string, form: 'token' | 'hash' | 'address' | 'random' | 'clock', pattern?: string }} Rule
 * @typedef {{ rules?: Rule[], unordered?: string[] }} Options
 */

// The time fields of the old API's answers, its table columns and its history: a value at any path
// depth of a capture that ends in one of these names holds a time.
const TIME_FIELDS = ['createdAt', 'updatedAt', 'created_at', 'updated_at', 'logged_at', 'version'];

// The time of day of a date-time string on the given day ("2026-01-15T12:00:00+00:00" or
// "2026-01-15 12:00:00"). The lookbehind keeps the date, so a time on another day is not matched.
function timeOfDayOn(day) {
  return `(?<=${day}[T ])\\d{2}:\\d{2}:\\d{2}`;
}

/**
 * The rules of the time fields: a time of day on the clock's day is a clock placeholder, since the
 * services write it while the clock is fixed. A time on another day, such as a record the seed holds
 * in the past, is compared exactly. Depths 0 to 4 cover the captures of the areas.
 * @returns {Rule[]}
 */
export function timeRules() {
  const pattern = timeOfDayOn(clockNow().toISOString().slice(0, 10));
  return Array.from({ length: 5 }, (_, depth) => depth).flatMap((depth) =>
    TIME_FIELDS.map((field) => ({
      field: [...Array(depth).fill('*'), field].join('.'),
      form: 'clock',
      pattern,
    })),
  );
}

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
    if (PATTERN_FORMS.includes(rule.form) && typeof rule.pattern !== 'string') {
      throw new Error(`the rule of ${rule.field} is ${rule.form} and names no pattern`);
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
  const text = inTextAt(value, path, ctx, (rule) => placeholderOf(rule, 0));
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
  const text = inTextAt(value, path, ctx, (rule, match) => {
    ctx.state.replaced[keyOf(rule)] += 1;
    const number = rule.form === 'clock' ? 0 : numberFor(ctx.state, rule.form, match);
    return placeholderOf(rule, number);
  });
  const hit = ruleFor(ctx, path, text);
  if (hit === undefined) {
    return text;
  }
  ctx.state.replaced[keyOf(hit.rule)] += 1;
  return hit.found.render(numberFor(ctx.state, hit.rule.form, hit.found.key));
}

// The placeholder of a match of an in-text rule: a clock time has none, and every other form has the
// number its match gets, so equal matches share it.
function placeholderOf(rule, number) {
  return rule.form === 'clock' ? '<clock>' : `<${rule.form}:${String(number)}>`;
}

// Replaces each match of an in-text rule of this path inside the string by the placeholder that
// onMatch gives it. The match is the token or the address itself, so a link or an error text keeps
// its other text. A value that is not a string, or holds no match, stays.
function inTextAt(value, path, ctx, onMatch) {
  if (typeof value !== 'string') {
    return value;
  }
  return ctx.rules
    .filter((rule) => IN_TEXT.includes(rule.form) && matchesField(rule.field, path))
    .reduce(
      (text, rule) => text.replace(textPattern(rule, ctx), (match) => onMatch(rule, match)),
      value,
    );
}

// The pattern a rule matches in a string. The address matches only where no host character
// follows it, so a host that only starts with the address (`-x`) is kept.
function textPattern(rule, { address }) {
  if (rule.form === 'address') {
    return new RegExp(`${escapeRegExp(address)}(?![\\w.:-])`, 'g');
  }
  return new RegExp(rule.pattern, 'g');
}

function escapeRegExp(text) {
  return text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

// The first rule whose field is this path and whose form the value has. A random, clock or address
// rule is applied inside the string by inTextAt, so it has no whole-value form and is skipped here.
function ruleFor({ rules }, path, value) {
  for (const rule of rules) {
    if (!matchesField(rule.field, path) || IN_TEXT.includes(rule.form)) {
      continue;
    }
    const found = formOf(rule.form, value);
    if (found !== undefined) {
      return { rule, found };
    }
  }
  return undefined;
}

// The form of a value: its key, which equal values share, and how to render it with its number.
// A value of another form, or an empty one, has none.
function formOf(form, value) {
  if (typeof value !== 'string' || value === '') {
    return undefined;
  }
  if (form === 'token') {
    return tokenOf(value);
  }
  if (form === 'hash') {
    return HASH.test(value) ? { key: value, render: (number) => `<hash:${number}>` } : undefined;
  }
  return undefined;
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
