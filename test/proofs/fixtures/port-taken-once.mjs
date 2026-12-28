import { existsSync, writeFileSync } from 'node:fs';
import { createServer } from 'node:http';
import { resolve } from 'node:path';

// A server whose first start finds its port taken: it leaves a marker beside itself, logs
// EADDRINUSE as a JSON fatal line and exits with code 1. Its next start serves health.
const marker = resolve(import.meta.dirname, 'started-once');
if (existsSync(marker)) {
  createServer((request, response) => {
    response.setHeader('content-type', 'application/json');
    response.end('{"status":"ok"}');
  }).listen(Number(process.env.PORT));
} else {
  writeFileSync(marker, '');
  process.stdout.write(
    `${JSON.stringify({ level: 'fatal', message: 'listen EADDRINUSE: address already in use' })}\n`,
  );
  process.exitCode = 1;
}
