import { beforeAll, beforeEach, describe, it } from 'vitest';
import { execute, rows } from '../harness/database.mjs';
import { timeRules } from '../harness/normalise.mjs';
import { row } from '../harness/row.mjs';
import { signIn } from '../harness/sign-in.mjs';
import { restoreSnapshot } from '../snapshot.mjs';
import {
  actingTokenOf,
  answerOf,
  insertRecord,
  RESOURCES,
  type Resource,
  stateOf,
} from './scenario.js';

// A delete removes one record. A record that a row of another table references is refused by the
// database, which keeps the reference, except a label: its client links go with it, since the link
// table cascades on delete. Each delete records its answer, the table's rows after it, the history
// rows it wrote and the rows that hold the references.
const REFERENCES: Record<string, { find: string; holds: string }> = {
  'contact-types': {
    find: 'select contact_type_id as id from contact order by id limit 1',
    holds: 'select * from contact order by id',
  },
  countries: {
    find: 'select country_id as id from address order by id limit 1',
    holds: 'select * from address order by id',
  },
  languages: {
    find: `select language_id as id from "user" where username = 'demo'`,
    holds: 'select id, language_id, username from "user" order by id',
  },
  'project-statuses': {
    find: 'select status_id as id from project order by id limit 1',
    holds: 'select * from project order by id',
  },
  'project-types': {
    find: 'select type_id as id from project order by id limit 1',
    holds: 'select * from project order by id',
  },
  'task-statuses': {
    find: 'select status_id as id from task order by id limit 1',
    holds: 'select * from task order by id',
  },
  labels: {
    find: '',
    holds: 'select * from client_label order by client_id, label_id',
  },
};

let demo = '';
beforeAll(async () => {
  demo = await signIn();
});

// A record that another row references, with the history mark that is read after its last insert.
// A label is inserted and linked to the first client; the other dictionaries use a seeded reference.
async function referencedRecord(
  resource: Resource,
  mark: number,
): Promise<{ id: number; mark: number }> {
  if (resource.slug === 'labels') {
    const label = await insertRecord(resource);
    await execute(
      `insert into client_label (client_id, label_id) values ((select min(id) from client), ${String(label.id)})`,
    );
    return label;
  }
  const found = await rows(REFERENCES[resource.slug].find);
  const id = found.length > 0 ? Number(found[0].id) : Number.NaN;
  if (!Number.isInteger(id)) {
    throw new Error(`no record of ${resource.table} is referenced`);
  }
  return { id, mark };
}

// One delete and what it left. The history rows are taken since the mark before it, not by the
// record's id: the old code writes the remove row with no object id, so a read by id would miss it.
// The mark of the next delete is the one this step's read returns.
async function deleteStep(resource: Resource, token: string, id: number, mark: number) {
  const answer = await answerOf(`${resource.path}/${String(id)}`, { method: 'DELETE', token });
  const state = await stateOf(resource.table, mark);
  const holds = await rows(REFERENCES[resource.slug].holds);
  return {
    step: { answer, table: state.table, history: state.history, holds },
    mark: state.mark,
  };
}

// One row per dictionary: an unused record and a referenced one, each deleted in turn. Both records
// are set up after the restore, and the mark is read after them, outside the test's time.
describe.each(RESOURCES)('$slug', (resource) => {
  const id = `dictionaries-deletes-${resource.slug}`;
  let token = '';
  let unused = 0;
  let used = 0;
  let mark = 0;
  beforeEach(async () => {
    await restoreSnapshot();
    token = await actingTokenOf(resource, demo);
    const inserted = await insertRecord(resource);
    unused = inserted.id;
    const referenced = await referencedRecord(resource, inserted.mark);
    used = referenced.id;
    mark = referenced.mark;
  });
  it(id, () =>
    row(
      id,
      async () => {
        const first = await deleteStep(resource, token, unused, mark);
        const second = await deleteStep(resource, token, used, first.mark);
        return { unused: first.step, used: second.step };
      },
      { rules: timeRules() },
    ),
  );
});
