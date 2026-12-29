// The rules of capture.mjs for an answer that nests captures: an object of steps (one level down)
// or a list of answers (two levels down, with the index). Each rule matching a field of the given
// kind is repeated at both depths. The rules of capture.mjs itself stay as they are.
/**
 * @param {import('../harness/normalise.mjs').Rule[]} base
 * @param {(field: string) => boolean} [isWanted]
 */
function nested(base, isWanted) {
  return base
    .filter((rule) => isWanted(rule.field))
    .flatMap((rule) => [
      { ...rule, field: `*.${rule.field}` },
      { ...rule, field: `*.*.${rule.field}` },
    ]);
}

/** The Link and Location headers of a nested answer never hold the address of the old API. */
export function nestedRules(base) {
  return nested(base, (field) => field.startsWith('headers.'));
}

/** The time stamps of a nested answer (the read-only row) are normalised like a single answer's. */
export function nestedStampRules(base) {
  return nested(base, (field) => !field.startsWith('headers.'));
}
