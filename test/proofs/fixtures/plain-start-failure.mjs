import { createServer } from 'node:http';

// A healthy server whose failed start writes a plain stack, as an unhandled Node error does.
const port = process.env.PORT ?? '';
if (!/^\d+$/.test(port)) {
  process.stderr.write(
    'Error: Invalid setting: PORT\n    at start (plain-start-failure.mjs:1:1)\n',
  );
  process.exit(1);
}
createServer((request, response) => {
  response.setHeader('content-type', 'application/json');
  response.end('{"status":"ok"}');
}).listen(Number(port));
