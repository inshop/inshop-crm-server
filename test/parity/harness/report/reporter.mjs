import { existsSync, mkdirSync, readdirSync, writeFileSync } from 'node:fs';
import { basename, join, resolve } from 'node:path';
import { coverageFolder, MARKER, reportFolder } from '../../settings.mjs';
import { coverage } from '../coverage.mjs';
import { pageOf } from './page.mjs';
import { verdictOf } from './verdict.mjs';

// The vitest reporter of the parity suite. After a run it judges the areas the run covers and
// writes the static report into reportFolder(). The whole suite judges every area folder with a
// target marker; a folder of one area judges that area, when its coverage file exists. It sets the
// exit code when the report is red, and never deletes the folder, since runs can overlap.
const SUITE = 'test/parity';

export class ParityReporter {
  /** @param {{ config: { dir: string, root: string } }} ctx */
  onInit(ctx) {
    this.dir = resolve(ctx.config.dir);
    this.root = resolve(ctx.config.root);
  }

  /** @param {ReadonlyArray<{ children: { allTests(): Iterable<{ meta(): Record<string, any> }> } }>} testModules */
  onTestRunEnd(testModules) {
    const areas = judgedAreas(this.dir, this.root);
    if (areas.length === 0) {
      return;
    }
    try {
      const judged = areas.map((area) => ({ area, ...coverage(area) }));
      const parities = testModules.flatMap((testModule) =>
        [...testModule.children.allTests()]
          .map((test) => test.meta().parity)
          .filter((parity) => parity !== undefined),
      );
      const model = verdictOf(judged, parities);
      const folder = reportFolder();
      write(folder, pageOf(model));
      console.log(`parity report: ${join(folder, 'index.html')}`);
      if (model.red) {
        console.error(
          `parity report is red:\n${model.problems.map((problem) => `  ${problem}`).join('\n')}`,
        );
        setFailed();
      }
    } catch (error) {
      console.error(`parity report: ${error.message}`);
      setFailed();
    }
  }
}

// The areas a run judges: every area folder of the suite, or the folder's own area when its
// coverage file exists. A folder with no coverage file judges nothing.
function judgedAreas(dir, root) {
  const suite = join(root, SUITE);
  if (dir === suite) {
    return readdirSync(suite, { withFileTypes: true })
      .filter((entry) => entry.isDirectory() && existsSync(join(suite, entry.name, MARKER)))
      .map((entry) => entry.name)
      .sort();
  }
  const area = basename(dir);
  return existsSync(join(coverageFolder(), `${area}.md`)) ? [area] : [];
}

// Writes the page and its body files. Folders are created, and nothing is deleted.
function write(folder, { html, bodies }) {
  mkdirSync(join(folder, 'bodies'), { recursive: true });
  writeFileSync(join(folder, 'index.html'), html);
  for (const body of bodies) {
    writeFileSync(join(folder, body.path), body.text);
  }
}

function setFailed() {
  if (!process.exitCode) {
    process.exitCode = 1;
  }
}
