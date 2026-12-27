import type { INestApplication } from '@nestjs/common';
import request from 'supertest';
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest';
import { createTestApp, httpServerOf } from './support/app.js';
import { type Cluster, startPostgres } from './support/postgres.js';

const PASSWORD = 'scenario-password-7f3a';

// The fields of a JSON log line that this flow reads.
interface LogLine {
  id?: string;
  level: string;
  message?: { status?: number };
}

// One flow through the server: a request, a refusal, a refused body and a stopped database.
describe('server scenario', () => {
  let cluster: Cluster | undefined;
  let app: INestApplication | undefined;

  beforeAll(async () => {
    cluster = await startPostgres();
    app = await createTestApp(cluster, PASSWORD);
  });

  afterAll(async () => {
    await app?.close();
    await cluster?.stop().catch(() => undefined);
  });

  it('answers each request with its own id and logs JSON lines with that id and no password', async () => {
    if (app === undefined || cluster === undefined) {
      throw new Error('The test app did not start');
    }
    const server = httpServerOf(app);
    const writes: string[] = [];
    const spy = vi
      .spyOn(process.stdout, 'write')
      .mockImplementation((chunk: string | Uint8Array): boolean => {
        writes.push(chunk.toString());
        return true;
      });
    try {
      const healthy = await request(server).get('/health');
      expect(healthy.status).toBe(200);
      expect(healthy.body).toStrictEqual({ status: 'ok' });

      const unknown = await request(server).get('/no-such-path');
      expect(unknown.status).toBe(404);
      expect(unknown.body).toStrictEqual({
        id: unknown.headers['x-request-id'],
        statusCode: 404,
        message: 'Not Found',
      });

      const refused = await request(server)
        .post('/health')
        .set('content-type', 'application/json')
        .send('{"bad');
      expect(refused.status).toBe(400);
      expect(refused.body).toStrictEqual({
        id: refused.headers['x-request-id'],
        statusCode: 400,
        message: 'Bad Request',
      });

      await cluster.stop();
      cluster = undefined;

      const down = await request(server).get('/health');
      expect(down.status).toBe(503);
      expect(down.body).toStrictEqual({
        id: down.headers['x-request-id'],
        statusCode: 503,
        message: 'Service Unavailable',
      });

      const lines = writes
        .join('')
        .split('\n')
        .filter((line) => line.length > 0)
        .map((line) => JSON.parse(line) as LogLine);
      expect(lines.some((line) => line.id === down.headers['x-request-id'])).toBe(true);
      expect(
        lines.some(
          (line) => line.id === refused.headers['x-request-id'] && line.message?.status === 400,
        ),
      ).toBe(true);
      expect(writes.join('')).not.toContain(PASSWORD);
    } finally {
      spy.mockRestore();
    }
  });
});
