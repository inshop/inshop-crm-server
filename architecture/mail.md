# Mail

The server sends two mails and no others. See [ARCHITECTURE.md](../ARCHITECTURE.md), rule 8.

| Mail                | Triggered by                              | What the link does                                                                                   |
| ------------------- | ----------------------------------------- | ---------------------------------------------------------------------------------------------------- |
| Signup confirmation | `POST /frontend/signup` (portal)          | `GET /frontend/login/{token}` confirms the client and signs it in (assumed; the recording proves it) |
| Password reminder   | `POST /frontend/remind/password` (portal) | not known yet; the recording settles what the mail's content and link do                             |

- portal triggers both mails; src/shared/mail is the only place that sends them, with the old texts.
- There are no console commands of their own, no scheduled jobs and no queue.
