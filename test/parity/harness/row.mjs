import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { basename, dirname, join } from 'node:path';
import { TestRunner } from 'vitest';
import { baseUrl, commits, coverageFolder, recordMode, targetOf } from '../settings.mjs';
import { compare } from './compare.mjs';
import { coverage } from './coverage.mjs';
import { normalise } from './normalise.mjs';

// The parsed coverage of each area, by the folder it is read from, so a spec reads its file once
// and not once per row.
const listings = new Map();

function listingOf(area) {
  const key = `${coverageFolder()}\n${area}`;
  if (!listings.has(key)) {
    listings.set(key, coverage(area));
  }
  return listings.get(key);
}

// Checks one row of the coverage list from a spec. It captures what the target sent and saw, and
// normalises it. In record mode, on the legacy target only, it writes the record beside the spec.
// In replay it compares the capture with the record, and fails on a difference unless the row is
// a named difference, and always on a missing record. It sets task.meta.parity before it fails,
// for the report.
/**
 * @param {string} id
 * @param {() => unknown} capture
 * @param {import('./normalise.mjs').Options} [options]
 */
export async function row(id, capture, options = {}) {
  const task = TestRunner.getCurrentTest();
  if (task === undefined) {
    throw new Error(`row(${id}) runs only inside a test`);
  }
  if (task.meta.parity !== undefined) {
    throw new Error(`row(${id}): a test has one row, and this test has one already`);
  }
  const spec = task.file.filepath;
  const area = basename(dirname(spec));
  const entry = listingOf(area).rows.get(id);
  if (entry === undefined) {
    throw new Error(`${id} has no row in the coverage list of ${area}`);
  }
  const target = targetOf();
  if (recordMode() && target !== 'legacy') {
    throw new Error(`record mode runs only on the legacy target, not on ${target}`);
  }
  const started = performance.now();
  const seen = await capture();
  const milliseconds = Math.round(performance.now() - started);
  const { value, replaced } = normalise(seen, options, baseUrl());
  const pins = commits();
  const current = {
    value,
    replaced,
    commit: target === 'new' ? pins.new : pins.legacy,
    recordedAt: new Date().toISOString(),
    milliseconds,
  };
  const file = join(dirname(spec), 'records', `${id}.json`);
  const scope = { id, group: entry.group, area, target };

  if (recordMode()) {
    mkdirSync(dirname(file), { recursive: true });
    writeFileSync(file, `${JSON.stringify(current, null, 2)}\n`);
    task.meta.parity = parityOf(scope, current, current, []);
    return;
  }

  const record = existsSync(file) ? JSON.parse(readFileSync(file, 'utf8')) : undefined;
  const differences =
    record === undefined
      ? [{ path: '', actual: value }]
      : compare({ value: record.value, replaced: record.replaced }, { value, replaced });
  task.meta.parity = parityOf(scope, record, current, differences);
  if (record === undefined) {
    throw new Error(`${id} has no record at ${file}: record it on the legacy target`);
  }
  if (differences.length > 0 && entry.status !== 'named difference') {
    const paths = differences.map((difference) => difference.path).join(', ');
    throw new Error(`${id} differs at ${paths}`);
  }
}

// The fields task.meta.parity reports. The pairs hold the record's value and the value seen; a
// missing record leaves its side null.
function parityOf({ id, group, area, target }, record, seen, differences) {
  const pair = (name) => ({ expected: record?.[name] ?? null, actual: seen[name] });
  return {
    id,
    group,
    area,
    target,
    expected: record?.value ?? null,
    actual: seen.value,
    differences,
    replaced: pair('replaced'),
    commit: pair('commit'),
    recordedAt: pair('recordedAt'),
    milliseconds: pair('milliseconds'),
  };
}
