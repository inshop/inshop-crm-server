# inshop-crm-server

This repository is the server of the inshop CRM. It holds no product code yet.
This page says what the environment provides and how the pipeline builds it.

## Environment

The image `.swarmloop/Dockerfile` supplies the Node.js LTS toolchain (Node.js 26, with npm and git) and the PostgreSQL 19 server and client that the tests need. It starts no service and creates no database cluster. Its build fails unless Node.js is an LTS release and PostgreSQL is a final release.

`.swarmloop.json` builds that image through `dockerfile` and declares the setup and the cache. Setup runs `npm ci` when `package-lock.json` exists, `npm install` when only `package.json` exists, and nothing when neither exists. The npm cache is kept at `/home/sandbox/.cache/npm`. The file declares no checks yet.
