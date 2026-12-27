# inshop-crm-server

This repository is the server of the inshop CRM. It holds no product code yet.

inshop-crm-server is the new API of Inshop CRM, written in NestJS and TypeScript on PostgreSQL, each on the current stable major. It is rewritten from inshop-crm-api (PHP 8.1, Symfony 6.2, API Platform), which is only read. The new API answers as the old one does, with no new features. This map states the mechanisms and their owners, not every answer; the recording milestone proves exact behaviour.

The page has four parts. Part 1 is the core: the concepts, the states, the request flow and one rule per mechanism. Part 2 maps the code by folder and module. Part 3 links one process file per process under `architecture/`. Part 4 records the decisions with their dates and reasons. The Environment section describes the build. The places named here are planned until code exists; a folder or file marked planned is not in the tree yet.

## Environment

The image `.swarmloop/Dockerfile` supplies the Node.js LTS toolchain (Node.js 26, with npm and git) and the PostgreSQL 19 server and client that the tests need. It starts no service and creates no database cluster. Its build fails unless Node.js is an LTS release and PostgreSQL is a final release.

`.swarmloop.json` builds that image through `dockerfile` and declares the setup and the cache. Setup runs `npm ci` when `package-lock.json` exists, `npm install` when only `package.json` exists, and nothing when neither exists. The npm cache is kept at `/home/sandbox/.cache/npm`. The file declares no checks yet.

## Part 1 - Core

### Concepts

| Concept | Meaning | Owning module |
|---|---|---|
| Admin user | a person who signs in to the admin with a login and password | accounts |
| Group | a set of roles that admin users get together | accounts |
| Role | a named set of rights | accounts |
| Module | a record of accounts for one admin area; not a code module | accounts |
| Right | one permission `ROLE_<RESOURCE>_<ACTION>`, given through groups and checked by src/shared/access | accounts |
| Client | a customer who signs up in the portal | clients |
| Contact | a person linked to a client | clients |
| Address | a postal address of a client | clients |
| Dictionaries | the lists that other records point to: countries, labels, contact types, project types, project and task statuses, languages | dictionaries |
| Language | one row of the dictionaries | dictionaries |
| Project | a unit of client work, with a status | work |
| Task | an item of a project, with a status and a deadline | work |
| Document | a record that holds files and can be linked to projects | documents |
| File | the stored content of an upload, kept on local disk, with its row | documents |
| History row | the record of one create, change or delete, or of one admin sign-in | activity |
| Token | the access JWT that signs a user or a client in | none: src/shared/access |
| Refresh token | a stored token that renews a client's access token | portal |

### States

- **Token**: valid for 8 hours after it is issued, then expired.
- **Client**: signed up (the confirmation mail is sent), then confirmed through `GET /frontend/login/{token}` (assumed; the recording proves it).
- Project and task statuses are dictionary rows (`project_status`, `task_status`), not states in code.

### Flow

`request at /api/<old path> -> the server gets <old path> -> auth and rights -> input validation -> module entry -> service -> storage -> history on a write -> response class -> answer`

Any refusal on the way goes through errors and violations (rule 4).

### Rules

1. **Build environment.** The image is `.swarmloop/Dockerfile`; `.swarmloop.json` declares the setup and the cache. No checks are declared yet. Place: `.swarmloop/` and `.swarmloop.json`, described in [Environment](#environment).
2. **Auth and rights.** src/shared/access signs admin users and clients in, issues RS256 tokens that live 8 hours, and checks `ROLE_<RESOURCE>_<ACTION>` rights that users get through groups. Old password hashes keep working. Process: [access](architecture/access.md).
3. **Input validation.** Every body, query and route parameter is a class made by class-transformer and checked by class-validator, in src/shared/input. Unknown fields and filters are ignored without an error. Process: [requests](architecture/requests.md).
4. **Errors and violations.** src/shared/errors answers a wrong request with the old status, texts and violations, never the NestJS default, a stack or a query. Process: [requests](architecture/requests.md).
5. **Response serialization.** Every answer goes through a response class with `@Expose` and the old groups, in src/shared/responses, never a raw entity. Process: [requests](architecture/requests.md).
6. **Lists.** src/shared/lists does paging, filtering and ordering, with the old page sizes. Process: [requests](architecture/requests.md).
7. **History.** Every create, change and delete writes a history row, and so does an admin sign-in. src/shared/history is the only writer. Process: [history](architecture/history.md).
8. **Mail.** src/shared/mail is the only sender of the two mails, signup confirmation and password reminder, with the old texts. Process: [mail](architecture/mail.md).
9. **Files.** Uploads arrive as multipart field `file`; src/shared/uploads stores the bytes on local disk. Process: [files](architecture/files.md).
10. **Settings.** src/shared/settings is the one place that reads configuration. One setting changes the public address: admin at `/`, API under `/api`. The server keeps the old paths; only the public address puts `/api` in front of them. Secrets are never in the repository.
11. **Clock.** src/shared/clock is the one place that gives the current time, for token life, record dates and task deadlines.
12. **Database schema and migrations.** src/shared/database changes the database only through TypeORM migrations; synchronize is off everywhere. Process: [database](architecture/database.md).
13. **API documentation.** src/shared/docs serves `/docs`, generated from the @nestjs/swagger description of every request and answer, with no `any`, unknown or empty type. Its HTTP basic sign-in is checked by src/shared/access (rule 2). Process: [requests](architecture/requests.md).

## Part 2 - Code by folder

Paths are the old API's paths. The public address puts `/api` in front of them (rule 10); the server itself keeps the old paths and never adds `/api`. CRUD means GET list, POST, GET one (`/{id}`), PUT one and DELETE one.

### Folders

- `.swarmloop/` and `.swarmloop.json`: the environment (exists).
- `ARCHITECTURE.md`: this map (exists).
- `README.md`: exists; its text is planned (see parity).
- `LICENSE`: planned.
- `src/modules/<area>/`: one folder per business area, the seven modules below (planned).
- `src/shared/<job>/`: one folder per shared job, below (planned).
- `test/`: the tests of the server (planned). `test/parity/` holds the recorded records of the old API and the parity suite that writes the report (planned).
- `docs/`: `docs/PARITY.md`, the coverage list (planned).
- `architecture/`: one process file per process of Part 3 (written with this map).

### Modules

**dictionaries**, `src/modules/dictionaries/` (planned)
- Job: the lists that other records point to.
- Tables: country, label, contact_type, project_type, project_status, task_status, language.
- Operations: CRUD `/countries`, `/labels`, `/contact_types`, `/project_types`, `/project_statuses`, `/task_statuses`, `/languages`.
- Depends on: no module.

**accounts**, `src/modules/accounts/` (planned)
- Job: admin users, groups, roles and modules, and the admin lookup that sign-in uses.
- Tables: user, group, role, module, group-role, user-group.
- Operations: CRUD `/users`, `/groups`, `/roles`, `/modules`; the admin lookup for sign-in (called by access, no path).
- Depends on: no module.

**clients**, `src/modules/clients/` (planned)
- Job: clients with their contacts and addresses; the client read, create and update that portal calls.
- Tables: client, contact, address, client-label.
- Operations: CRUD `/clients`, `/contacts`, `/addresses`.
- Depends on: dictionaries.

**portal**, `src/modules/portal/` (planned)
- Job: the client routes under `/frontend`: sign-up, sign-in, the confirmation link, password reminder, profile and token renewal. It triggers the two mails.
- Tables: refresh_tokens.
- Operations: POST `/frontend/signup`, POST `/frontend/login`, GET `/frontend/login/{token}`, POST `/frontend/remind/password`, GET and PUT `/frontend/profile/me`, `/frontend/token/refresh`; `/api/token/refresh` is unconfirmed (named in the old configuration, no handler); the client lookup for sign-in (called by access, no path).
- Depends on: clients.

**documents**, `src/modules/documents/` (planned)
- Job: documents and their files, and the rows of the files; the bytes go through src/shared/uploads.
- Tables: document, file, document-file.
- Operations: CRUD `/documents`, `/files` (POST is multipart, field `file`); GET `/files/download/{id}` is unconfirmed (written in the old code, seems not routed).
- Depends on: no module.

**work**, `src/modules/work/` (planned)
- Job: projects and tasks, with their statuses and deadlines.
- Tables: project, task, project-document.
- Operations: CRUD `/projects`, `/tasks`; GET `/tasks/deadline`.
- Depends on: dictionaries, accounts, clients, documents (assumed).

**activity**, `src/modules/activity/` (planned)
- Job: reads the history rows for the admin: lists, one row, the rows of one record, and the dashboard.
- Tables: history (its entity and its only writer are in src/shared/history).
- Operations: GET `/histories`, GET `/histories/{id}`, GET `/histories/{entity}/{entityId}`, GET `/users/dashboard`.
- Depends on: accounts, clients, work (assumed).

`/users/dashboard` and `/tasks/deadline` are fixed routes: they are never taken for `/users/{id}` or `/tasks/{id}` (see [requests](architecture/requests.md)).

### Shared places

One place per job, each planned under `src/shared/`.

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
12. **`/files/download/{id}` and `/api/token/refresh` are unconfirmed until the recording.** 2026-12-27. Reason: the old code seems not to route the first, and the second has no handler; only the recording shows what the old API does.
