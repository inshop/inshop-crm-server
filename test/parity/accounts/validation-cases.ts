import { send } from '../http.mjs';
import { answer } from './session.js';
import { JSON_HEADERS } from './writes.js';

// The case builders of the validation specs. A case is one write with its body; a spec builds the
// cases of each field, runs them in order and keeps every answer.

export interface Case {
  label: string;
  method: 'POST' | 'PUT';
  path: string;
  body: Record<string, unknown>;
}

// A value of a field, named: an undefined value leaves the field out of the body.
export type Values = [label: string, value: unknown][];

// The values of an active flag: a wrong kind, null, and each boolean.
export const ACTIVE_VALUES: Values = [
  ['yes', 'yes'],
  ['number', 1],
  ['null', null],
  ['false', false],
];

// Sends each case with the token and keeps its answer, in order. A watch, when given, is read after
// each case and kept with that case's answer, so a case that changes stored data shows what it left.
export async function runCases(token: string, cases: Case[], watch?: () => Promise<unknown>) {
  const results: { label: string; answer: ReturnType<typeof answer>; watched?: unknown }[] = [];
  for (const { label, method, path, body } of cases) {
    const response = await send(path, { method, body, token, headers: JSON_HEADERS });
    const result = { label, answer: answer(response) };
    results.push(watch ? { ...result, watched: await watch() } : result);
  }
  return results;
}

// One case per value of a field. The base gives the rest of the body; the field is taken out of
// it first, so a missing value really is missing.
export function fieldCases(
  method: Case['method'],
  path: string,
  base: () => Record<string, unknown>,
  field: string,
  values: Values,
): Case[] {
  return values.map(([label, value]) => {
    const body = Object.fromEntries(Object.entries(base()).filter(([key]) => key !== field));
    if (value !== undefined) {
      body[field] = value;
    }
    return { label: `${method} ${path} ${field}: ${label}`, method, path, body };
  });
}

// The values a text field is tried with: missing, null, empty, blank, each side of its 255-character
// limit, markup, and a value of the wrong kind. The tag is a letter of its own, and the blank value
// is spaces of its own, so a create and an update that succeed do not clash on a unique value.
export function textValues(tag: string, blank: string): Values {
  return [
    ['missing', undefined],
    ['null', null],
    ['empty', ''],
    ['blank', blank],
    ['one character', tag],
    ['at the 255 limit', tag.repeat(255)],
    ['one past the 255 limit', tag.repeat(256)],
    ['markup', `<b>"${tag}" & 'y'</b>`],
    ['number', 5],
    ['list', [tag]],
  ];
}
