import { beforeAll, beforeEach, describe, it } from 'vitest';
import { row } from '../harness/row.mjs';
import { signIn } from '../harness/sign-in.mjs';
import { restoreSnapshot } from '../snapshot.mjs';
import { actingTokenOf, answerOf, createRecord, RESOURCES, type Resource } from './scenario.js';

// The constraints the old code holds on the fields of one dictionary, each sent on both sides: a
// name that is blank, one of 255 characters and one of 256 (the column's size, which the database
// refuses), a name that is a number, an isActive that is text, and a field the old code does not
// know, which it ignores. A language also has its code. Each side is sent to the create route and to
// the update route of one record, with the token of actingTokenOf. An outcome is its status and its
// violations.
let demo = '';
beforeAll(async () => {
  demo = await signIn();
});

// The two sides a dictionary's variants are sent to: its create route and its update route.
type Side = 'post' | 'put';
const SIDES: Side[] = ['post', 'put'];

const LONGEST = 'a'.repeat(255);
const TOO_LONG = 'a'.repeat(256);

function variantsOf(resource: Resource): Record<string, unknown> {
  const valid = resource.body;
  const variants: Record<string, unknown> = {
    valid,
    'name blank': { ...valid, name: '' },
    'name spaces': { ...valid, name: '   ' },
    'name 255 characters': { ...valid, name: LONGEST },
    'name 256 characters': { ...valid, name: TOO_LONG },
    'name a number': { ...valid, name: 123 },
    'isActive text': { ...valid, isActive: 'yes' },
    'isActive false': { ...valid, isActive: false },
    'unknown field': { ...valid, unknownField: 'ignored' },
    'empty body': {},
  };
  if ('code' in valid) {
    variants['code blank'] = { ...valid, code: '' };
    variants['code 256 characters'] = { ...valid, code: TOO_LONG };
  }
  return variants;
}

// The status of an answer, and its violations when it refuses a value.
async function outcomeOf(path: string, options: { method: string; body?: unknown; token: string }) {
  const answer = await answerOf(path, options);
  const body = answer.body as { violations?: unknown } | null;
  return { status: answer.status, violations: body?.violations ?? null };
}

async function outcomesOf(
  variants: Record<string, unknown>,
  send: (body: unknown) => Promise<{ status: number; violations: unknown }>,
) {
  const entries = await Promise.all(
    Object.entries(variants).map(async ([name, body]) => [name, await send(body)] as const),
  );
  return Object.fromEntries(entries);
}

// The variants sent to the create route (post) or to the update route (put) of the precondition record.
async function validationOf(resource: Resource, token: string, recordId: number, side: Side) {
  const path = side === 'post' ? resource.path : `${resource.path}/${String(recordId)}`;
  const method = side === 'post' ? 'POST' : 'PUT';
  return outcomesOf(variantsOf(resource), (body) => outcomeOf(path, { method, token, body }));
}

// One row per dictionary and side, so each row's requests fit the harness's test limit. The
// precondition record is inserted after the restore, outside the test.
describe.each(RESOURCES)('$slug', (resource) => {
  let token = '';
  let recordId = 0;
  beforeEach(async () => {
    await restoreSnapshot();
    token = await actingTokenOf(resource, demo);
    recordId = await createRecord(resource);
  });
  for (const side of SIDES) {
    const id = `dictionaries-validation-rules-${resource.slug}-${side}`;
    it(id, () => row(id, () => validationOf(resource, token, recordId, side)));
  }
});
