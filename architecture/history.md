# History

Every create, change and delete writes a history row, and so does an admin sign-in. See [ARCHITECTURE.md](../ARCHITECTURE.md), rule 7.

- **Writer**: src/shared/history holds the history entity and is the only writer. The modules call it for each create, change and delete. src/shared/access calls it for each admin sign-in.
- **Data format**: the data column stays a PHP-serialized array (assumed), so old and new rows read alike.
- **Dates**: record dates come from src/shared/clock.
- **Reader**: the activity module reads the rows through the public read of src/shared/history. It serves `GET /histories`, `GET /histories/{id}`, `GET /histories/{entity}/{entityId}` and `GET /users/dashboard`.
- **Table**: `history`, owned by activity (see [database](database.md)).
