import { execFile } from 'node:child_process';
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { promisify } from 'node:util';

// A throwaway PostgreSQL cluster, started with initdb and pg_ctl and listening
// only on a unix socket in a short temporary directory. It uses only built-in
// modules and erasable TypeScript, so the check scripts can import it with Node.
const run = promisify(execFile);

const USER = 'postgres';
const PORT = 5432;

export interface Cluster {
  // The socket directory: a host that starts with a slash is a unix socket.
  host: string;
  port: number;
  user: string;
  database: string;
  stop: () => Promise<void>;
}

export async function startPostgres(): Promise<Cluster> {
  const root = await mkdtemp(join(tmpdir(), 'pg-'));
  const data = join(root, 'data');
  try {
    await run('initdb', ['-D', data, '-U', USER, '--auth=trust', '-E', 'UTF8']);
    await run('pg_ctl', [
      '-D',
      data,
      '-l',
      join(root, 'server.log'),
      '-w',
      '-o',
      `-k ${root} -p ${String(PORT)} -h ''`,
      'start',
    ]);
  } catch (error) {
    await rm(root, { recursive: true, force: true });
    throw error;
  }
  return {
    host: root,
    port: PORT,
    user: USER,
    database: 'postgres',
    stop: async () => {
      await run('pg_ctl', ['-D', data, '-m', 'fast', '-w', 'stop']);
      await rm(root, { recursive: true, force: true });
    },
  };
}
