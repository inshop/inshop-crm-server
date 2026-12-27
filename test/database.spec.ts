import type { INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { DataSource } from 'typeorm';
import { DatabaseModule, DatabaseReachable } from '../src/shared/database/index.js';
import { Environment, readSettings, SettingsModule } from '../src/shared/settings/index.js';
import { type Cluster, startPostgres } from './support/postgres.js';

describe('database', () => {
  let cluster: Cluster;
  let stopped = false;
  let app: INestApplication | undefined;
  let dataSource: DataSource;
  let reachable: DatabaseReachable;

  beforeAll(async () => {
    cluster = await startPostgres();
    const moduleRef = await Test.createTestingModule({ imports: [SettingsModule, DatabaseModule] })
      .overrideProvider(Environment)
      .useValue(
        readSettings({
          DATABASE_HOST: cluster.host,
          DATABASE_PORT: String(cluster.port),
          DATABASE_USER: cluster.user,
          DATABASE_NAME: cluster.database,
        }),
      )
      .compile();
    app = moduleRef.createNestApplication();
    await app.init();
    dataSource = moduleRef.get(DataSource);
    reachable = moduleRef.get(DatabaseReachable);
  });

  afterAll(async () => {
    await app?.close();
    if (!stopped) {
      await cluster.stop();
    }
  });

  it('answers reachable while the cluster runs and unreachable after it stops', async () => {
    expect(await reachable.reachable()).toBe(true);

    await cluster.stop();
    stopped = true;

    expect(await reachable.reachable()).toBe(false);
  });

  it('keeps synchronize off', () => {
    expect(dataSource.options.synchronize).toBe(false);
  });
});
