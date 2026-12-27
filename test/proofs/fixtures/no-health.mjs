import { createServer } from 'node:http';

// A server that listens but has no health answer: every path is a 404.
createServer((request, response) => {
  response.statusCode = 404;
  response.end('Not Found');
}).listen(Number(process.env.PORT));
