import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { runIn } from './services.mjs';

// The demo database of the old API, saved from legacy-db as a pg_dump file.
const SNAPSHOT = resolve(import.meta.dirname, 'snapshot.sql');

// Replaces the old API's database with the snapshot: drops and creates it, then loads the file.
// A command that exits non-zero fails the restore with its error output.
export async function restoreSnapshot() {
  const dump = readFileSync(SNAPSHOT, 'utf8');
  await mustSucceed(['dropdb', '--force', '--if-exists', '-U', 'api', 'api']);
  await mustSucceed(['createdb', '-U', 'api', 'api']);
  await mustSucceed(['psql', '-q', '-v', 'ON_ERROR_STOP=1', '-U', 'api', '-d', 'api'], dump);
}

async function mustSucceed(args, input) {
  const result = await runIn('legacy-db', args, { input });
  if (result.exitCode !== 0) {
    throw new Error(`${args[0]} exited ${String(result.exitCode)}: ${result.stderr.trim()}`);
  }
}
