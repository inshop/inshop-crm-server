import { PROBLEMS } from './verdict.mjs';

// The inline style and script of the parity report. The page loads nothing from the network.
// The style follows the colour scheme of the reader and has a print style; the script filters the
// rows and opens every row before the page is printed.
export const STYLE = `
:root { color-scheme: light dark; --fg: #1d1f23; --bg: #ffffff; --muted: #5d636d; --line: #d5d9e0; --red: #b42318; --green: #067647; --mark: #fde68a; }
@media (prefers-color-scheme: dark) {
  :root { --fg: #e6e8ec; --bg: #14161a; --muted: #a0a6b1; --line: #3a3f48; --red: #ff8a80; --green: #6ce3a1; --mark: #6b5a12; }
}
body { font: 14px/1.5 system-ui, sans-serif; color: var(--fg); background: var(--bg); margin: 0 auto; max-width: 1100px; padding: 16px; }
h1 { font-size: 22px; margin: 8px 0; }
h2 { font-size: 18px; margin: 24px 0 8px; border-bottom: 1px solid var(--line); }
h3 { font-size: 15px; margin: 16px 0 6px; }
h4 { font-size: 13px; margin: 4px 0; color: var(--muted); }
.headline { font-weight: 600; font-size: 15px; }
.headline.red, .status.differs, .status.missing, .status.unsteady { color: var(--red); }
.headline.green, .status.holds { color: var(--green); }
table { border-collapse: collapse; margin: 4px 0; }
th, td { border: 1px solid var(--line); padding: 3px 8px; text-align: left; vertical-align: top; }
pre { background: transparent; border: 1px solid var(--line); padding: 8px; overflow-x: auto; white-space: pre-wrap; word-break: break-all; }
mark { background: var(--mark); color: inherit; display: block; }
.filters { display: flex; flex-wrap: wrap; gap: 8px; align-items: center; margin: 8px 0; }
.filters input[type=search] { min-width: 220px; }
.row { border-bottom: 1px solid var(--line); padding: 6px 0; }
.row summary { cursor: pointer; }
.row[hidden] { display: none; }
.sides { display: grid; grid-template-columns: 1fr 1fr; gap: 12px; }
dl { display: grid; grid-template-columns: max-content 1fr; gap: 2px 12px; }
dt { color: var(--muted); }
dd { margin: 0; }
.differences code { word-break: break-all; }
#count { color: var(--muted); }
@media print {
  body { color: #000; background: #fff; max-width: none; font-size: 11px; }
  .filters, #count { display: none; }
  .row { break-inside: avoid; }
  pre { white-space: pre-wrap; }
  a { color: inherit; }
}
`;

export const SCRIPT = `
(() => {
  const PROBLEMS = ${JSON.stringify(PROBLEMS)};
  const rows = [...document.querySelectorAll('details.row')];
  const search = document.getElementById('search');
  const filters = ['group', 'area', 'status'].map((name) => [name, document.getElementById(name)]);
  const problems = document.getElementById('problems');
  const count = document.getElementById('count');
  const matches = (row) =>
    (search.value === '' || row.textContent.toLowerCase().includes(search.value.toLowerCase())) &&
    filters.every(([name, control]) => control.value === '' || row.dataset[name] === control.value) &&
    (!problems.checked || PROBLEMS.includes(row.dataset.status));
  const apply = () => {
    let shown = 0;
    for (const row of rows) {
      row.hidden = !matches(row);
      if (!row.hidden) shown += 1;
    }
    count.textContent = shown + ' of ' + rows.length + ' rows';
  };
  for (const control of [search, problems, ...filters.map(([, control]) => control)]) {
    control.addEventListener('input', apply);
    control.addEventListener('change', apply);
  }
  window.addEventListener('beforeprint', () => {
    for (const row of rows) row.open = true;
  });
  apply();
})();
`;
