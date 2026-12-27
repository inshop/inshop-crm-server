import { createServer } from 'node:http';

// A server that answers its health path and ignores SIGTERM, so it has to be killed.
process.on('SIGTERM', () => {});
createServer((request, response) => {
  response.setHeader('content-type', 'application/json');
  response.end('{"status":"ok"}');
}).listen(Number(process.env.PORT));
