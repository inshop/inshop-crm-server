# Parity coverage list

The coverage list of the old API (inshop-crm-api): one row per behavior, built from the old system's own listings. It is an index: each area has its own file under [docs/parity/](parity/).

- [dictionaries](parity/dictionaries.md): the lists that other records point to (countries, labels, contact types, project and task statuses and types, languages).
- [accounts](parity/accounts.md): admin users, groups, roles and modules, and the admin sign-in.
- [clients](parity/clients.md): clients with their contacts and addresses.
- [portal](parity/portal.md): the client routes under `/frontend`: sign-up, sign-in, the confirmation link, the password reminder, the profile and token renewal.
- [work](parity/work.md): projects and tasks, with their deadlines.
- [documents](parity/documents.md): documents and their files.
- [activity](parity/activity.md): the history rows and the dashboard.
- [platform](parity/platform.md): API docs, CORS and security headers, settings, every command of the command list, migrated data, and every route and table that no other area took.

## Rows

Each area file holds a rows table `| id | group | entry | behavior | owner | status | reason |` and a breaks table `| kind | break | noticed by | reason |`. The breaks table is empty until the recording.

- `id` is `<area>-<slug>`, unique, for example `accounts-login-password`.
- `group` is one of api, pages, access, commands, background, data, files, outbound, scenarios, settings, speed.
- `entry` names what the row covers: a route name (for example `api_countries_get_collection`), a command name (`cache:clear`), a table name (`client`) or a listener, comma-separated and each optionally in backticks. Names match whole, never as part of a longer name. The coverage spec of the platform area requires every route, command and table of the old API to be named by some row's `entry`.
- `owner` is one module or shared place of Part 2 of [ARCHITECTURE.md](../ARCHITECTURE.md).
- `status` starts as `pending` for every row. A recording task changes it to one of holds, differs, named difference, unsteady, absent or not provable, and a named difference, an absent row and a not provable row give their reason.

The file format and its parser are in [test/parity/harness/coverage.mjs](../test/parity/harness/coverage.mjs).
