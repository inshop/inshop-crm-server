// Judges the rows of the judged areas and builds the model the report shows. A row is judged by
// its coverage status and by what its test recorded (task.meta.parity). The function reads no file,
// and milliseconds never count: speed cannot make a run red.
import { BREAK_KINDS, STATUSES } from '../coverage.mjs';

// The statuses of the report: the coverage statuses, and missing, which only a run gives.
export const REPORT_STATUSES = [...STATUSES, 'missing'];
// The statuses that make a run red.
export const PROBLEMS = ['differs', 'missing', 'unsteady'];

/**
 * @typedef {{ id: string, group: string, entry: string, behavior: string, owner: string, status: string, reason: string }} Row
 * @typedef {{ kind: string, break: string, noticedBy: string, reason: string }} Break
 * @typedef {{ area: string, rows: Map<string, Row>, breaks: Break[], records: string[] }} Judged
 */

// The model: the counts, the red reasons, the rows with their status, and the sections of the page.
/**
 * @param {Judged[]} judged
 * @param {Record<string, any>[]} parities the task.meta.parity of each test that ran a row
 */
export function verdictOf(judged, parities) {
  const byId = new Map(parities.map((parity) => [parity.id, parity]));
  const rows = judged.flatMap(({ area, rows: listed }) =>
    [...listed.values()].map((row) => judgeRow(area, row, byId.get(row.id))),
  );
  const breaks = judged.flatMap(({ area, breaks: listed }) =>
    listed.map((item) => ({ ...item, area, state: stateOf(item) })),
  );
  const counts = countsOf(rows);
  const problems = [
    ...rows
      .filter((row) => PROBLEMS.includes(row.status))
      .map((row) => `${row.id} is ${row.status}`),
    ...judged.flatMap(({ area, rows: listed, records }) =>
      records
        .filter((id) => !listed.has(id))
        .map((id) => `records/${id}.json in ${area} names no row of the coverage list`),
    ),
    ...breaks
      .filter((item) => item.state === 'unnoticed')
      .map(
        (item) =>
          `a ${item.kind} break "${item.break}" in ${item.area} is noticed by no record and has no reason`,
      ),
  ];
  return {
    headline: headlineOf(counts, breaks),
    red: problems.length > 0,
    problems,
    rows,
    counts,
    named: rows.filter((row) => row.status === 'named difference'),
    apart: rows.filter((row) => row.status === 'absent' || row.status === 'not provable'),
    breaks: breaksPerKind(breaks),
    sides: sidesOf(parities),
    replacements: replacementsOf(parities),
  };
}

// The row's status: from its coverage status when the row did not run, else from the run.
function judgeRow(area, row, parity) {
  const status =
    parity === undefined ? statusWithoutRun(row.status) : statusOfRun(row.status, parity);
  return {
    ...row,
    area,
    listed: row.status,
    status,
    parity,
    noRecord: parity !== undefined && isMissingRecord(parity),
  };
}

// A row that did not run keeps its pending, absent or not provable status. A row that should hold
// or be a named difference, and did not run, is a missing record.
function statusWithoutRun(listed) {
  return listed === 'holds' || listed === 'named difference' ? 'missing' : listed;
}

// A row that ran: missing when its record is absent, else the listed status when it says unsteady
// or differs, else differs or named difference when the values differ. A row that matches is
// holds, unless it is absent or not provable: those keep their listed status, apart from the verdict.
function statusOfRun(listed, parity) {
  if (isMissingRecord(parity)) {
    return 'missing';
  }
  if (listed === 'unsteady' || listed === 'differs') {
    return listed;
  }
  if (parity.differences.length === 0) {
    return listed === 'absent' || listed === 'not provable' ? listed : 'holds';
  }
  return listed === 'named difference' ? 'named difference' : 'differs';
}

// A missing record is one difference at the root with no expected side.
function isMissingRecord(parity) {
  return parity.differences.some(
    (difference) => difference.path === '' && !('expected' in difference),
  );
}

function stateOf(item) {
  if (item.noticedBy !== '') {
    return 'noticed';
  }
  return item.reason !== '' ? 'reasoned' : 'unnoticed';
}

function countsOf(rows) {
  const counts = Object.fromEntries(REPORT_STATUSES.map((status) => [status, 0]));
  for (const row of rows) {
    counts[row.status] += 1;
  }
  return counts;
}

// The first line of the report, in numbers.
function headlineOf(counts, breaks) {
  const broken = PROBLEMS.reduce((sum, status) => sum + counts[status], 0);
  const noticed = breaks.filter((item) => item.state === 'noticed').length;
  const unnoticed = breaks.filter((item) => item.state === 'unnoticed').length;
  return `${broken} broken, ${counts.holds} hold, ${counts['named difference']} named differences, ${counts.absent + counts['not provable']} apart, ${counts.pending} pending; ${breaks.length} breaks: ${noticed} noticed, ${unnoticed} unnoticed`;
}

// Each break kind with how many breaks are noticed, have a reason, or are unnoticed.
function breaksPerKind(breaks) {
  const kinds = Object.fromEntries(
    BREAK_KINDS.map((kind) => [kind, { noticed: 0, reasoned: 0, unnoticed: 0 }]),
  );
  for (const item of breaks) {
    kinds[item.kind][item.state] += 1;
  }
  return kinds;
}

// The commits and the latest time of each side: the legacy record, and the target that ran.
function sidesOf(parities) {
  const side = (commits, times) => ({
    commits: [...new Set(commits.filter((value) => value !== null))],
    time:
      times
        .filter((value) => value !== null)
        .sort()
        .at(-1) ?? null,
  });
  return {
    legacy: side(
      parities.map((parity) => parity.commit.expected),
      parities.map((parity) => parity.recordedAt.expected),
    ),
    target: side(
      parities.map((parity) => parity.commit.actual),
      parities.map((parity) => parity.recordedAt.actual),
    ),
  };
}

// The replacement counts of each rule in each group, summed per side. A side with no record (the
// null of a missing record) adds nothing, so unequal sums mark a difference.
function replacementsOf(parities) {
  const sums = new Map();
  const add = (group, rule, side, count) => {
    const key = `${group}\n${rule}`;
    const entry = sums.get(key) ?? { group, rule, expected: 0, actual: 0 };
    entry[side] += count;
    sums.set(key, entry);
  };
  for (const parity of parities) {
    for (const side of ['expected', 'actual']) {
      const counts = parity.replaced[side];
      if (counts === null) {
        continue;
      }
      for (const [rule, count] of Object.entries(counts)) {
        add(parity.group, rule, side, count);
      }
    }
  }
  return [...sums.values()]
    .map((entry) => ({ ...entry, unequal: entry.expected !== entry.actual }))
    .sort((a, b) => a.group.localeCompare(b.group) || a.rule.localeCompare(b.rule));
}
