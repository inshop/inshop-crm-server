import { resolve } from 'node:path';
import { defineConfig } from 'vitest/config';

// The parity suite runs against the legacy services, one file at a time, each from the
// restored snapshot. The root config leaves this folder out, so `npm test` needs no services.
export default defineConfig({
  root: resolve(import.meta.dirname, '../..'),
  test: {
    dir: 'test/parity',
    include: ['**/*.spec.ts'],
    setupFiles: ['test/parity/setup.mjs'],
    fileParallelism: false,
    passWithNoTests: true,
  },
});
