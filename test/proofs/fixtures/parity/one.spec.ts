import { expect, it } from 'vitest';
import { runIn } from '../../../parity/services.mjs';

// A parity test file of one test, run only by the harness proof, which checks that the
// snapshot is restored before it.
it('runs a command in the restored database', async () => {
  const result = await runIn('legacy-db', ['echo', 'one']);
  expect(result.exitCode).toBe(0);
});
