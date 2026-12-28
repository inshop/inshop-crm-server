import { existsSync, mkdirSync, readdirSync, writeFileSync } from 'node:fs';
import { basename, join, resolve } from 'node:path';
import { coverageFolder, reportFolder, SUITE, suiteAreas } from '../../settings.mjs';
import { coverage } from '../coverage.mjs';
import { pageOf } from './page.mjs';
import { verdictOf } from './verdict.mjs';

// The vitest reporter of the parity suite. After a run it judges the areas the run covers and
// writes the static report into reportFolder(). The whole suite judges every area of suiteAreas(); a
// folder of one area judges that area, when its coverage file exists. It sets the exit code when
// the report is red, and never deletes the folder, since runs can overlap.
export class ParityReporter {
  /** @param {{ config: { dir: string } }} ctx */
  onInit(ctx) {
    this.dir = resolve(ctx.config.dir);
  }

  /** @param {ReadonlyArray<{ children: { allTests(): Iterable<{ meta(): Record<string, any> }> } }>} testModules */
  onTestRunEnd(testModules) {
    const areas = judgedAreas(this.dir);
    if (areas.length === 0) {
      return;
    }
    try {
      const judged = areas.map(({ area, folder }) => ({
        area,
        ...coverage(area),
        records: recordIdsOf(folder),
      }));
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

// The areas a run judges, each with its folder: every area of the suite, or the folder's own area
// when its coverage file exists. A folder with no coverage file judges nothing.
function judgedAreas(dir) {
  if (dir === SUITE) {
    return suiteAreas().map((area) => ({ area, folder: join(SUITE, area) }));
  }
  const area = basename(dir);
  return existsSync(join(coverageFolder(), `${area}.md`)) ? [{ area, folder: dir }] : [];
}

// The ids of the records beside a spec folder: records/<id>.json, one each. A record is judged
// against the coverage rows, so a record that names no row turns the report red.
function recordIdsOf(folder) {
  const records = join(folder, 'records');
  if (!existsSync(records)) {
    return [];
  }
  return readdirSync(records)
    .filter((name) => name.endsWith('.json'))
    .map((name) => name.slice(0, -'.json'.length));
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
