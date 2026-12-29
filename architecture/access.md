# Access: sign-in and rights

One place signs in and checks rights: src/shared/access. See [ARCHITECTURE.md](../ARCHITECTURE.md), rule 2.

## Sign-in

- **Admin**: `POST /login`. The lookup of the admin user is provided by accounts.
- **Client**: `POST /frontend/login`. `GET /frontend/login/{token}` answers 401 for every token, so the link of the signup mail does not sign a client in (portal-route-api-clients-loginByToken-item). The lookup of the client is provided by portal.
- **Docs**: the HTTP basic sign-in of `/docs` is checked here with an admin user; src/shared/docs calls this place for it.
- src/shared/access declares the lookup of who signs in. Accounts and portal provide it, so access imports no module.
- Old password hashes keep working. A hash is rehashed at the next sign-in, as the rewrite method requires.
- The demo data keeps the demo/demo login (decision 5); src/shared/database seeds it.

## Tokens

- RS256 JWTs that live 8 hours, then expire.
- The keys come from settings; the time comes from src/shared/clock.
- `/frontend/token/refresh` renews a client's token through the `refresh_tokens` table, which portal owns.
- `/api/token/refresh` answers 404: no route is registered at that path (portal-route-api-token-refresh).

## Rights

- Each admin operation needs `ROLE_<RESOURCE>_<ACTION>`, where the action is one of LIST, CREATE, SHOW, UPDATE or DELETE.
- Users get rights through groups: user-group joins users to groups, group-role joins groups to roles.
- A client has only `ROLE_CLIENT`.

## Open routes

- `POST /login` is open: it is the sign-in that issues the token, so it cannot need one.
- `/frontend` is open to everyone except `/frontend/profile`, which needs a client sign-in.
- `/docs` is not open: its basic sign-in with an admin user is checked here.
