import { resolve } from 'node:path';
import { ESLint } from 'eslint';
import prettier from 'prettier';
import { beforeAll, describe, expect, it } from 'vitest';

// Each bad snippet goes through the project's own ESLint and Prettier config,
// so the proof fails if the config stops refusing it. The snippet is linted as the
// text of a real file of src, since the typed rules read only files of the project.
const ROOT = resolve(import.meta.dirname, '../..');
const PROBE = resolve(ROOT, 'src/app.module.ts');

describe('lint and format refuse the bad code', { timeout: 120_000 }, () => {
  let eslint: ESLint;

  beforeAll(() => {
    eslint = new ESLint({ cwd: ROOT });
  });

  async function ruleIdsOf(code: string, filePath = PROBE): Promise<string[]> {
    const results = await eslint.lintText(code, { filePath });
    return results.flatMap((result) => result.messages).map((message) => message.ruleId ?? '');
  }

  async function formatted(code: string): Promise<boolean> {
    const config = await prettier.resolveConfig(PROBE);
    return prettier.check(code, { ...config, filepath: PROBE });
  }

  it('refuses a badly formatted file', async () => {
    expect(await formatted('export const value    =   1\n')).toBe(false);
    expect(await formatted('export const value = 1;\n')).toBe(true);
  });

  it('refuses a floating promise', async () => {
    const code = 'async function work(): Promise<number> {\n  return 1;\n}\nwork();\n';
    expect(await ruleIdsOf(code)).toContain('@typescript-eslint/no-floating-promises');
  });

  it('refuses an any', async () => {
    const code = 'export const value: any = 1;\n';
    expect(await ruleIdsOf(code)).toContain('@typescript-eslint/no-explicit-any');
  });

  it('refuses an empty class that is not decorated', async () => {
    expect(await ruleIdsOf('export class Empty {}\n')).toContain(
      '@typescript-eslint/no-extraneous-class',
    );
  });

  it('allows an empty class with a decorator, as a Nest module is', async () => {
    const code = [
      'declare function Module(meta: object): ClassDecorator;',
      '@Module({})',
      'export class Empty {}',
      '',
    ].join('\n');
    expect(await ruleIdsOf(code)).not.toContain('@typescript-eslint/no-extraneous-class');
  });

  it('refuses a file of 401 counted lines', async () => {
    const lines = Array.from(
      { length: 401 },
      (_, index) => `export const value${String(index)} = ${String(index)};`,
    );
    expect(await ruleIdsOf(lines.join('\n'))).toContain('max-lines');
  });

  it('refuses a function of complexity 21', async () => {
    const branches = Array.from(
      { length: 20 },
      (_, index) => `  if (n === ${String(index)}) total += 1;`,
    );
    const code = [
      'export function count(n: number): number {',
      '  let total = 0;',
      ...branches,
      '  return total;',
      '}',
      '',
    ].join('\n');
    expect(await ruleIdsOf(code)).toContain('complexity');
  });

  it('refuses eval', async () => {
    expect(await ruleIdsOf('export const value = eval("1 + 1");\n')).toContain('no-eval');
  });

  it('refuses a shell exec', async () => {
    const code = [
      "import { exec } from 'node:child_process';",
      "export const run = (): void => exec('ls');",
      '',
    ].join('\n');
    expect(await ruleIdsOf(code)).toContain('no-restricted-syntax');
  });

  it('refuses a command run through the child_process module object', async () => {
    const code = [
      "import * as cp from 'node:child_process';",
      'export const list = (dir: string): Buffer => cp.execSync(`ls ${dir}`);',
      '',
    ].join('\n');
    expect(await ruleIdsOf(code)).toContain('no-restricted-syntax');
  });

  it('refuses a default import of child_process', async () => {
    const code = [
      "import cp from 'node:child_process';",
      "export const run = (): void => cp.execFile('ls', []);",
      '',
    ].join('\n');
    expect(await ruleIdsOf(code)).toContain('no-restricted-syntax');
  });

  it('refuses a dynamic import of child_process', async () => {
    const code = [
      "export const load = async (): Promise<unknown> => import('node:child_process');",
      '',
    ].join('\n');
    expect(await ruleIdsOf(code)).toContain('no-restricted-syntax');
  });

  it('allows the exec of a regular expression', async () => {
    expect(await ruleIdsOf("export const match = /a/.exec('a');\n")).not.toContain(
      'no-restricted-syntax',
    );
  });

  it('refuses a command run through a shell', async () => {
    const code = [
      "import { execFile } from 'node:child_process';",
      "export const run = (): void => execFile('ls', [], { shell: true });",
      '',
    ].join('\n');
    expect(await ruleIdsOf(code)).toContain('no-restricted-syntax');
  });

  it('refuses a command built as a shell string', async () => {
    const code = [
      "import { execSync } from 'node:child_process';",
      'export const list = (dir: string): Buffer => execSync(`ls ${dir}`);',
      '',
    ].join('\n');
    expect(await ruleIdsOf(code)).toContain('no-restricted-syntax');
  });

  it('refuses a shell exec promisified under another name', async () => {
    const code = [
      "import { exec } from 'node:child_process';",
      "import { promisify } from 'node:util';",
      'const run = promisify(exec);',
      'export const list = (dir: string): Promise<unknown> => run(`ls ${dir}`);',
      '',
    ].join('\n');
    expect(await ruleIdsOf(code)).toContain('no-restricted-syntax');
  });

  it('refuses a shell string run by execSync imported under another name', async () => {
    const code = [
      "import { execSync as sh } from 'node:child_process';",
      'export const list = (dir: string): Buffer => sh(`ls ${dir}`);',
      '',
    ].join('\n');
    expect(await ruleIdsOf(code)).toContain('no-restricted-syntax');
  });

  it('refuses an exec imported under a string name', async () => {
    const code = [
      "import { 'exec' as run } from 'node:child_process';",
      "export const go = (): void => run('ls');",
      '',
    ].join('\n');
    expect(await ruleIdsOf(code)).toContain('no-restricted-syntax');
  });

  it('refuses an exec re-exported from child_process', async () => {
    expect(await ruleIdsOf("export { exec } from 'node:child_process';\n")).toContain(
      'no-restricted-syntax',
    );
  });

  it('refuses every export of the child_process module object', async () => {
    expect(await ruleIdsOf("export * from 'node:child_process';\n")).toContain(
      'no-restricted-syntax',
    );
  });

  it('refuses a shell string in a commonjs file', async () => {
    const code = [
      'module.exports.find = (pool, id) =>',
      '  pool.query(`SELECT * FROM project WHERE id = ${id}`);',
      '',
    ].join('\n');
    expect(await ruleIdsOf(code, resolve(ROOT, 'scripts/checks/probe.cjs'))).toContain(
      'no-restricted-syntax',
    );
  });

  it('refuses the child_process module taken by require', async () => {
    const code = [
      "const cp = require('node:child_process');",
      'module.exports.list = (dir) => cp.execSync(`ls ${dir}`);',
      '',
    ].join('\n');
    expect(await ruleIdsOf(code, resolve(ROOT, 'scripts/checks/probe.cjs'))).toContain(
      'no-restricted-syntax',
    );
  });

  it('refuses the child_process module taken through createRequire', async () => {
    const code = [
      "import { createRequire } from 'node:module';",
      'const load = createRequire(import.meta.url);',
      "export const cp = load('node:child_process');",
      '',
    ].join('\n');
    expect(await ruleIdsOf(code)).toContain('no-restricted-syntax');
  });

  it('refuses the child_process module taken through getBuiltinModule', async () => {
    expect(
      await ruleIdsOf("export const cp = process.getBuiltinModule('node:child_process');\n"),
    ).toContain('no-restricted-syntax');
  });

  it('refuses a string run as code by a timer', async () => {
    expect(
      await ruleIdsOf("export const later = (): void => setTimeout('work()', 1);\n"),
    ).toContain('@typescript-eslint/no-implied-eval');
  });

  it('refuses a string run as code by a timer in a script', async () => {
    // A script is linted as a .mjs file, where the core rule applies and no types are read.
    const results = await eslint.lintText("setTimeout('work()', 1);\n", {
      filePath: resolve(ROOT, 'scripts/checks/probe.mjs'),
    });
    const ruleIds = results.flatMap((result) => result.messages).map((message) => message.ruleId);
    expect(ruleIds).toContain('no-implied-eval');
  });

  it('refuses an interpolated query', async () => {
    const code = [
      'declare const pool: { query: (text: string) => Promise<unknown> };',
      'export const find = (id: string): Promise<unknown> =>',
      '  pool.query(`SELECT * FROM project WHERE id = ${id}`);',
      '',
    ].join('\n');
    expect(await ruleIdsOf(code)).toContain('no-restricted-syntax');
  });

  it('refuses a concatenated query', async () => {
    const code = [
      'declare const pool: { query: (text: string) => Promise<unknown> };',
      'export const find = (id: string): Promise<unknown> =>',
      "  pool.query('SELECT * FROM project WHERE id = ' + id);",
      '',
    ].join('\n');
    expect(await ruleIdsOf(code)).toContain('no-restricted-syntax');
  });
});
