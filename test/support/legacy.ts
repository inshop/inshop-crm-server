import {
  createServer,
  type IncomingHttpHeaders,
  type IncomingMessage,
  type Server,
  type ServerResponse,
} from 'node:http';
import type { AddressInfo } from 'node:net';

// A fake of an outside address for the proofs: a local HTTP server that answers each request
// through a handler and keeps what each request asked. A proof starts one as the services call
// and one as legacy-web, and makes any one of them absent by answering an error or closing it.
export interface Exchange {
  method: string;
  path: string;
  headers: IncomingHttpHeaders;
  body: unknown;
}

export interface Answer {
  status?: number;
  body?: unknown;
  headers?: Record<string, string>;
}

export interface Fake {
  url: string;
  exchanges: Exchange[];
  close: () => Promise<void>;
}

export async function startFake(handler: (exchange: Exchange) => Answer): Promise<Fake> {
  const exchanges: Exchange[] = [];
  async function answer(request: IncomingMessage, response: ServerResponse): Promise<void> {
    const exchange = {
      method: request.method ?? '',
      path: request.url ?? '',
      headers: request.headers,
      body: parseBody(await readText(request)),
    };
    exchanges.push(exchange);
    const { status = 200, body = null, headers = {} } = handler(exchange);
    response.writeHead(status, { 'content-type': 'application/json', ...headers });
    response.end(JSON.stringify(body));
  }
  const server = createServer((request, response) => {
    void answer(request, response);
  });
  await new Promise<void>((listening) => {
    server.listen(0, '127.0.0.1', listening);
  });
  const { port } = server.address() as AddressInfo;
  return {
    url: `http://127.0.0.1:${String(port)}`,
    exchanges,
    close: () => closeServer(server),
  };
}

async function readText(request: IncomingMessage): Promise<string> {
  const chunks: Buffer[] = [];
  for await (const chunk of request) {
    chunks.push(chunk as Buffer);
  }
  return Buffer.concat(chunks).toString('utf8');
}

function parseBody(text: string): unknown {
  if (text === '') {
    return undefined;
  }
  try {
    return JSON.parse(text) as unknown;
  } catch {
    return text;
  }
}

function closeServer(server: Server): Promise<void> {
  return new Promise((closed, fail) => {
    server.close((error) => {
      if (error === undefined) {
        closed();
      } else {
        fail(error);
      }
    });
  });
}
