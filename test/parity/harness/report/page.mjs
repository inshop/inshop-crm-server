import { isRecord, joinPath } from '../values.mjs';
import { SCRIPT, STYLE } from './assets.mjs';
import { BREAK_KINDS } from '../coverage.mjs';
import { REPORT_STATUSES } from './verdict.mjs';

// Renders the verdict model as one static page. Every recorded or coverage value is escaped. A side
// whose text is longer than the limit goes to a body file beside the page, which the page links.
const BODY_LIMIT = 4000;

/**
 * @param {ReturnType<import('./verdict.mjs').verdictOf>} model
 * @returns {{ html: string, bodies: { path: string, text: string }[] }}
 */
export function pageOf(model) {
  const bodies = [];
  const html = [
    '<!doctype html>',
    '<html lang="en">',
    '<head>',
    '<meta charset="utf-8">',
    '<meta name="viewport" content="width=device-width, initial-scale=1">',
    '<title>Parity report</title>',
    `<style>${STYLE}</style>`,
    '</head>',
    '<body>',
    '<header><h1>Parity report</h1></header>',
    '<main>',
    verdictHtml(model),
    rowsHtml(model.rows, bodies),
    '</main>',
    `<script>${SCRIPT}</script>`,
    '</body>',
    '</html>',
  ].join('\n');
  return { html, bodies };
}

// Escapes a value for HTML text and attributes.
function esc(value) {
  return String(value)
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;');
}

function verdictHtml(model) {
  const { headline, red, problems, counts, named, apart, breaks, sides, replacements } = model;
  return [
    '<section id="verdict">',
    '<h2>Verdict</h2>',
    `<p class="headline ${red ? 'red' : 'green'}">${esc(headline)}</p>`,
    red
      ? listOf('Why it is red', problems)
      : '<p>No problem: every row holds or is a named difference, and every break is noticed or has a reason.</p>',
    '<h3>Rows by status</h3>',
    table(
      ['status', 'rows'],
      REPORT_STATUSES.map((status) => [status, counts[status]]),
    ),
    '<h3>Named differences</h3>',
    named.length === 0
      ? '<p>None.</p>'
      : table(
          ['id', 'group', 'area', 'requirement, kind and test (as written)'],
          named.map((row) => [row.id, row.group, row.area, row.reason]),
        ),
    '<h3>Breaks per kind</h3>',
    table(
      ['kind', 'noticed', 'with a reason', 'unnoticed'],
      BREAK_KINDS.map((kind) => [
        kind,
        breaks[kind].noticed,
        breaks[kind].reasoned,
        breaks[kind].unnoticed,
      ]),
    ),
    '<h3>Apart from the verdict</h3>',
    apart.length === 0
      ? '<p>None.</p>'
      : table(
          ['id', 'status', 'reason'],
          apart.map((row) => [row.id, row.status, row.reason]),
        ),
    '<h3>Commit and time of each target</h3>',
    table(
      ['side', 'commit', 'time'],
      [
        ['legacy (record)', sides.legacy.commits.join(', ') || 'none', sides.legacy.time ?? 'none'],
        ['target (run)', sides.target.commits.join(', ') || 'none', sides.target.time ?? 'none'],
      ],
    ),
    '<h3>Normaliser replacements</h3>',
    replacements.length === 0
      ? '<p>None.</p>'
      : table(
          ['group', 'rule', 'legacy', 'new', 'difference'],
          replacements.map((entry) => [
            entry.group,
            entry.rule,
            entry.expected,
            entry.actual,
            entry.unequal ? 'yes' : 'no',
          ]),
        ),
    '<h3>What it rests on</h3>',
    '<p>The legacy does what the rows of this page say, each recorded on the legacy target. Records that held on both runs are the rows that hold. Records that noticed the breaks are the breaks a record noticed. The same records on the new code are the new side of each row. What is in neither the rows nor the breaks is not proven.</p>',
    '<h3>What it does not prove</h3>',
    '<ul><li>How the real outside services behave beyond what their stubs answered.</li><li>A migration of real data, unless an anonymised copy was given.</li><li>Mail delivery.</li><li>Load.</li></ul>',
    '</section>',
  ].join('\n');
}

function rowsHtml(rows, bodies) {
  return [
    '<section id="rows">',
    '<h2>All rows</h2>',
    '<form class="filters" onsubmit="return false">',
    '<input type="search" id="search" placeholder="Search" aria-label="Search rows">',
    selectOf(
      'group',
      'All groups',
      rows.map((row) => row.group),
    ),
    selectOf(
      'area',
      'All areas',
      rows.map((row) => row.area),
    ),
    selectOf('status', 'All statuses', REPORT_STATUSES),
    '<label><input type="checkbox" id="problems"> Only problems</label>',
    '</form>',
    `<p id="count">${rows.length} rows</p>`,
    ...rows.map((row) => rowHtml(row, bodies)),
    '</section>',
  ].join('\n');
}

function selectOf(name, allLabel, values) {
  const options = [...new Set(values)]
    .sort()
    .map((value) => `<option value="${esc(value)}">${esc(value)}</option>`);
  return `<select id="${name}" aria-label="${esc(allLabel)}"><option value="">${esc(allLabel)}</option>${options.join('')}</select>`;
}

// One row: its summary, and when opened, its details and the two sides.
function rowHtml(row, bodies) {
  const attrs = `data-id="${esc(row.id)}" data-group="${esc(row.group)}" data-area="${esc(row.area)}" data-status="${esc(row.status)}"`;
  return [
    `<details class="row" ${attrs}>`,
    `<summary><code>${esc(row.id)}</code> <span class="status ${esc(row.status)}">${esc(row.status)}</span> ${esc(row.behavior)}</summary>`,
    '<dl>',
    `<dt>Group and area</dt><dd>${esc(row.group)}, ${esc(row.area)}</dd>`,
    `<dt>Entry</dt><dd><code>${esc(row.entry)}</code></dd>`,
    `<dt>Owner</dt><dd>${esc(row.owner)}</dd>`,
    `<dt>Coverage status</dt><dd>${esc(row.listed)}</dd>`,
    `<dt>Reason</dt><dd>${esc(row.reason)}</dd>`,
    '</dl>',
    row.parity === undefined ? '<p>This row did not run.</p>' : runHtml(row, bodies),
    '</details>',
  ].join('\n');
}

// What the run recorded for a row that ran: its commits and times, its differences, and its sides.
function runHtml(row, bodies) {
  const { parity } = row;
  const differences = parity.differences.map(
    (difference, index) =>
      `<li><code>${esc(difference.path)}</code>: legacy ${differenceValueHtml(row, difference, 'expected', index, bodies)}, new ${differenceValueHtml(row, difference, 'actual', index, bodies)}</li>`,
  );
  return [
    `<p>Legacy record: ${esc(parity.commit.expected ?? 'none')} at ${esc(parity.recordedAt.expected ?? 'none')}. Run on ${esc(parity.commit.actual)} at ${esc(parity.recordedAt.actual)}.</p>`,
    differences.length === 0
      ? '<p>No difference.</p>'
      : `<ul class="differences">${differences.join('')}</ul>`,
    '<div class="sides">',
    `<section><h4>Legacy (old)</h4>${sideHtml(row, 'old', parity.expected, bodies)}</section>`,
    `<section><h4>New (target)</h4>${sideHtml(row, 'new', parity.actual, bodies)}</section>`,
    '</div>',
  ].join('\n');
}

// One side of a difference: its JSON value, or a link to its body file when the value is long.
function differenceValueHtml(row, difference, side, index, bodies) {
  if (!(side in difference)) {
    return 'absent';
  }
  const text = JSON.stringify(difference[side]);
  if (text.length > BODY_LIMIT) {
    return longTextLink(
      row,
      `difference-${index}-${side === 'expected' ? 'old' : 'new'}`,
      text,
      bodies,
    );
  }
  return `<code>${esc(text)}</code>`;
}

// One side as text: a line per value, the lines of a difference marked. A long side is a body file,
// where a marked line starts with "> ", so the marks survive outside the page.
function sideHtml(row, side, value, bodies) {
  if (row.noRecord && side === 'old') {
    return '<p>No record: the row was not recorded on the legacy target.</p>';
  }
  const lines = markedLines(linesOf(value, 'value'), row.parity.differences.filter(inValue));
  const text = lines.map((line) => (line.marked ? `> ${line.text}` : `  ${line.text}`)).join('\n');
  if (text.length > BODY_LIMIT) {
    return `<p>${longTextLink(row, side, text, bodies)}</p>`;
  }
  const body = lines
    .map((line) => (line.marked ? `<mark>${esc(line.text)}</mark>` : esc(line.text)))
    .join('\n');
  return `<pre>${body}</pre>`;
}

// Writes a long text to a body file of the page, and returns the link to it.
function longTextLink(row, name, text, bodies) {
  const path = `bodies/${encodeURIComponent(row.id)}-${name}.txt`;
  bodies.push({ path, text });
  return `<a href="${esc(path)}">Full text, ${text.length} characters</a>`;
}

// The differences that concern the value: a difference of the replacement counts is listed only.
function inValue(difference) {
  return (
    difference.path === '' || difference.path === 'value' || difference.path.startsWith('value.')
  );
}

// One line per leaf of a value: its path and its JSON value. An empty object or list is one line.
function linesOf(value, path) {
  if (Array.isArray(value) || isRecord(value)) {
    const entries = Object.entries(value);
    if (entries.length === 0) {
      return [{ path, text: `${path} = ${Array.isArray(value) ? '[]' : '{}'}` }];
    }
    return entries.flatMap(([key, child]) => linesOf(child, joinPath(path, key)));
  }
  return [{ path, text: `${path} = ${JSON.stringify(value)}` }];
}

// Marks each line under a difference path, and adds a line for a difference no line of this side
// holds, so a removed value shows on the side that lost it.
function markedLines(lines, differences) {
  const marked = lines.map((line) => ({
    ...line,
    marked: differences.some((difference) => covers(difference.path, line.path)),
  }));
  for (const difference of differences) {
    if (!lines.some((line) => covers(difference.path, line.path))) {
      marked.push({ path: difference.path, text: `${difference.path} = (absent)`, marked: true });
    }
  }
  return marked;
}

function covers(differencePath, linePath) {
  return (
    differencePath === '' ||
    linePath === differencePath ||
    linePath.startsWith(`${differencePath}.`)
  );
}

function table(header, rows) {
  const head = `<tr>${header.map((cell) => `<th>${esc(cell)}</th>`).join('')}</tr>`;
  const body = rows.map(
    (cells) => `<tr>${cells.map((cell) => `<td>${esc(cell)}</td>`).join('')}</tr>`,
  );
  return `<table><thead>${head}</thead><tbody>${body.join('')}</tbody></table>`;
}

function listOf(title, items) {
  return `<h3>${esc(title)}</h3><ul>${items.map((item) => `<li>${esc(item)}</li>`).join('')}</ul>`;
}
