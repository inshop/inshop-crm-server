import { describe, expect, it } from 'vitest';
import { pageOf } from '../parity/harness/report/page.mjs';
import { verdictOf } from '../parity/harness/report/verdict.mjs';

// The page and the verdict of a small model, built by hand: a row that is escaped, a long side, a
// marked difference and a long difference value. The run-level cases of report.spec.ts cover the
// same page through the parity config.

// A row of a small model, and the task.meta.parity of a test that ran it.
function rowOf(id: string) {
  return {
    id,
    group: 'api',
    entry: 'GET /x',
    behavior: 'an answer',
    owner: 'accounts',
    status: 'holds',
    reason: '',
  };
}
function parityOf(
  id: string,
  expected: unknown,
  actual: unknown,
  differences: { path: string; expected?: unknown; actual?: unknown }[] = [],
) {
  return {
    id,
    group: 'api',
    area: 'area',
    target: 'legacy',
    expected,
    actual,
    differences,
    replaced: { expected: {}, actual: {} },
    commit: { expected: 'legacy-commit', actual: 'new-commit' },
    recordedAt: { expected: '2026-01-01T00:00:00.000Z', actual: '2026-01-02T00:00:00.000Z' },
    milliseconds: { expected: 1, actual: 1 },
  };
}
function pageOfRows(rows: ReturnType<typeof rowOf>[], parities: ReturnType<typeof parityOf>[]) {
  return pageOf(
    verdictOf(
      [
        {
          area: 'area',
          rows: new Map(rows.map((row) => [row.id, row])),
          breaks: [],
          records: [],
        },
      ],
      parities,
    ),
  );
}

describe('the page of a model', () => {
  it('escapes a recorded value and links a long side to a body file', () => {
    const long = { long: 'x'.repeat(5000) };
    const { html, bodies } = pageOfRows(
      [rowOf('area-pages'), rowOf('area-api')],
      [
        parityOf(
          'area-pages',
          { note: '<script>alert(1)</script>' },
          { note: '<script>alert(1)</script>' },
        ),
        parityOf('area-api', long, long),
      ],
    );
    expect(html).not.toContain('<script>alert(1)');
    expect(html).toContain('&lt;script&gt;alert(1)');
    expect(html).toContain('bodies/area-api-old.txt');
    expect(bodies.map((body) => body.path)).toStrictEqual([
      'bodies/area-api-old.txt',
      'bodies/area-api-new.txt',
    ]);
  });

  it('marks the lines under a difference, in the page and in a long body file', () => {
    const long = (total: number) => ({ total, long: 'x'.repeat(5000) });
    const { html, bodies } = pageOfRows(
      [rowOf('area-pages'), rowOf('area-api')],
      [
        parityOf('area-pages', { total: 100 }, { total: 101 }, [
          { path: 'value.total', expected: 100, actual: 101 },
        ]),
        parityOf('area-api', long(100), long(101), [
          { path: 'value.total', expected: 100, actual: 101 },
        ]),
      ],
    );
    expect(html).toContain('<mark>value.total = 100</mark>');
    const old = bodies.find((body) => body.path === 'bodies/area-api-old.txt')?.text ?? '';
    const current = bodies.find((body) => body.path === 'bodies/area-api-new.txt')?.text ?? '';
    expect(old).toContain('> value.total = 100');
    expect(old).toContain('  value.long = ');
    expect(current).toContain('> value.total = 101');
  });

  it('writes a long difference value to a body file the page links', () => {
    const long = 'y'.repeat(5000);
    const { html, bodies } = pageOfRows(
      [rowOf('area-api')],
      [
        parityOf('area-api', { note: 'a' }, { note: 'b' }, [
          { path: 'value.note', expected: long, actual: 'b' },
        ]),
      ],
    );
    expect(html).toContain('bodies/area-api-difference-0-old.txt');
    expect(bodies.find((body) => body.path === 'bodies/area-api-difference-0-old.txt')?.text).toBe(
      JSON.stringify(long),
    );
  });
});
