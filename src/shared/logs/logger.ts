import { Injectable, type LogLevel, type LoggerService } from '@nestjs/common';
import { Environment } from '../settings/index.js';
import { currentRequestId } from './request-id.js';

const SERVER_LEVELS: LogLevel[] = ['fatal', 'error', 'warn', 'log'];
const DEVELOPMENT_LEVELS: LogLevel[] = [...SERVER_LEVELS, 'debug', 'verbose'];

// Writes one JSON object per line, with the request id when a request is served.
// Debug and verbose lines are written only when NODE_ENV is development.
@Injectable()
export class JsonLogger implements LoggerService {
  private readonly levels: LogLevel[];

  constructor(settings: Environment) {
    this.levels = settings.NODE_ENV === 'development' ? DEVELOPMENT_LEVELS : SERVER_LEVELS;
  }

  fatal(message: unknown, ...optionalParams: unknown[]): void {
    this.write('fatal', message, optionalParams);
  }

  error(message: unknown, ...optionalParams: unknown[]): void {
    this.write('error', message, optionalParams);
  }

  warn(message: unknown, ...optionalParams: unknown[]): void {
    this.write('warn', message, optionalParams);
  }

  log(message: unknown, ...optionalParams: unknown[]): void {
    this.write('log', message, optionalParams);
  }

  debug(message: unknown, ...optionalParams: unknown[]): void {
    this.write('debug', message, optionalParams);
  }

  verbose(message: unknown, ...optionalParams: unknown[]): void {
    this.write('verbose', message, optionalParams);
  }

  // The context is the last text given. A stack is never written.
  private write(level: LogLevel, message: unknown, optionalParams: unknown[]): void {
    if (!this.levels.includes(level)) {
      return;
    }
    const context = optionalParams.at(-1);
    const id = currentRequestId();
    const line = {
      level,
      ...(typeof context === 'string' ? { context } : {}),
      ...(id === undefined ? {} : { id }),
      message,
    };
    writeJsonLine(line);
  }
}

// Writes one JSON object per line. The logger and the report of a failed start share it.
function writeJsonLine(line: object): void {
  process.stdout.write(`${JSON.stringify(line)}\n`);
}

// Reports a failed start as one JSON line with the message only, and never a stack. No
// logger exists when the app could not be created, so the report is written here.
export function reportStartFailure(error: unknown): void {
  writeJsonLine({
    level: 'fatal',
    message: error instanceof Error ? error.message : 'The server did not start',
  });
}
