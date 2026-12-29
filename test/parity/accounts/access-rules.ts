import type { Rule } from '../harness/normalise.mjs';
import { ADDRESS_PATTERN, BCRYPT, recordRules, timeRule } from './session.js';

// The normaliser rules of the access records: what an answer holds, and the rows and history that a
// write changes. The access spec takes its rules from here, so no record holds a hash, a token or a time
// that moves between runs.

// The random token of the redirect cookie that the old API sets after a write, url-encoded.
const REDIRECT_TOKEN = '(?<=%22token%22%3A%22)[0-9a-f]+';

// The rules of one answer at path `at`: its body is one record or a list of them, the address of an
// error page is replaced, and the token of the redirect cookie that a write sets is random.
export function answerRules(at: string): Rule[] {
  return [
    ...recordRules(`${at}.body`),
    ...recordRules(`${at}.body.*`),
    { field: `${at}.body.detail`, form: 'random', pattern: ADDRESS_PATTERN },
    { field: `${at}.headers.set-cookie`, form: 'random', pattern: REDIRECT_TOKEN },
  ];
}

// The rules of the rows at path `list`: their times and password hashes.
function stateRules(list: string): Rule[] {
  return [
    timeRule(`${list}.*.created_at`),
    timeRule(`${list}.*.updated_at`),
    { field: `${list}.*.password`, form: 'hash' },
  ];
}

// The rules of the history rows at path `list`: their times, and the bcrypt hash their data can hold.
function historyRules(list: string): Rule[] {
  return [
    timeRule(`${list}.*.logged_at`),
    timeRule(`${list}.*.version`),
    { field: `${list}.*.data`, form: 'random', pattern: BCRYPT },
  ];
}

// The rules of every case in an access record: its answer, the rows before and after a write, and the
// history rows it added.
export function caseRules(): Rule[] {
  return [
    ...answerRules('cases.*.response'),
    ...stateRules('cases.*.before'),
    ...stateRules('cases.*.after'),
    ...historyRules('cases.*.history'),
  ];
}
