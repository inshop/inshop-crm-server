# inshop-crm-server

This repository is the server of the inshop CRM. It holds the base now: the settings, the database connection, the health answer, the logs and errors, the checks and their CI. A folder appears with its first file.

inshop-crm-server is the new API of Inshop CRM, written in NestJS and TypeScript on PostgreSQL, each on the current stable major. It is rewritten from inshop-crm-api (PHP 8.1, Symfony 6.2, API Platform), which is only read. The new API answers as the old one does, with no new features. This map states the mechanisms and their owners, not every answer; the recording milestone proves exact behaviour.

The page has four parts. Part 1 is the core: the concepts, the states, the request flow and one rule per mechanism. Part 2 maps the code by folder and module. Part 3 links one process file per process under `architecture/`. Part 4 records the decisions with their dates and reasons. The Environment section describes the build. A place named here with no folder under `src/` is not in the tree yet; a folder appears with its first file.

## Environment

The image `.swarmloop/Dockerfile` supplies the Node.js LTS toolchain (Node.js 26, with npm and git) and the PostgreSQL 19 server and client that the tests need. It starts no service and creates no database cluster. Its build fails unless Node.js is an LTS release and PostgreSQL is a final release.

`.swarmloop.json` builds that image through `dockerfile` and declares the setup and the cache. Setup runs `npm ci` when `package-lock.json` exists, `npm install` when only `package.json` exists, and nothing when neither exists. The npm cache is kept at `/home/sandbox/.cache/npm`. The file also declares the `services` that a run starts, the checks, each with its command, and the `architecture` section that names each rule's check and proof. CI runs the same checks: `.github/workflows/ci.yml` runs `scripts/checks/all.mjs`, which reads that list and leaves out the checks whose entry does not say `"services": []`, because they need the services. CI runs those in the `legacy` job (`legacy-smoke`) and the `parity` job (one `parity-<area>` check per matrix value), which have the services up. The dependency audit, `npm run audit`, runs in CI only, as a blocking step of the `checks` job: the checks step of a run has no network, so `npm audit` cannot answer there.

`compose.yaml` runs the old API, inshop-crm-api, as the `legacy` profile services: `legacy-db`, `legacy-php`, `legacy-web` and `legacy-mail`. `legacy-php` builds from the commit pinned in `legacy-pins.json`: the `legacy` stage of `Dockerfile.php-fpm` fetches it, and compose and CI replace that stage with their `legacy` build context (the same commit by default, or the CI checkout that the `legacy` and `parity` jobs pass as `LEGACY_SOURCE`); `test/proofs/legacy-pin.spec.ts` keeps the pin, the compose default, every CI checkout and the fetch equal. `legacy-web` is stock nginx and serves the public files that `legacy-php` shares through the volume `legacy-public`, bundle assets included. A plain `docker compose up` starts only the product. The CI `legacy` job starts the profile twice from clean, and after each start runs `test/parity/legacy/check.sh`: the fixed clock in the PHP CLI and in one FastCGI request to the FPM pool, and a bundle asset. The CI `compose` job checks that no `legacy-*` service is in the plain config. `services` in `.swarmloop.json` names `compose.yaml` and the four `legacy-*` services. `legacy-php` takes `code: /var/www`, the directory the image copies the old API into: the run fills it from the image, so the project's container reads it at `/swarmloop/services/legacy-php`. `legacy-php` takes no clock (why: see [parity](architecture/parity.md)). The `legacy-smoke` check (`npm run legacy-smoke`) restores the snapshot and checks that each part of the old API answers; CI runs it twice in the `legacy` job, after each clean start.

## Part 1 - Core

### Concepts

| Concept       | Meaning                                                                                                                      | Owning module           |
| ------------- | ---------------------------------------------------------------------------------------------------------------------------- | ----------------------- |
| Admin user    | a person who signs in to the admin with a login and password                                                                 | accounts                |
| Group         | a set of roles that admin users get together                                                                                 | accounts                |
| Role          | a named set of rights                                                                                                        | accounts                |
| Module        | a record of accounts for one admin area; not a code module                                                                   | accounts                |
| Right         | one permission `ROLE_<RESOURCE>_<ACTION>`, given through groups and checked by src/shared/access                             | accounts                |
| Client        | a customer who signs up in the portal                                                                                        | clients                 |
| Contact       | a person linked to a client                                                                                                  | clients                 |
| Address       | a postal address of a client                                                                                                 | clients                 |
| Dictionaries  | the lists that other records point to: countries, labels, contact types, project types, project and task statuses, languages | dictionaries            |
| Language      | one row of the dictionaries                                                                                                  | dictionaries            |
| Project       | a unit of client work, with a status                                                                                         | work                    |
| Task          | an item of a project, with a status and a deadline                                                                           | work                    |
| Document      | a record that holds files and can be linked to projects                                                                      | documents               |
| File          | the stored content of an upload, kept on local disk, with its row                                                            | documents               |
| History row   | the record of one create, change or delete, or of one admin sign-in                                                          | activity                |
| Token         | the access JWT that signs a user or a client in                                                                              | none: src/shared/access |
| Refresh token | a stored token that renews a client's access token                                                                           | portal                  |

### States

- **Token**: valid for 8 hours after it is issued, then expired.
- **Client**: the sign-up answers 500 and stores no client, and no confirmation mail is sent, since the old templates are not found under `templates/` (portal-route-api-clients-signup-collection, portal-mail-signup-confirmation). `GET /frontend/login/{token}` answers 401 for every token, so no client is confirmed through it (portal-route-api-clients-loginByToken-item).
- Project and task statuses are dictionary rows (`project_status`, `task_status`), not states in code.

### Flow

`request at /api/<old path> -> the server gets <old path> -> auth and rights -> input validation -> module entry -> service -> storage -> history on a write -> response class -> answer`

Any refusal on the way goes through errors and violations (rule 4).

### Rules

1. **Build environment.** The image is `.swarmloop/Dockerfile`; `.swarmloop.json` declares the setup, the cache, the services and the checks, and CI runs the same checks (`.github/workflows/ci.yml`). Place: `.swarmloop/`, `.swarmloop.json` and `.github/`, described in [Environment](#environment).
2. **Auth and rights.** src/shared/access signs admin users and clients in, issues RS256 tokens that live 8 hours, and checks `ROLE_<RESOURCE>_<ACTION>` rights that users get through groups. Old password hashes keep working. Process: [access](architecture/access.md).
3. **Input validation.** Every body, query and route parameter is a class made by class-transformer and checked by class-validator, in src/shared/input. Unknown fields and filters are ignored without an error. Process: [requests](architecture/requests.md).
4. **Errors and violations.** src/shared/errors answers a wrong request with the old status, texts and violations, never the NestJS default, a stack, a query or a path. Where no old answer is recorded yet, the base answers `{id, statusCode, message}`: the request id, the status and a fixed text per status. Process: [requests](architecture/requests.md).
5. **Response serialization.** Every answer goes through a response class with `@Expose` and the old groups, in src/shared/responses, never a raw entity. Process: [requests](architecture/requests.md).
6. **Lists.** src/shared/lists does paging, filtering and ordering, with the old page sizes. Process: [requests](architecture/requests.md).
7. **History.** Every create, change and delete writes a history row, and so does an admin sign-in. src/shared/history is the only writer. Process: [history](architecture/history.md).
8. **Mail.** src/shared/mail is the only sender of the two mails, signup confirmation and password reminder, with the old texts. Process: [mail](architecture/mail.md).
9. **Files.** Uploads arrive as multipart field `file`; src/shared/uploads stores the bytes on local disk. Process: [files](architecture/files.md).
10. **Settings.** src/shared/settings is the one place that reads configuration. One setting changes the public address: admin at `/`, API under `/api`. The server keeps the old paths; only the public address puts `/api` in front of them. Secrets are never in the repository.
11. **Clock.** src/shared/clock is the one place that gives the current time, for token life, record dates and task deadlines.
12. **Database schema and migrations.** src/shared/database changes the database only through TypeORM migrations; synchronize is off everywhere. Process: [database](architecture/database.md).
13. **API documentation.** src/shared/docs serves `/docs`, generated from the @nestjs/swagger description of every request and answer, with no `any`, unknown or empty type. Its HTTP basic sign-in is checked by src/shared/access (rule 2). Process: [requests](architecture/requests.md).
14. **Health answer.** GET `/health` (no `/api`, no sign-in) is served by src/shared/health. It asks src/shared/database `reachable` (one `SELECT 1` per request) and answers 200 `{"status":"ok"}`, or 503 when the database is unreachable. The answer is a response class in src/shared/responses, sent through the class serializer.
15. **Logs and request ids.** src/shared/logs writes JSON log lines through the Nest logger. Each request gets a new id, held in AsyncLocalStorage, sent in the `x-request-id` header and written on each of its log lines; the id is set before the body parser, so a refused body has one too. One line is written per finished request with the method, the matched route pattern (never the raw URL), the status and the id. Debug lines are written only when NODE_ENV is development. A failed start is reported as one JSON line with the message only, never a stack; a bad setting names the setting and never its value. A failure is logged under the id.

## Part 2 - Code by folder

Paths are the old API's paths. The public address puts `/api` in front of them (rule 10); the server itself keeps the old paths and never adds `/api`. CRUD means GET list, POST, GET one (`/{id}`), PUT one and DELETE one.

### Folders

- `.swarmloop/` and `.swarmloop.json`: the environment.
- `.github/`: the CI workflow, and the CI-only compose override and test certificate of the domain profile.
- `scripts/checks/`: the check scripts; `all.mjs` runs every check of `.swarmloop.json` whose entry says `"services": []`, and `legacy-smoke.mjs` is the smoke of the legacy services (`npm run legacy-smoke`).
- `Dockerfile`, `compose.yaml`, `.env.example`: the production image, the server with its database and the domain profile, and the settings to copy.
- `traefik/`: the Traefik configuration of the domain profile: the static file and the routes.
- `ARCHITECTURE.md`: this map.
- `README.md`: its first line says it was rewritten from the old API by swarmloop.
- `LICENSE`: MIT, Copyright (c) 2019 Inshop Group.
- `src/main.ts` and `src/app.module.ts`: the entry point and the root module.
- `src/modules/<area>/`: one folder per business area, the seven modules below; it appears with its first file.
- `src/shared/<job>/`: one folder per shared job, below; it appears with its first file.
- `test/`: the tests of the server. `test/proofs/` holds the proofs of the checks, and `test/support/` the throwaway cluster and the app helper. `test/parity/` holds the parity harness: the target setting, the HTTP and services calls, the snapshot and its restore, the clock, and the list of areas, the report (`harness/report/`) and the records (which appear with the recording). Each of the eight suite areas has its folder `test/parity/<area>/` with a `target` marker (`legacy` at first), which its `parity-<area>` check and the CI `parity` job run. `test/parity/legacy/` holds the old API's image (`Dockerfile.php-fpm`), its start script `start.sh`, its web server config `nginx.conf`, its clock file `clock/now`, the probe `clock-probe.php` that the check requests through FPM, and the check script `check.sh` of the CI `legacy` job.
- `docs/`: `docs/PARITY.md`, the coverage list as an index, and `docs/parity/`, one file per suite area with its rows of the old API, all `pending` at first.
- `legacy-pins.json`: the address and the pinned commit of each legacy repository, the old API (`inshop-crm-api`) first; checked against the compose default, every old-API checkout of `ci.yml` (the `legacy` and `parity` jobs) and the fetch in `Dockerfile.php-fpm` by `test/proofs/legacy-pin.spec.ts`, which also checks the `code` path of `legacy-php` (the directory the image copies the old API into) and that it takes no clock; `test/legacy-pins.spec.ts` checks the file itself.
- `architecture/`: one process file per process of Part 3 (written with this map).

### Modules

**dictionaries**, `src/modules/dictionaries/`

- Job: the lists that other records point to.
- Tables: country, label, contact_type, project_type, project_status, task_status, language.
- Operations: CRUD `/countries`, `/labels`, `/contact_types`, `/project_types`, `/project_statuses`, `/task_statuses`, `/languages`.
- Depends on: no module.

**accounts**, `src/modules/accounts/`

- Job: admin users, groups, roles and modules, and the admin lookup that sign-in uses.
- Tables: user, group, role, module, group-role, user-group.
- Operations: CRUD `/users`, `/groups`, `/roles`, `/modules`; the admin lookup for sign-in (called by access, no path).
- Depends on: no module.

**clients**, `src/modules/clients/`

- Job: clients with their contacts and addresses; the client read, create and update that portal calls.
- Tables: client, contact, address, client-label.
- Operations: CRUD `/clients`, `/contacts`, `/addresses`.
- Depends on: dictionaries.

**portal**, `src/modules/portal/`

- Job: the client routes under `/frontend`: sign-up, sign-in, the confirmation link, password reminder, profile and token renewal. It triggers the two mails.
- Tables: refresh_tokens.
- Operations: POST `/frontend/signup`, POST `/frontend/login`, GET `/frontend/login/{token}`, POST `/frontend/remind/password`, GET and PUT `/frontend/profile/me`, `/frontend/token/refresh`; `/api/token/refresh` answers 404, as no route is registered there (portal-route-api-token-refresh); the client lookup for sign-in (called by access, no path).
- Depends on: clients.

**documents**, `src/modules/documents/`

- Job: documents and their files, and the rows of the files; the bytes go through src/shared/uploads.
- Tables: document, file, document-file.
- Operations: CRUD `/documents`, `/files` (POST is multipart, field `file`); GET `/files/download/{id}` is unconfirmed (written in the old code, seems not routed).
- Depends on: no module.

**work**, `src/modules/work/`

- Job: projects and tasks, with their statuses and deadlines.
- Tables: project, task, project-document.
- Operations: CRUD `/projects`, `/tasks`; GET `/tasks/deadline`.
- Depends on: dictionaries, accounts, clients, documents (assumed).

**activity**, `src/modules/activity/`

- Job: reads the history rows for the admin: lists, one row, the rows of one record, and the dashboard.
- Tables: history (its entity and its only writer are in src/shared/history).
- Operations: GET `/histories`, GET `/histories/{id}`, GET `/histories/{entity}/{entityId}`, GET `/users/dashboard`.
- Depends on: accounts, clients, work (assumed).

`/users/dashboard` and `/tasks/deadline` are fixed routes: they are never taken for `/users/{id}` or `/tasks/{id}` (see [requests](architecture/requests.md)).

### Shared places

One place per job, each under `src/shared/`; a place appears with its first file.

- `access`: auth and rights; sign-in for admins (`POST /login`) and for clients; declares the lookup of who signs in, which accounts and portal provide; checks the HTTP basic sign-in of `/docs`.
- `input`: validation of every body, query and route parameter.
- `errors`: the refusal, with the old status, texts and violations.
- `responses`: the response classes with `@Expose` and the old groups.
- `lists`: paging, filtering and ordering, with the old page sizes.
- `history`: the history entity, the only writer of history rows, and its public read.
- `mail`: the one sender of the two mails.
- `uploads`: files on local disk, at the place set in settings.
- `settings`: the one reader of configuration.
- `clock`: the one source of the current time.
- `database`: TypeORM setup, migrations, the refusal to delete a record that still has related items (one check that reads the schema relations), and the demo data seed, kept apart from the migrations so that no migration carries demo records.
- `docs`: the `/docs` page, generated from the Swagger description.
- `health`: the answer that the server is up, GET `/health`, which asks the database place whether it answers.
- `logs`: the JSON log lines, the request id of each request, and the one line written per finished request.

### Module rules

- Each module has an entry (the routes, no business rule), a service (every decision) and storage (the queries, no decision).
- A module is reached only through its one public file.
- The dependencies listed above are the only imports between modules; there are no cycles.
- Each module uses the shared places; shared places import no module.

## Part 3 - Processes

- [requests](architecture/requests.md): the path of an admin request, from the route to the answer.
- [access](architecture/access.md): sign-in for admins and clients, tokens, rights and the open routes.
- [mail](architecture/mail.md): the two mails, their triggers and their one sender.
- [history](architecture/history.md): the history rows, their writer, their data format and their reader.
- [files](architecture/files.md): uploads and downloads, with the bytes on disk apart from the rows.
- [database](architecture/database.md): PostgreSQL through TypeORM, migrations and the owner of each table.
- [parity](architecture/parity.md): how sameness with the old API is kept and proven.

## Part 4 - Decisions

1. **NestJS, TypeScript and PostgreSQL, each on the current stable major.** 2026-12-27. Reason: a rewrite on current stable majors gives supported tools for validation, Swagger and migrations.
2. **The old database as it is; schema changes only through migrations.** 2026-12-27. Reason: the new API runs on the data of the old one, so existing rows and accounts keep working, and migrations keep each change reviewable.
3. **Old paths kept; `/api` is added only by the public address setting.** 2026-12-27. Reason: clients and the dashboard call the old paths, and one setting puts `/api` in front, so the server's routes do not change.
4. **Unknown fields and filters are ignored.** 2026-12-27. Reason: the old admin sends the whole record back on save, so refusing unknown fields would break saves. This overrides the architecture standard's refusal of unknown fields; the rest of its input rule stays.
5. **Demo data keeps the demo/demo login.** 2026-12-27. Reason: the old demo login must keep working for trials. This is an exception to the standard's no-default-password rule for demo data only. The demo data is seeded by src/shared/database.
6. **Old status, texts and violations over NestJS defaults.** 2026-12-27. Reason: clients read the old answers, so a default answer would be a visible difference.
7. **Old page sizes.** 2026-12-27. Reason: clients page through lists with the old sizes; a change would be a visible difference.
8. **The security rules apply, and each change they force is a named difference of kind `security`.** 2026-12-27. Reason: the rewrite closes holes of the old API, and naming each change keeps parity provable.
9. **`/docs` is generated and not compared with the old one.** 2026-12-27. Reason: the new page comes from the Swagger description, so it has no old counterpart to match.
10. **Languages belong to dictionaries.** 2026-12-27. Reason: the language table is a list of the same shape as the other dictionaries, and the old paths list `/languages` there.
11. **History data stays a PHP-serialized array (assumed).** 2026-12-27. Reason: the new API writes into the old history table, and old and new rows must read alike.
12. **`/files/download/{id}` is unconfirmed until the recording; `/api/token/refresh` answers 404.** 2026-12-27. Reason: the old code seems not to route the first, and the recording shows that no route answers the second (portal-route-api-token-refresh).
