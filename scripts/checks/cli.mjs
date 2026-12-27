import { resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

// Runs main only when the script is run directly, so a proof can import its checks.
export function runIfMain(moduleUrl, main) {
  if (process.argv[1] !== undefined && resolve(process.argv[1]) === fileURLToPath(moduleUrl)) {
    main();
  }
}

// Prints each problem and sets the exit code: zero when there is none.
export function finish(label, problems) {
  for (const problem of problems) {
    process.stderr.write(`${label}: ${problem}\n`);
  }
  process.exitCode = problems.length === 0 ? 0 : 1;
}
