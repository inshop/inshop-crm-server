Rewritten from inshop-crm-api by swarmloop (https://github.com/swarmloop/swarmloop); every change is in the pull requests.

# inshop-crm-server

The server of the inshop CRM API, written with NestJS 12 and TypeScript on PostgreSQL 19. It answers the paths of the old API, and the admin dashboard, [inshop-crm-dashboard](https://github.com/inshopgroup/inshop-crm-dashboard), calls it.

So far the server answers its health only. The business areas are built one at a time, as [ARCHITECTURE.md](ARCHITECTURE.md) describes.

## Run it

With Docker, which is the first way to run it:

```sh
docker compose up --wait
curl http://localhost:3000/health
```

The app is published on `APP_PORT` (3000 by default). Its health answer is `{"status":"ok"}`, or 503 when the database cannot be reached.

To serve the API over HTTPS under a domain, set `DOMAIN` and start the domain profile:

```sh
DOMAIN=example.com docker compose --profile domain up --wait
```

Without Docker, install the packages with `npm ci`, build with `npm run build`, and start with `npm start` against a PostgreSQL database. The settings are listed in [.env.example](.env.example).

## Checks

```sh
npm run format      # Prettier, in check mode
npm run lint        # ESLint with typescript-eslint, strict and type-checked
npm run typecheck   # TypeScript 7 type check
npm test            # Vitest, in random order
npm run build       # TypeScript 7 build into dist/
npm run boundaries  # import rules of the architecture map
npm run modules     # folder and module shape
npm run unused      # unused files and exports
npm run secrets     # secretlint, and the lockfile
npm run audit       # high and critical holes that have a fix; CI only
npm run contract    # the OpenAPI document against openapi.json
npm run smoke       # the built app started as a user starts it
npm run errors      # refusals carry no stack, query or password
```

`node scripts/checks/all.mjs` runs every check listed in `.swarmloop.json` whose entry says `"services": []`, as CI does.
The other checks need the old API's services up: `legacy-smoke`, which has no `services` key and so counts as needing them, and the `parity-<area>` checks, whose `services` name the services they use.

```sh
docker compose --profile legacy up --wait
npm run legacy-smoke                        # the old API's sign-in, a list, a command's mail and Mailpit
npm run parity -- --dir test/parity/accounts   # one parity area; the areas are in test/parity/<area>/
```

The parity harness is in `test/parity/`. `PARITY_TARGET` picks the target (`legacy`, the default, or `new`) and `PARITY_URL` overrides its address. `send` reaches the HTTP address of the target, `runIn` runs a command in a legacy service through the services call, or `docker compose exec` in CI, `restoreSnapshot` loads `test/parity/snapshot.sql` before each parity test file, `clockNow` reads the fixed time in `test/parity/legacy/clock/now`, and `areas.json` lists the seven modules.
