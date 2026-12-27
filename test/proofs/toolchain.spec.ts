import { copyFile, mkdir, mkdtemp, rm, symlink, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import { runCommand } from '../support/command.js';

// Each bad tree is run through the project's own npm scripts and must be refused;
// each good tree must pass, so a refusal is not caused by a broken setup.
const ROOT = resolve(import.meta.dirname, '../..');

const GOOD_SOURCE = 'export const value: number = 1;\n';
const BAD_SOURCE = "export const value: number = 'text';\n";
const GOOD_SPEC = "import { expect, it } from 'vitest';\nit('passes', () => expect(1).toBe(1));\n";
const FAILING_TEST = 'toolchain proof fails on purpose';
const BAD_SPEC = `import { expect, it } from 'vitest';\nit('${FAILING_TEST}', () => expect(1).toBe(2));\n`;

// A tree of the project's own config files, copied and never rewritten, with the
// case's source files and a link to the project's node_modules. Removed after the run.
async function runInTree(
  configs: string[],
  files: Record<string, string>,
  args: string[],
): Promise<{ code: number; output: string }> {
  const tree = await mkdtemp(join(tmpdir(), 'toolchain-'));
  try {
    for (const config of ['package.json', ...configs]) {
      await copyFile(join(ROOT, config), join(tree, config));
    }
    for (const [path, content] of Object.entries(files)) {
      await mkdir(dirname(join(tree, path)), { recursive: true });
      await writeFile(join(tree, path), content);
    }
    await symlink(join(ROOT, 'node_modules'), join(tree, 'node_modules'), 'dir');
    return await runCommand('npm', args, tree);
  } finally {
    await rm(tree, { recursive: true, force: true });
  }
}

describe('the toolchain checks refuse a bad tree and pass a good one', { timeout: 120_000 }, () => {
  it('typecheck passes a good source and refuses a type error', async () => {
    const good = await runInTree(['tsconfig.json'], { 'src/main.ts': GOOD_SOURCE }, [
      'run',
      'typecheck',
    ]);
    expect(good.code).toBe(0);

    const bad = await runInTree(['tsconfig.json'], { 'src/main.ts': BAD_SOURCE }, [
      'run',
      'typecheck',
    ]);
    expect(bad.code).not.toBe(0);
    expect(bad.output).toContain('TS2322');
  });

  it('build passes a good source and refuses a type error', async () => {
    const configs = ['tsconfig.json', 'tsconfig.build.json'];
    const good = await runInTree(configs, { 'src/main.ts': GOOD_SOURCE }, ['run', 'build']);
    expect(good.code).toBe(0);

    const bad = await runInTree(configs, { 'src/main.ts': BAD_SOURCE }, ['run', 'build']);
    expect(bad.code).not.toBe(0);
    expect(bad.output).toContain('TS2322');
  });

  it('test passes a good spec and refuses a failing one by its name', async () => {
    const configs = ['vitest.config.ts'];
    const good = await runInTree(configs, { 'test/sample.spec.ts': GOOD_SPEC }, ['test']);
    expect(good.code).toBe(0);

    const bad = await runInTree(configs, { 'test/sample.spec.ts': BAD_SPEC }, ['test']);
    expect(bad.code).not.toBe(0);
    expect(bad.output).toContain(FAILING_TEST);
  });
});
