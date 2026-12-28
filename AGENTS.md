# Rules for changes to inshop-crm-server

These rules hold for every change. A check or a reviewer reads each one. The numbers
are the ones of the lint config (`eslint.config.mjs`) and the structure check
(`scripts/checks/structure.mjs`); change them in both places or not at all.

## Size and shape

- A product file has at most 400 counted lines; blank and comment lines do not count.
  Split a file before it passes about 340 lines, by responsibility, in a move-only change.
  Never squeeze code under a limit.
- A function has complexity 20 at most.
- A folder holds at most 12 product files. A subfolder holds at least 3. The map's
  folders, `src/modules/<area>/` and `src/shared/<job>/`, are exempt from that minimum.
- A file name does not repeat its folder. No folder is named `utils`, `helpers`,
  `misc` or `common`.
- A new responsibility goes in its own file, named for it, in the folder of that
  responsibility. Search the tree for a helper before writing one. Remove what a
  change leaves unused, in the same change.

## Tests

- A test fails when the change is reverted. It checks behavior through the public
  interface, with no private calls, no mock call counts, no large snapshots, and fake
  time instead of sleeping. Product code never imports a test library.
- Tests run in random order, so no test depends on another. Each starts the state it needs.
- Never loosen, skip or delete a test, and never raise a timeout or a retry count, to make a check pass.
- Every check and every rule has a proof under `test/proofs/`, which gives it a bad
  input and passes only when the check refuses it.

## Changes

- Make the smallest change that does the task. Fix the cause, not the symptom.
- One general rule, with no special case for one input or one name.
- A capability goes away only when the task says so.
- No new dependency unless the task needs it. Change a dependency through npm, never by editing the lockfile.
- A change to a mechanism's rule or design updates its architecture file in the same change.

## Architecture

- Every mechanism has one path. A second way to do a job the map does once, a second
  copy of shared state, or a second read of data the flow already holds is refused.
- Settings are read only in `src/shared/settings`. Logs are written only in `src/shared/logs`.
  Time is read only through the clock place, which is not built yet.
- Database changes are migrations. A migration never edits an older one, and `synchronize` stays off.
- An external service sits behind an interface of its kind.
- A secret is never logged, put in a URL or sent to a client.
- Code, comments and commit messages are in English.

## Input

- Unknown request fields and filters are ignored without an error. The old admin sends
  the whole record back on save, so a refusal would break saving.
- Every outside value (a body, a query, a route parameter, an upload) is checked by a
  class with class-validator, and its size is limited by a rule of that class. A value
  that fails the check is refused with the error answer.
- Lists keep the old page sizes. A change of a page size is a visible difference, so it
  needs a requirement behind it.

## Examples

No module exists yet. The first module built is named here as the example of a
module's shape: its `index.ts`, `entry.ts`, `service.ts` and `storage.ts`.

## Checks to run before a change is handed over

The commands are in `package.json` and listed in `.swarmloop.json`. `node scripts/checks/all.mjs`
runs the checks whose entry says `"services": []`, as CI does: those reach no old system. The other
checks need the old API's services up (`docker compose --profile legacy up --wait`): `legacy-smoke`,
which has no `services` key and so counts as needing them, and the `parity-<area>` checks, whose
`services` name the four services they use. Run them with
`npm run legacy-smoke` and `npm run parity -- --dir test/parity/<area>`, as the CI `legacy` and
`parity` jobs do. The dependency audit
(`npm run audit`) runs in CI only, as a blocking step of the `checks` job, since the checks step
of a run has no network.

The parity harness is in `test/parity/`. `PARITY_TARGET` picks the target (`legacy`, the default,
or `new`) and `PARITY_URL` overrides its address. `send` reaches the HTTP address of the target,
`runIn` runs a command in a legacy service through the services call, or `docker compose exec` in CI,
`restoreSnapshot` loads `test/parity/snapshot.sql` before each parity test file, `clockNow` reads the
fixed time in `test/parity/legacy/clock/now`, and `areas.json` lists the seven modules.
