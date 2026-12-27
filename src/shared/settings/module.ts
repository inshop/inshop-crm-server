import { Global, Module } from '@nestjs/common';
import { Environment, readSettings } from './environment.js';

@Global()
@Module({
  providers: [{ provide: Environment, useFactory: () => readSettings(process.env) }],
  exports: [Environment],
})
export class SettingsModule {}
