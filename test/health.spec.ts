import type { INestApplication } from '@nestjs/common';
import request from 'supertest';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { createTestApp, httpServerOf } from './support/app.js';
import { type Cluster, startPostgres } from './support/postgres.js';

// Each test starts its own cluster, since tests run in random order.
describe('GET /health', () => {
  let cluster: Cluster | undefined;
  let app: INestApplication | undefined;

  beforeEach(async () => {
    cluster = await startPostgres();
    app = await createTestApp(cluster);
  });

  afterEach(async () => {
    await app?.close();
    await cluster?.stop().catch(() => undefined);
    cluster = undefined;
    app = undefined;
  });

  it('answers 200 with exactly {"status":"ok"} while the database runs', async () => {
    const response = await request(httpServerOf(requireApp(app))).get('/health');

    expect(response.status).toBe(200);
    expect(response.body).toStrictEqual({ status: 'ok' });
  });

  it('answers 503 once the database has stopped', async () => {
    await requireCluster(cluster).stop();
    cluster = undefined;

    const response = await request(httpServerOf(requireApp(app))).get('/health');

    expect(response.status).toBe(503);
  });
});

function requireApp(app: INestApplication | undefined): INestApplication {
  if (app === undefined) {
    throw new Error('The test app did not start');
  }
  return app;
}

function requireCluster(cluster: Cluster | undefined): Cluster {
  if (cluster === undefined) {
    throw new Error('The test cluster did not start');
  }
  return cluster;
}
