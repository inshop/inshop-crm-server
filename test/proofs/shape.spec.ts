import { execFile } from 'node:child_process';
import { copyFile, mkdir, mkdtemp, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { promisify } from 'node:util';
import { ESLint } from 'eslint';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { checkStructure } from '../../scripts/checks/structure.mjs';

// Each bad tree or snippet is given to the project's own checks and must be refused.
const ROOT = resolve(import.meta.dirname, '../..');
const run = promisify(execFile);

// A small tree of the project's map: the map and the rules it names, with the
// files the case puts in it.
async function treeWith(files: Record<string, string>): Promise<string> {
  const root = await mkdtemp(join(tmpdir(), 'shape-'));
  await copyFile(join(ROOT, 'ARCHITECTURE.md'), join(root, 'ARCHITECTURE.md'));
  for (const [path, content] of Object.entries(files)) {
    await mkdir(dirname(join(root, path)), { recursive: true });
    await writeFile(join(root, path), content);
  }
  return root;
}

// Runs a check binary in a tree and returns its exit code and output.
async function runCheck(
  command: string,
  args: string[],
  cwd: string,
): Promise<{ code: number; output: string }> {
  try {
    const { stdout, stderr } = await run(join(ROOT, 'node_modules/.bin', command), args, { cwd });
    return { code: 0, output: stdout + stderr };
  } catch (error) {
    const failure = error as { code?: number; stdout?: string; stderr?: string };
    return { code: failure.code ?? 1, output: `${failure.stdout ?? ''}${failure.stderr ?? ''}` };
  }
}

describe('the structure check refuses a bad tree', () => {
  it('refuses a folder that no module or shared place owns', async () => {
    const root = await treeWith({ 'src/rogue/thing.ts': 'export const thing = 1;\n' });
    expect(checkStructure(root).join('\n')).toContain('src/rogue/thing.ts');
    await rm(root, { recursive: true, force: true });
  });

  it('refuses a module without storage.ts', async () => {
    const root = await treeWith({
      'src/modules/accounts/index.ts': "export { x } from './entry.js';\n",
      'src/modules/accounts/entry.ts': 'export const x = 1;\n',
      'src/modules/accounts/service.ts': 'export const y = 1;\n',
    });
    expect(checkStructure(root).join('\n')).toContain('src/modules/accounts/storage.ts is missing');
    await rm(root, { recursive: true, force: true });
  });

  it('refuses a utils folder', async () => {
    const root = await treeWith({ 'src/shared/access/utils/token.ts': 'export const t = 1;\n' });
    expect(checkStructure(root).join('\n')).toContain('grab-bag');
    await rm(root, { recursive: true, force: true });
  });

  it('refuses a folder of more than 12 files', async () => {
    const files = Object.fromEntries(
      Array.from({ length: 13 }, (_, index) => [
        `src/shared/health/part-${String(index)}.ts`,
        'export const x = 1;\n',
      ]),
    );
    const root = await treeWith(files);
    expect(checkStructure(root).join('\n')).toContain('src/shared/health holds 13 files');
    await rm(root, { recursive: true, force: true });
  });

  it('refuses a subfolder of fewer than 3 files', async () => {
    const root = await treeWith({ 'src/shared/logs/parts/one.ts': 'export const x = 1;\n' });
    expect(checkStructure(root).join('\n')).toContain('at least 3 needed');
    await rm(root, { recursive: true, force: true });
  });

  it('refuses a file named for its folder', async () => {
    const root = await treeWith({ 'src/shared/health/health.ts': 'export const x = 1;\n' });
    expect(checkStructure(root).join('\n')).toContain(
      'src/shared/health/health.ts repeats its folder name',
    );
    await rm(root, { recursive: true, force: true });
  });

  it('refuses an entry that imports storage', async () => {
    const root = await treeWith({
      'src/modules/accounts/index.ts': "export { x } from './entry.js';\n",
      'src/modules/accounts/entry.ts': "import { z } from './storage.js';\nexport const x = z;\n",
      'src/modules/accounts/service.ts': 'export const y = 1;\n',
      'src/modules/accounts/storage.ts': 'export const z = 1;\n',
    });
    expect(checkStructure(root).join('\n')).toContain(
      'src/modules/accounts/entry.ts imports storage or typeorm',
    );
    await rm(root, { recursive: true, force: true });
  });

  it('refuses a storage file that imports the service', async () => {
    const root = await treeWith({
      'src/modules/accounts/index.ts': "export { x } from './entry.js';\n",
      'src/modules/accounts/entry.ts': 'export const x = 1;\n',
      'src/modules/accounts/service.ts': 'export const y = 1;\n',
      'src/modules/accounts/storage.ts': "import { y } from './service.js';\nexport const z = y;\n",
    });
    expect(checkStructure(root).join('\n')).toContain(
      'src/modules/accounts/storage.ts imports the service or the entry',
    );
    await rm(root, { recursive: true, force: true });
  });
});

describe('the boundaries check refuses a bad tree', () => {
  it('refuses an import cycle', async () => {
    const root = await treeWith({
      'src/shared/alpha/alpha.ts': "import { b } from '../beta/beta.js';\nexport const a = b;\n",
      'src/shared/beta/beta.ts': "import { a } from '../alpha/alpha.js';\nexport const b = a;\n",
    });
    const config = join(ROOT, '.dependency-cruiser.cjs');
    const result = await runCheck('depcruise', ['--config', config, 'src'], root);
    expect(result.code).not.toBe(0);
    expect(result.output).toContain('no-circular');
    await rm(root, { recursive: true, force: true });
  });

  it('refuses an import past the index of a module', async () => {
    const root = await treeWith({
      'src/modules/accounts/index.ts': "export { x } from './entry.js';\n",
      'src/modules/accounts/entry.ts': 'export const x = 1;\n',
      'src/modules/accounts/service.ts': 'export const y = 1;\n',
      'src/modules/accounts/storage.ts': 'export const z = 1;\n',
      'src/modules/work/index.ts': "export { q } from './entry.js';\n",
      'src/modules/work/entry.ts':
        "import { z } from '../accounts/storage.js';\nexport const q = z;\n",
      'src/modules/work/service.ts': 'export const w = 1;\n',
      'src/modules/work/storage.ts': 'export const v = 1;\n',
    });
    const config = join(ROOT, '.dependency-cruiser.cjs');
    const result = await runCheck('depcruise', ['--config', config, 'src'], root);
    expect(result.code).not.toBe(0);
    expect(result.output).toContain('accounts-reached-through-index');
    await rm(root, { recursive: true, force: true });
  });

  it('refuses a type-only import past the index of a module', async () => {
    const root = await treeWith({
      'src/modules/accounts/index.ts': "export { x } from './entry.js';\n",
      'src/modules/accounts/entry.ts': 'export const x = 1;\n',
      'src/modules/accounts/service.ts': 'export const y = 1;\n',
      'src/modules/accounts/storage.ts': 'export type Z = number;\n',
      'src/modules/work/index.ts': "export { q } from './entry.js';\n",
      'src/modules/work/entry.ts':
        "import type { Z } from '../accounts/storage.js';\nexport const q: Z = 1;\n",
      'src/modules/work/service.ts': 'export const w = 1;\n',
      'src/modules/work/storage.ts': 'export const v = 1;\n',
    });
    const config = join(ROOT, '.dependency-cruiser.cjs');
    const result = await runCheck('depcruise', ['--config', config, 'src'], root);
    expect(result.code).not.toBe(0);
    expect(result.output).toContain('accounts-reached-through-index');
    await rm(root, { recursive: true, force: true });
  });

  it('refuses a shared place that imports a module', async () => {
    const root = await treeWith({
      'src/modules/accounts/index.ts': 'export const x = 1;\n',
      'src/shared/health/check.ts':
        "import { x } from '../../modules/accounts/index.js';\nexport const y = x;\n",
    });
    const config = join(ROOT, '.dependency-cruiser.cjs');
    const result = await runCheck('depcruise', ['--config', config, 'src'], root);
    expect(result.code).not.toBe(0);
    expect(result.output).toContain('shared-never-imports-a-module');
    await rm(root, { recursive: true, force: true });
  });

  it('refuses product code that imports a test', async () => {
    const root = await treeWith({
      'src/shared/health/check.ts':
        "import { t } from '../../../test/fixture.js';\nexport const y = t;\n",
      'test/fixture.ts': 'export const t = 1;\n',
    });
    const config = join(ROOT, '.dependency-cruiser.cjs');
    const result = await runCheck('depcruise', ['--config', config, 'src', 'test'], root);
    expect(result.code).not.toBe(0);
    expect(result.output).toContain('product-never-imports-tests');
    await rm(root, { recursive: true, force: true });
  });

  it('refuses a module that imports a module its map does not list', async () => {
    const root = await treeWith({
      'src/modules/work/index.ts': 'export const q = 1;\n',
      'src/modules/accounts/index.ts': "export { w } from './service.js';\n",
      'src/modules/accounts/service.ts':
        "import { q } from '../work/index.js';\nexport const w = q;\n",
    });
    const config = join(ROOT, '.dependency-cruiser.cjs');
    const result = await runCheck('depcruise', ['--config', config, 'src'], root);
    expect(result.code).not.toBe(0);
    expect(result.output).toContain('accounts-imports-only-listed-modules');
    await rm(root, { recursive: true, force: true });
  });
});

describe('the shared-once lint bans refuse a bad snippet', () => {
  // The snippet is linted as the text of src/app.module.ts, a real file of src.
  const PROBE = resolve(ROOT, 'src/app.module.ts');
  let eslint: ESLint;

  beforeAll(() => {
    eslint = new ESLint({ cwd: ROOT });
  });

  async function ruleIdsOf(code: string): Promise<string[]> {
    const results = await eslint.lintText(code, { filePath: PROBE });
    return results.flatMap((result) => result.messages).map((message) => message.ruleId ?? '');
  }

  it('refuses process.env outside the settings place', async () => {
    expect(await ruleIdsOf('export const port = process.env.PORT;\n')).toContain(
      'no-restricted-properties',
    );
  });

  it('refuses a console call outside the logs place', async () => {
    expect(await ruleIdsOf("export const hello = (): void => console.log('hello');\n")).toContain(
      'no-console',
    );
  });

  it('refuses a typeorm import outside its places', async () => {
    expect(
      await ruleIdsOf("import { DataSource } from 'typeorm';\nexport const d = DataSource;\n"),
    ).toContain('no-restricted-imports');
  });

  it('refuses reading the clock outside the clock place', async () => {
    expect(await ruleIdsOf('export const now = Date.now();\n')).toContain('no-restricted-syntax');
  });

  it('refuses a new Date outside the clock place', async () => {
    expect(await ruleIdsOf('export const now = new Date();\n')).toContain('no-restricted-syntax');
  });

  it('refuses a logger built outside the logs place', async () => {
    const code =
      "import { Logger } from '@nestjs/common';\nexport const log = new Logger('app');\n";
    expect(await ruleIdsOf(code)).toContain('no-restricted-syntax');
  });
});

describe('the unused check refuses an unused export', () => {
  let root: string;

  beforeAll(async () => {
    root = await treeWith({
      'package.json': '{ "name": "probe", "type": "module" }\n',
      'src/main.ts': "import { used } from './shared/box/box.js';\nexport const value = used;\n",
      'src/shared/box/box.ts': 'export const used = 1;\nexport const unused = 2;\n',
    });
    await copyFile(join(ROOT, 'knip.json'), join(root, 'knip.json'));
  });

  afterAll(async () => {
    await rm(root, { recursive: true, force: true });
  });

  it('refuses an export nothing uses', async () => {
    const result = await runCheck('knip', [], root);
    expect(result.code).not.toBe(0);
    expect(result.output).toContain('unused');
  }, 120_000);
});
