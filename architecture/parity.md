# Parity

How sameness with the old API is kept and proven. The old API is inshop-crm-api; the admin dashboard is inshop-crm-dashboard. See [ARCHITECTURE.md](../ARCHITECTURE.md).

- The records of the old API (its routes, commands, data and mails) live in this repository, in `test/parity/` (planned).
- The old system is never changed.
- `docs/PARITY.md` (planned, not created by this change) is the coverage list: one row per behavior. Every table, route, command, job and mail has one owner, a module or a shared place of Part 2.
- Recorded tests pass unchanged on the new code. A difference is a bug, or a difference the owner's request or the security rules name.
- The parity suite in `test/parity/` writes the report, with the old and the new side by side, as a static `index.html` in its check artifacts.
- Done means every row holds, or is a named difference.
- The recording milestone proves exact answers. This map proves owners only.

## Places

- `test/parity/`: the recorded records of the old API and the parity suite that writes the report (planned, not created by this change). The report is written to the check's artifacts as `index.html`, not kept as a file of the repository.
- `docs/PARITY.md`: the coverage list (planned, not created by this change).
- `legacy-pins.json`: the address and the pinned commit of each legacy repository, the old API (`inshop-crm-api`) first; checked against the compose default, the CI `legacy` checkout and the fetch in `Dockerfile.php-fpm` by `test/proofs/legacy-pin.spec.ts`; `test/legacy-pins.spec.ts` checks the file itself.
- `test/parity/legacy/`: the old API as four compose services under the profile `legacy` (`legacy-db` PostgreSQL 13, `legacy-php` PHP 8.1 FPM, `legacy-web` stock nginx, `legacy-mail` Mailpit). `Dockerfile.php-fpm`'s `legacy` stage fetches the pinned commit with git, and `legacy-php` is built from it. Compose and CI replace that stage with their `legacy` build context (the pinned commit by default, or the CI checkout through `LEGACY_SOURCE`). The run's own docker build passes no context and uses the stage: its legacy builder read `COPY --from=legacy` as an image name and failed with `invalid from flag value legacy`. `start.sh` makes the JWT keys and settings at each start and installs the bundle assets into the public files. `legacy-php` shares those files with `legacy-web` through the volume `legacy-public`. `clock/now` holds the fixed time `@2026-01-15 12:00:00`, which `legacy-php` reads through libfaketime at `/swarmloop/clock/now`. Their health checks pass on an empty database. `services` in `.swarmloop.json` names `compose.yaml` and the four `legacy-*` services, with `legacy-php` seeing its copy of the code at `/var/www`. `legacy-php` takes no `clock`, for three reasons: compose already mounts `./test/parity/legacy/clock` at `/swarmloop/clock`, and docker refuses a second mount there; without that mount the server's preloaded libfaketime needs glibc 2.34, and the bullseye image has 2.31, so PHP would not start; and the image's own libfaketime reads `clock/now`, fixed at `@2026-01-15 12:00:00`, in the run as in CI. The harness takes its time from that file, not from `SWARMLOOP_NOW`. The CI `legacy` job runs `check.sh` after each clean start: the fixed clock in the PHP CLI and in one FastCGI request to the FPM pool (`clock-probe.php`, outside the app and not routed by nginx), and a bundle asset. The image takes its Debian packages from a dated bullseye snapshot. The recorded records and the parity suite stay planned.
- `README.md`: exists; its first line says it was rewritten from the old one by swarmloop (https://github.com/swarmloop/swarmloop), with every change in the pull requests. It links inshop-crm-dashboard, and it links the parity report once the report exists.
- `LICENSE`: MIT, Copyright (c) 2019 Inshop Group.
