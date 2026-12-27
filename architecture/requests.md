# Requests: the path of an admin request

The path of one admin request, from the old path to the answer. Each step names its one place, as the rules of [ARCHITECTURE.md](../ARCHITECTURE.md) do. Paths are the old API's; the public address serves them under `/api`, and the server keeps the old paths.

## Steps

1. **Route.** The module's entry takes the old path. Fixed routes are matched before `/{id}`: `/users/dashboard` (activity) and `/tasks/deadline` (work) are never taken for `/users/{id}` or `/tasks/{id}`.
2. **Auth and rights.** src/shared/access checks the sign-in and the `ROLE_<RESOURCE>_<ACTION>` right before anything else runs. See [access](access.md).
3. **Input.** src/shared/input makes a class of every body, query and route parameter with class-transformer, then checks it with class-validator. Unknown fields and unknown filters are ignored without an error: the old admin sends the whole record back on save.
4. **Module.** The entry hands over to the service, which makes every decision. Storage runs the queries and decides nothing.
5. **Lists.** A list route gets its paging, filters and order from src/shared/lists, with the old page sizes.
6. **Write.** A create, change or delete writes a history row through src/shared/history. See [history](history.md).
7. **Answer.** src/shared/responses turns the result into a response class with `@Expose` and the old groups. A raw entity is never sent.
8. **Refusal.** A wrong request at any step ends in src/shared/errors: the old status, texts and violations. Never the NestJS default, a stack or a query.
9. **Delete with related items.** A delete of a record that still has related items in a collection is refused by one check in src/shared/database. The check reads the schema relations, so no module imports another for it. The refusal goes through errors.

## Documentation

src/shared/docs serves `/docs`. @nestjs/swagger describes every request and every answer, with no `any`, unknown or empty type. `/docs` is generated from that description, lists the same endpoints and asks for HTTP basic sign-in with an admin user; that sign-in is checked by src/shared/access, the one sign-in place (rule 2), and not by a second path. The dashboard, inshop-crm-dashboard, generates its types and RTK Query hooks from the same description. `/docs` is not compared with the old one.
