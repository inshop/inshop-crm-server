import { expect, it } from 'vitest';
import { runIn } from '../../../parity/services.mjs';

// The second parity test file of one test, run only by the harness proof.
it('runs a command in the restored database', async () => {
  const result = await runIn('legacy-db', ['echo', 'two']);
  expect(result.exitCode).toBe(0);
});
