import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    include: ['test/**/*.spec.ts'],
    // Tests run in random order, so none may depend on another.
    sequence: { shuffle: true },
  },
});
