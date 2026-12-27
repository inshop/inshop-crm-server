import type { INestApplication } from '@nestjs/common';
import type { Server } from 'node:http';
import { Test } from '@nestjs/testing';
import { AppModule } from '../../src/app.module.js';
import { useRequestLog } from '../../src/shared/logs/index.js';
import { Environment, readSettings } from '../../src/shared/settings/index.js';
import type { Cluster } from './postgres.js';

// The whole server, as main.ts builds it, with the database settings of a cluster.
export async function createTestApp(
  cluster: Cluster,
  password?: string,
): Promise<INestApplication> {
  const moduleRef = await Test.createTestingModule({ imports: [AppModule] })
    .overrideProvider(Environment)
    .useValue(
      readSettings({
        DATABASE_HOST: cluster.host,
        DATABASE_PORT: String(cluster.port),
        DATABASE_USER: cluster.user,
        DATABASE_NAME: cluster.database,
        DATABASE_PASSWORD: password,
      }),
    )
    .compile();
  const app = moduleRef.createNestApplication();
  useRequestLog(app);
  await app.init();
  return app;
}

// The HTTP server of a test app, as supertest takes it.
export function httpServerOf(app: INestApplication): Server {
  return app.getHttpServer() as Server;
}
