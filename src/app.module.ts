import { ClassSerializerInterceptor, Module } from '@nestjs/common';
import { APP_FILTER, APP_INTERCEPTOR } from '@nestjs/core';
import { DatabaseModule } from './shared/database/index.js';
import { ErrorFilter } from './shared/errors/index.js';
import { HealthModule } from './shared/health/index.js';
import { LogsModule } from './shared/logs/index.js';
import { SettingsModule } from './shared/settings/index.js';

@Module({
  imports: [SettingsModule, LogsModule, DatabaseModule, HealthModule],
  providers: [
    { provide: APP_FILTER, useClass: ErrorFilter },
    { provide: APP_INTERCEPTOR, useClass: ClassSerializerInterceptor },
  ],
})
export class AppModule {}
