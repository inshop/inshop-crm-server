import { write } from '../harness/database.mjs';

// The data the snapshot lacks, inserted by psql at fixed times, so a nested time of it is the same
// on every run. Each function returns the IRIs of what it made, in the order given.
const LABEL = /^[A-Za-z][A-Za-z ]{0,30}$/;

/**
 * Inserts labels and returns their IRIs.
 * @param {string[]} names labels' names, letters and spaces only
 * @returns {Promise<string[]>}
 */
export async function seedLabels(names) {
  for (const name of names) {
    if (!LABEL.test(name)) {
      throw new Error(`the label name ${name} is not letters and spaces`);
    }
  }
  const values = names
    .map(
      (name) =>
        `(nextval('label_id_seq'), '${name}', '2026-01-15 12:00:00', '2026-01-15 12:00:00', true)`,
    )
    .join(', ');
  const ids = await write(
    `insert into label (id, name, created_at, updated_at, is_active) values ${values} returning id`,
  );
  return ids.split('\n').map((id) => `/labels/${id}`);
}

/**
 * Links clients to labels, by their ids.
 * @param {[number, number][]} pairs a client id and a label id for each link
 */
export async function linkLabels(pairs) {
  for (const [client, label] of pairs) {
    if (!Number.isInteger(client) || !Number.isInteger(label)) {
      throw new Error(`the link ${client}-${label} is not two integer ids`);
    }
  }
  const values = pairs.map(([client, label]) => `(${client}, ${label})`).join(', ');
  await write(`insert into client_label (client_id, label_id) values ${values}`);
}
