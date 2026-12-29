# Mail

The server sends two mails and no others. See [ARCHITECTURE.md](../ARCHITECTURE.md), rule 8.

| Mail                | Triggered by                              | What the link does                                                                                                                                        |
| ------------------- | ----------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Signup confirmation | `POST /frontend/signup` (portal)          | no mail is sent (portal-mail-signup-confirmation); `GET /frontend/login/{token}` answers 401 for every token (portal-route-api-clients-loginByToken-item) |
| Password reminder   | `POST /frontend/remind/password` (portal) | no mail is sent (portal-mail-password-reminder); the token the reminder stores answers 401 at the link (portal-reminder-stored-token-leads-to-login)      |

- portal triggers both mails; src/shared/mail is the only place that sends them, with the old texts.
- There are no console commands of their own, no scheduled jobs and no queue.
