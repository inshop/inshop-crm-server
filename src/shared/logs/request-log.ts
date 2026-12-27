import type { INestApplication } from '@nestjs/common';
import { JsonLogger } from './logger.js';
import { newRequestId, runWithRequestId } from './request-id.js';

const REQUEST_ID_HEADER = 'x-request-id';

// The parts of an Express request and response that this log uses.
interface LoggedRequest {
  method: string;
  route?: { path?: unknown };
}

interface TrackedResponse {
  statusCode: number;
  setHeader(name: string, value: string): void;
  on(event: 'finish', listener: () => void): void;
}

// Gives each request a new id, sends it in a header and logs one line when the request
// has finished, with the matched route pattern and never the raw URL. It is registered
// before the body parser, which Nest adds on init, so a refused body has its id too.
export function useRequestLog(app: INestApplication): void {
  const logger = app.get(JsonLogger);
  app.use((request: LoggedRequest, response: TrackedResponse, next: () => void) => {
    const id = newRequestId();
    response.setHeader(REQUEST_ID_HEADER, id);
    response.on('finish', () => {
      const pattern = request.route?.path;
      const route = typeof pattern === 'string' ? pattern : 'unmatched';
      runWithRequestId(id, () => {
        logger.log({ method: request.method, route, status: response.statusCode }, 'Request');
      });
    });
    runWithRequestId(id, () => {
      next();
    });
  });
}
