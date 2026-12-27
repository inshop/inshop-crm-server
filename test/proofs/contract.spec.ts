import { readFileSync } from 'node:fs';
import { mkdir, mkdtemp, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import {
  compareWithCommitted,
  missingRepeats,
  readTests,
  refuseSchemas,
} from '../../scripts/checks/contract.mjs';

// The compare and refuse functions take a document, so no built app is needed.
const ROOT = resolve(import.meta.dirname, '../..');
const committed = readFileSync(resolve(ROOT, 'openapi.json'), 'utf8');

function documentWith(operations: Record<string, unknown>): Record<string, unknown> {
  return { openapi: '3.0.0', info: {}, paths: operations, components: { schemas: {} } };
}

const healthy = {
  '/health': {
    get: {
      responses: {
        200: {
          content: {
            'application/json': {
              schema: { type: 'object', properties: { status: { type: 'string' } } },
            },
          },
        },
      },
    },
  },
};

describe('the contract compare', () => {
  it('passes the committed document', () => {
    expect(compareWithCommitted(JSON.parse(committed), committed)).toStrictEqual([]);
  });

  it('refuses a changed description', () => {
    const changed = committed.replace(/"description": "[^"]*"/, '"description": "changed"');
    const problems = compareWithCommitted(JSON.parse(changed), committed);
    expect(problems).toHaveLength(1);
  });
});

describe('the contract refuses an empty or unknown schema', () => {
  it('refuses an empty response schema', () => {
    const empty = documentWith({
      '/health': {
        get: { responses: { 200: { content: { 'application/json': { schema: {} } } } } },
      },
    });
    expect(refuseSchemas(empty).join('\n')).toContain('GET /health');
  });

  it('refuses a schema that names no type', () => {
    const unnamed = documentWith({
      '/health': {
        get: {
          responses: {
            200: { content: { 'application/json': { schema: { properties: { x: {} } } } } },
          },
        },
      },
    });
    expect(refuseSchemas(unnamed).length).toBeGreaterThan(0);
  });

  it('refuses an array whose items have an empty schema', () => {
    const arrays = documentWith({
      '/health': {
        get: {
          responses: {
            200: { content: { 'application/json': { schema: { type: 'array', items: {} } } } },
          },
        },
      },
    });
    expect(refuseSchemas(arrays).join('\n')).toContain('GET /health.items');
  });

  it('refuses a parameter with no schema', () => {
    const query = documentWith({
      '/health': { get: { parameters: [{ name: 'q', in: 'query' }], responses: {} } },
    });
    expect(refuseSchemas(query).join('\n')).toContain('GET /health parameter q');
  });

  it('passes a typed schema', () => {
    expect(refuseSchemas(documentWith(healthy))).toStrictEqual([]);
  });
});

describe('the contract needs a repeat test for each non-GET operation', () => {
  const posted = documentWith({
    '/things': {
      post: {
        responses: { 201: { content: { 'application/json': { schema: { type: 'object' } } } } },
      },
    },
  });

  it('refuses a POST that has no repeat test', () => {
    expect(missingRepeats(posted, 'it("creates a thing", () => {});')).toStrictEqual([
      'POST /things has no repeat test',
    ]);
  });

  it('passes a POST that has a named repeat test', () => {
    const source = 'it("repeat POST /things creates the same thing", () => {});';
    expect(missingRepeats(posted, source)).toStrictEqual([]);
  });

  it('needs no repeat test for a GET', () => {
    expect(missingRepeats(documentWith(healthy), '')).toStrictEqual([]);
  });

  it('does not count a repeat name that only a proof quotes', async () => {
    const root = await mkdtemp(join(tmpdir(), 'contract-'));
    await mkdir(join(root, 'proofs'), { recursive: true });
    await writeFile(
      join(root, 'proofs', 'quoted.spec.ts'),
      'it("repeat POST /things", () => {});\n',
    );
    await writeFile(join(root, 'product.spec.ts'), 'it("creates a thing", () => {});\n');
    const problems = missingRepeats(posted, readTests(root).join('\n'));
    await rm(root, { recursive: true, force: true });
    expect(problems).toStrictEqual(['POST /things has no repeat test']);
  });
});
