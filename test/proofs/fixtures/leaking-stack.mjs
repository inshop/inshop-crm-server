import { createServer } from 'node:http';

// A server that answers every refusal with a stack and no request id, and whose
// health answers 200 even when a check stops its database.
createServer((request, response) => {
  const isHealth = request.url === '/health';
  response.statusCode = isHealth ? 200 : 500;
  response.setHeader('content-type', 'application/json');
  response.end(
    JSON.stringify({
      statusCode: response.statusCode,
      message: 'Error: boom\n    at handler (/app/server.js:12:5)',
    }),
  );
}).listen(Number(process.env.PORT));
