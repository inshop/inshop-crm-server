import { configDefaults, defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    include: ['test/**/*.spec.ts'],
    // The parity suite needs the legacy services and has its own config, and its fixtures run only under it.
    exclude: [...configDefaults.exclude, 'test/parity/**', 'test/proofs/fixtures/**'],
    // Tests run in random order, so none may depend on another.
    sequence: { shuffle: true },
  },
});
