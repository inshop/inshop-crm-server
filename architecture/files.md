# Files

Uploads and downloads of files. See [ARCHITECTURE.md](../ARCHITECTURE.md), rule 9.

- **Upload**: `POST /files` is a multipart upload with the field `file`.
- **Bytes**: src/shared/uploads stores the bytes on local disk, at a place set in settings.
- **Rows**: the documents module owns the file and document rows (`file`, `document`, `document-file`) and the routes `/documents` and `/files`. The rows never hold the bytes, and the bytes are never kept outside the disk place.
- **Security**: the security rules apply to uploads. The content is checked on the server, and the path stays inside its root. Any difference they force is of kind `security`, named in the parity report.
- **Download**: `GET /files/download/{id}` is unconfirmed. It is written in the old code and seems not routed; the recording settles it.
