import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { coverageFolder } from '../settings.mjs';

// The one parser of the coverage files, docs/parity/<area>.md or the folder PARITY_COVERAGE names.
// A file holds a rows table, one row per behavior, and a breaks table, one row per break.
const ROWS_HEADER = ['id', 'group', 'entry', 'behavior', 'owner', 'status', 'reason'];
const BREAKS_HEADER = ['kind', 'break', 'noticed by', 'reason'];
const SEPARATOR = /^\|(?:\s*:?-+:?\s*\|)+$/;
const GROUPS = [
  'api',
  'pages',
  'access',
  'commands',
  'background',
  'data',
  'files',
  'outbound',
  'scenarios',
  'settings',
  'speed',
];
export const STATUSES = [
  'holds',
  'differs',
  'named difference',
  'unsteady',
  'absent',
  'not provable',
  'pending',
];
export const BREAK_KINDS = ['condition', 'value', 'effect'];
const NEEDS_REASON = ['named difference', 'absent', 'not provable'];

/**
 * @typedef {{ id: string, group: string, entry: string, behavior: string, owner: string, status: string, reason: string }} Row
 * @typedef {{ kind: string, break: string, noticedBy: string, reason: string }} Break
 */

// Reads the coverage file of an area and returns its rows by id and its breaks. It throws,
// naming the file and line, on a file that does not hold the form.
/**
 * @param {string} area
 * @returns {{ rows: Map<string, Row>, breaks: Break[] }}
 */
export function coverage(area) {
  const file = join(coverageFolder(), `${area}.md`);
  if (!existsSync(file)) {
    throw new Error(`${file}: the coverage file of ${area} is missing`);
  }
  const lines = readFileSync(file, 'utf8').split('\n');
  const owned = new Set();
  const rowsTable = tableOf(file, lines, ROWS_HEADER, owned);
  if (rowsTable === undefined) {
    throw new Error(`${file}: the rows table is missing`);
  }
  const breaksTable = tableOf(file, lines, BREAKS_HEADER, owned) ?? [];
  refuseUnowned(file, lines, owned);
  const rows = new Map();
  for (const { cells, line } of rowsTable) {
    const row = rowOf(area, cells, `${file}:${line}`);
    if (rows.has(row.id)) {
      throw new Error(`${file}:${line}: the id ${row.id} is listed twice`);
    }
    rows.set(row.id, row);
  }
  const breaks = breaksTable.map(({ cells, line }) => breakOf(cells, `${file}:${line}`));
  return { rows, breaks };
}

// The body rows of the table with this header, each with its line number, or undefined when the
// file has no such table. The header, the separator and the body are marked in owned. A body ends
// at the first line that is not a table line, so a row after a blank line belongs to no table.
function tableOf(file, lines, header, owned) {
  const start = lines.findIndex((text) => sameCells(cellsOf(text), header));
  if (start === -1) {
    return undefined;
  }
  if (!SEPARATOR.test(lines[start + 1]?.trim() ?? '')) {
    throw new Error(`${file}:${start + 2}: the table has no separator line`);
  }
  owned.add(start);
  owned.add(start + 1);
  const body = [];
  for (let index = start + 2; index < lines.length && isTableLine(lines[index]); index += 1) {
    owned.add(index);
    body.push({ cells: cellsOf(lines[index]), line: index + 1 });
  }
  return body;
}

// Refuses a line that starts like a table line but belongs to no table.
function refuseUnowned(file, lines, owned) {
  for (let index = 0; index < lines.length; index += 1) {
    if (isTableLine(lines[index]) && !owned.has(index)) {
      throw new Error(`${file}:${index + 1}: a table line belongs to no table`);
    }
  }
}

function isTableLine(text) {
  return text.trim().startsWith('|');
}

// The cells of a table line. A cell may hold `\|`, which is one bar of the cell's text.
function cellsOf(text) {
  const trimmed = text.trim();
  if (!trimmed.startsWith('|')) {
    return [];
  }
  const inner = trimmed.slice(1, trimmed.endsWith('|') ? -1 : undefined);
  return inner.split(/(?<!\\)\|/).map((cell) => cell.trim().replaceAll('\\|', '|'));
}

function sameCells(cells, header) {
  return cells.length === header.length && cells.every((cell, index) => cell === header[index]);
}

function expectCells(cells, count, where) {
  if (cells.length !== count) {
    throw new Error(`${where}: a row has ${cells.length} cells, not ${count}`);
  }
  return cells;
}

function rowOf(area, cells, where) {
  const [id, group, entry, behavior, owner, status, reason] = expectCells(
    cells,
    ROWS_HEADER.length,
    where,
  );
  if (!id.startsWith(`${area}-`)) {
    throw new Error(`${where}: the id ${id} does not start with ${area}-`);
  }
  if (!GROUPS.includes(group)) {
    throw new Error(`${where}: the group ${group} is not one of ${GROUPS.join(', ')}`);
  }
  if (!STATUSES.includes(status)) {
    throw new Error(`${where}: the status ${status} is not one of ${STATUSES.join(', ')}`);
  }
  if (NEEDS_REASON.includes(status) && reason === '') {
    throw new Error(`${where}: a row with status ${status} needs a reason`);
  }
  return { id, group, entry, behavior, owner, status, reason };
}

function breakOf(cells, where) {
  const [kind, breakText, noticedBy, reason] = expectCells(cells, BREAKS_HEADER.length, where);
  if (!BREAK_KINDS.includes(kind)) {
    throw new Error(`${where}: the break kind ${kind} is not one of ${BREAK_KINDS.join(', ')}`);
  }
  return { kind, break: breakText, noticedBy, reason };
}
