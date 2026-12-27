import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module.js';
import { JsonLogger, reportStartFailure, useRequestLog } from './shared/logs/index.js';
import { Environment } from './shared/settings/index.js';

async function bootstrap(): Promise<void> {
  // Nest prints nothing while the app is created, so a failed start is reported only by
  // the catch below. Nest types its options as a class, and its documented call takes a
  // plain object.
  // eslint-disable-next-line @typescript-eslint/no-unsafe-class-instance-assignment
  const app = await NestFactory.create(AppModule, { logger: false, abortOnError: false });
  app.useLogger(app.get(JsonLogger));
  useRequestLog(app);
  app.enableShutdownHooks();
  await app.listen(app.get(Environment).PORT);
}

// A failed start is reported as one JSON line that names a setting and never its value,
// and exits with code 1 instead of a stack.
bootstrap().catch((error: unknown) => {
  reportStartFailure(error);
  process.exitCode = 1;
});
