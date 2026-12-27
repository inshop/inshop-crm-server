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
- `legacy-pins.json`: the address and the pinned commit of each legacy repository, the old API (`inshop-crm-api`) first; checked by `test/legacy-pins.spec.ts`.
- `README.md`: exists; its first line says it was rewritten from the old one by swarmloop (https://github.com/swarmloop/swarmloop), with every change in the pull requests. It links inshop-crm-dashboard, and it links the parity report once the report exists.
- `LICENSE`: MIT, Copyright (c) 2019 Inshop Group.
