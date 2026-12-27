# Database

PostgreSQL through TypeORM. See [ARCHITECTURE.md](../ARCHITECTURE.md), rule 12.

- `synchronize` is off everywhere.
- Schema changes only through migrations, kept in src/shared/database. A migration never edits an older one.
- The new API runs on the old database as it is.
- The first migration creates the old schema on an empty database and leaves existing data untouched.
- The refusal to delete a record that still has related items is one check in src/shared/database; it reads the schema relations (see [requests](requests.md)).

## Tables and their owners

| Table          | Owner (Part 2)                          |
| -------------- | --------------------------------------- |
| country        | dictionaries                            |
| label          | dictionaries                            |
| contact_type   | dictionaries                            |
| project_type   | dictionaries                            |
| project_status | dictionaries                            |
| task_status    | dictionaries                            |
| language       | dictionaries                            |
| user           | accounts                                |
| group          | accounts                                |
| role           | accounts                                |
| module         | accounts                                |
| client         | clients                                 |
| contact        | clients                                 |
| address        | clients                                 |
| document       | documents                               |
| file           | documents                               |
| project        | work                                    |
| task           | work                                    |
| history        | activity (entity in src/shared/history) |
| refresh_tokens | portal                                  |

Join tables:

| Join table       | Owner (Part 2) |
| ---------------- | -------------- |
| client-label     | clients        |
| group-role       | accounts       |
| user-group       | accounts       |
| document-file    | documents      |
| project-document | work           |
