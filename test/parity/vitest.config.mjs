import { resolve } from 'node:path';
import { configDefaults, defineConfig } from 'vitest/config';
import { ParityReporter } from './harness/report/reporter.mjs';

// The parity suite runs against the legacy services, one file at a time, each from the
// restored snapshot. The root config leaves this folder out, so `npm test` needs no services.
// After each run the parity report is written. The default reporters of vitest stay in the list
// (the console output and, in GitHub Actions, its annotations), as replacing them would drop both.
export default defineConfig({
  root: resolve(import.meta.dirname, '../..'),
  test: {
    dir: 'test/parity',
    include: ['**/*.spec.ts'],
    setupFiles: ['test/parity/setup.mjs'],
    // The default of one legacy command in services.mjs, so a test or hook that runs one is not cut
    // short before that command answers.
    testTimeout: 60000,
    hookTimeout: 60000,
    fileParallelism: false,
    passWithNoTests: true,
    reporters: [...configDefaults.reporters, new ParityReporter()],
  },
});
