import { ArgumentsHost, Catch, ExceptionFilter, HttpException, HttpStatus } from '@nestjs/common';
import { STATUS_CODES } from 'node:http';
import { currentRequestId, JsonLogger } from '../logs/index.js';
import { ErrorResponse } from './response.js';

// Statuses from this one up are server failures, which are logged.
const SERVER_ERROR_FROM = 500;

// The part of an Express response that this filter uses.
interface RefusingResponse {
  status(code: number): RefusingResponse;
  json(body: unknown): void;
}

// Answers every refusal with its request id and a fixed text per status. A
// stack, a query and a path are never sent; a failure is logged under the id.
@Catch()
export class ErrorFilter implements ExceptionFilter {
  constructor(private readonly logger: JsonLogger) {}

  catch(exception: unknown, host: ArgumentsHost): void {
    const response = host.switchToHttp().getResponse<RefusingResponse>();
    const statusCode = statusOf(exception);
    if (statusCode >= SERVER_ERROR_FROM) {
      const reason = exception instanceof Error ? exception.name : 'unknown';
      this.logger.error({ statusCode, reason }, 'Failure');
    }
    response
      .status(statusCode)
      .json(
        new ErrorResponse(
          currentRequestId() ?? '',
          statusCode,
          STATUS_CODES[statusCode] ?? 'Error',
        ),
      );
  }
}

// A Nest exception gives its own status. A body the parser refuses (bad JSON, too large)
// carries its client status. Anything else is a failure.
function statusOf(exception: unknown): number {
  if (exception instanceof HttpException) {
    return exception.getStatus();
  }
  if (
    exception instanceof Error &&
    'status' in exception &&
    typeof exception.status === 'number' &&
    exception.status >= 400 &&
    exception.status < 500
  ) {
    return exception.status;
  }
  return HttpStatus.INTERNAL_SERVER_ERROR;
}
