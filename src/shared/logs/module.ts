import { Module } from '@nestjs/common';
import { JsonLogger } from './logger.js';

@Module({
  providers: [JsonLogger],
  exports: [JsonLogger],
})
export class LogsModule {}
