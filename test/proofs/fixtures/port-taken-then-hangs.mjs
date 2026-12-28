import { existsSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';

// A server whose first start finds its port taken: it leaves a marker beside itself, logs
// EADDRINUSE as a JSON fatal line and exits with code 1. Its later starts never answer and
// keep running, so the deadline cuts off the last attempt while it is still starting.
const marker = resolve(import.meta.dirname, 'started-once');
if (existsSync(marker)) {
  setInterval(() => {}, 1000);
} else {
  writeFileSync(marker, '');
  process.stdout.write(
    `${JSON.stringify({ level: 'fatal', message: 'listen EADDRINUSE: address already in use' })}\n`,
  );
  process.exitCode = 1;
}
