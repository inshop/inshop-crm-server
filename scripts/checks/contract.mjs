import { readdirSync, readFileSync, statSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { isDeepStrictEqual } from 'node:util';
import { startPostgres } from '../../test/support/postgres.ts';
import { finish, runIfMain } from './cli.mjs';
import { databaseEnv } from './server.mjs';

const ROOT = resolve(import.meta.dirname, '../..');
const METHODS = ['get', 'put', 'post', 'delete', 'patch'];

// Builds the OpenAPI document of the built app against a throwaway cluster. The app
// is not listened on, and nothing is served at /docs.
export async function buildDocument(root = ROOT) {
  const cluster = await startPostgres();
  Object.assign(process.env, databaseEnv(cluster));
  try {
    const { NestFactory } = await import('@nestjs/core');
    const { DocumentBuilder, SwaggerModule } = await import('@nestjs/swagger');
    const { AppModule } = await import(pathToFileURL(join(root, 'dist/app.module.js')).href);
    const app = await NestFactory.create(AppModule, { logger: false });
    const document = SwaggerModule.createDocument(
      app,
      new DocumentBuilder().setTitle('inshop-crm-server').setVersion('0.1.0').build(),
    );
    await app.close();
    return document;
  } finally {
    await cluster.stop();
  }
}

// The problems of a document that differs from the committed openapi.json.
export function compareWithCommitted(document, committedText) {
  return isDeepStrictEqual(document, JSON.parse(committedText))
    ? []
    : ['openapi.json differs from the app; run the contract check with --write and commit it'];
}

// Every schema of the document must name a type or a reference: an empty or
// unknown schema is refused.
export function refuseSchemas(document) {
  return schemasOf(document).flatMap(({ where, schema }) => schemaProblems(where, schema));
}

// Every operation that is not a GET needs a test named for it, so the repeat of a
// request is proven. A test is named "repeat <METHOD> <path>".
export function missingRepeats(document, testSource) {
  return operationsOf(document)
    .filter(({ method }) => method !== 'get')
    .filter(({ method, path }) => !testSource.includes(`repeat ${method.toUpperCase()} ${path}`))
    .map(({ method, path }) => `${method.toUpperCase()} ${path} has no repeat test`);
}

function schemaProblems(where, schema) {
  if (!isRecord(schema) || Object.keys(schema).length === 0) {
    return [`${where} has an empty or unknown schema`];
  }
  const named =
    'type' in schema ||
    '$ref' in schema ||
    ['allOf', 'oneOf', 'anyOf'].some((key) => key in schema);
  const nested = nestedSchemas(where, schema).flatMap((inner) =>
    schemaProblems(inner.where, inner.schema),
  );
  return named ? nested : [`${where} names no type`, ...nested];
}

// The schemas inside a schema: its properties, its items and its combined parts.
function nestedSchemas(where, schema) {
  const properties = Object.entries(isRecord(schema.properties) ? schema.properties : {}).map(
    ([name, property]) => ({ where: `${where}.${name}`, schema: property }),
  );
  const items = isRecord(schema.items) ? [{ where: `${where}.items`, schema: schema.items }] : [];
  const combined = ['allOf', 'oneOf', 'anyOf'].flatMap((key) =>
    Array.isArray(schema[key]) ? schema[key].map((part) => ({ where, schema: part })) : [],
  );
  return [...properties, ...items, ...combined];
}

function schemasOf(document) {
  const operations = operationsOf(document);
  const fromOperations = operations.flatMap(({ method, path, operation }) => {
    const where = `${method.toUpperCase()} ${path}`;
    const bodies = [
      ...Object.values(operation.requestBody?.content ?? {}),
      ...Object.values(operation.responses ?? {}).flatMap((response) =>
        Object.values(response.content ?? {}),
      ),
    ];
    const parameters = (operation.parameters ?? []).map((parameter) => ({
      where: `${where} parameter ${parameter.name}`,
      schema: parameter.schema,
    }));
    return [...bodies.map((media) => ({ where, schema: media.schema })), ...parameters];
  });
  const components = Object.entries(document.components?.schemas ?? {}).map(([name, schema]) => ({
    where: `components.${name}`,
    schema,
  }));
  return [...fromOperations, ...components];
}

function operationsOf(document) {
  return Object.entries(document.paths ?? {}).flatMap(([path, item]) =>
    METHODS.filter((method) => method in item).map((method) => ({
      method,
      path,
      operation: item[method],
    })),
  );
}

function isRecord(value) {
  return typeof value === 'object' && value !== null;
}

// The text of the test files under dir, except the proofs: a proof quotes the names it
// checks, so its quotes never count as a repeat test.
/** @returns {string[]} */
export function readTests(dir) {
  return readdirSync(dir).flatMap((name) => {
    const path = join(dir, name);
    if (statSync(path).isDirectory()) {
      return name === 'proofs' ? [] : readTests(path);
    }
    return name.endsWith('.spec.ts') ? [readFileSync(path, 'utf8')] : [];
  });
}

runIfMain(import.meta.url, async () => {
  const document = await buildDocument(ROOT);
  if (process.argv.includes('--write')) {
    writeFileSync(join(ROOT, 'openapi.json'), `${JSON.stringify(document, null, 2)}\n`);
    return;
  }
  const committed = readFileSync(join(ROOT, 'openapi.json'), 'utf8');
  const problems = [
    ...compareWithCommitted(document, committed),
    ...refuseSchemas(document),
    ...missingRepeats(document, readTests(join(ROOT, 'test')).join('\n')),
  ];
  finish('contract', problems);
});
