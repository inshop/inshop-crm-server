import { createServer } from 'node:http';

// A healthy server whose failed start writes one JSON line that carries a stack.
const port = process.env.PORT ?? '';
if (!/^\d+$/.test(port)) {
  const line = {
    level: 'fatal',
    message: 'Invalid setting: PORT',
    stack: 'Error: Invalid setting',
  };
  process.stdout.write(`${JSON.stringify(line)}\n`);
  process.exit(1);
}
createServer((request, response) => {
  response.setHeader('content-type', 'application/json');
  response.end('{"status":"ok"}');
}).listen(Number(port));
