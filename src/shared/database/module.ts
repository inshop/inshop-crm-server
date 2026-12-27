import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Environment } from '../settings/index.js';
import { DatabaseReachable } from './reachable.js';

const CONNECT_TIMEOUT_MS = 5000;
const QUERY_TIMEOUT_MS = 5000;

@Module({
  imports: [
    TypeOrmModule.forRootAsync({
      inject: [Environment],
      useFactory: (settings: Environment) => ({
        type: 'postgres',
        host: settings.DATABASE_HOST,
        port: settings.DATABASE_PORT,
        database: settings.DATABASE_NAME,
        username: settings.DATABASE_USER,
        password: settings.DATABASE_PASSWORD,
        synchronize: false,
        entities: [],
        migrations: [],
        connectTimeoutMS: CONNECT_TIMEOUT_MS,
        extra: { statement_timeout: QUERY_TIMEOUT_MS },
      }),
    }),
  ],
  providers: [DatabaseReachable],
  exports: [DatabaseReachable],
})
export class DatabaseModule {}
