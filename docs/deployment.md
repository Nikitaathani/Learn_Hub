# Deployment

LearnHub deploys as a single Node process that serves both the built React
client and the JSON API. MySQL 8 holds all relational data and an S3-compatible
private bucket holds uploaded files. This document describes the architecture,
the environment variables, the storage requirements, the startup checks and how
to back up and restore.

## Deployment architecture

```mermaid
flowchart TD
    B["Browser<br/>React SPA"]
    P["Reverse proxy / platform<br/>HTTPS + static client/dist"]
    N["Node container<br/>Express API + built client"]
    DB[("MySQL 8<br/>managed or container")]
    S3["Private S3-compatible bucket<br/>uploaded files"]

    B -->|HTTPS| P
    P -->|/api| N
    N -->|mysql2 pool, TLS optional| DB
    N -->|SDK upload / stream download| S3
    N -->|serves client/dist| P
```

- One deployable: `server/src/app.js` serves `client/dist` and falls back to
  `index.html` for non-API routes when `NODE_ENV=production`.
- The client is built ahead of time (`npm run build`) into `client/dist` and
  shipped inside the image (see `Dockerfile`).
- MySQL and the bucket are external services; the app container is stateless
  apart from the local `server/uploads/` folder, which is only used in
  development.
- The repository ships a `docker-compose.yml` (MySQL + app + Caddy for
  automatic HTTPS) for a self-hosted domain, and a `Dockerfile` that can also
  be deployed to a PaaS (Render, Railway, Fly) which provides HTTPS on a
  platform subdomain.

## Required environment variables (names only)

Values are never committed; set them as secret runtime environment variables on
the host.

| Variable | Required | Notes |
| --- | --- | --- |
| `NODE_ENV` | Yes (production) | Must be `production` to serve the built client and enforce the startup guard. |
| `PORT` | Yes | The API listen port (default `3000`). |
| `HOST` | No | Bind address; defaults to `0.0.0.0` so the platform proxy can reach the app. |
| `SITE_URL` | Yes | Public https URL of the site. |
| `SESSION_SECRET` | Yes | Signs the session cookie; >= 12 characters and not a placeholder in production. |
| `ADMIN_EMAIL` | Yes | Email of the seeded administrator. |
| `ADMIN_PASSWORD` | Yes | Seeded administrator password; >= 12 characters and not a placeholder in production. |
| `MAX_FILE_SIZE_MB` | No | Upload size limit in MB (default `50`). |
| `DB_HOST` / `DB_PORT` / `DB_USER` / `DB_PASSWORD` / `DB_NAME` | Yes* | MySQL connection. |
| `DATABASE_URL` | No | Single MySQL connection string; overrides the `DB_*` variables when set. |
| `DB_SSL` | No | Set `true` for a TLS database connection (managed MySQL). |
| `S3_ENDPOINT` / `S3_REGION` / `S3_BUCKET` / `S3_ACCESS_KEY_ID` / `S3_SECRET_ACCESS_KEY` | Yes (production) | Enables the private object storage. Production refuses local disk. |
| `S3_FORCE_PATH_STYLE` | No | Path-style addressing for some providers (leave unset for Backblaze). |
| `ALLOWED_EMAIL_DOMAIN` | No | Registration / login email domain (default `kletech.ac.in`). |
| `ADMIN_REGISTRATION_CODE` | No | Access code required to self-register as admin (empty disables it). |
| `INSTITUTION_NAME`, `DEPARTMENT_NAME`, `DEPARTMENT_SHORT`, `INSTITUTION_CITY`, `CONTACT_EMAIL` | No | Institution context shown in the UI. |
| `RUN_IMPORT` | No | Set `1` for one run to seed and bulk-import the bundled content; idempotent. |

\* `DATABASE_URL` may be used instead of the `DB_*` block.

The canonical list, with placeholder values, is in `.env.example`. The
`docker-compose.yml` reads these from a `.env.production` file.

## Storage bucket requirements

Production requires an S3-compatible private bucket. Full setup steps and the
manual console checks are in [storage-setup.md](storage-setup.md). Summary:

- The bucket must be **private**; the API never returns a public or pre-signed
  URL.
- The application key must be limited to **this one bucket** (an Application
  Key, not the Master Key) with read and write access.
- Object keys are random UUIDs plus the original extension; the original
  filename is stored only in the database.
- The bucket is enabled only when `S3_ENDPOINT`, `S3_BUCKET`,
  `S3_ACCESS_KEY_ID` and `S3_SECRET_ACCESS_KEY` are all set. Without them the
  app uses the local `server/uploads/` directory, which is allowed only in
  `development` / `test`; production refuses it with `503 STORAGE_UNAVAILABLE`.
- If the database insert fails after a file reaches the bucket, the object is
  deleted so no orphan is left behind.

## Upload size limit

The maximum upload size is `MAX_FILE_SIZE_MB` (default `50` MB), enforced by
`multer` per request. The Node HTTP server also allows long-lived uploads
(`server.requestTimeout` is 30 minutes) so a large file on a slow link is not
cut off. Allowed file types are an extension + MIME allow-list verified against
the file's binary signature (pdf, doc, docx, ppt, pptx, jpg, jpeg, png, mp4).

## Startup checks

On every boot `server/src/server.js`:

1. Runs `assertSecureProductionConfig()`. In production it refuses to start if
   `SESSION_SECRET` or `ADMIN_PASSWORD` is missing, shorter than 12 characters
   or a known placeholder. Only the variable name is reported; the value is
   never logged.
2. Runs `runMigrations()`, applying `server/src/db/schema.sql`. The schema only
   uses `CREATE TABLE IF NOT EXISTS`, so it never drops or overwrites existing
   rows and is safe on every restart.
3. Binds to `HOST` (default `0.0.0.0`) on `PORT` and logs whether object
   storage is enabled.
4. Optionally, when `RUN_IMPORT=1`, seeds subjects/admin and imports bundled
   notes and quizzes. This runs after the server is listening and is idempotent.

## Backup and restore

### Database

The repository includes a backup script:

```bash
npm run backup:db
```

It writes `backups/learnhub-<date>.sql`. It uses the `mysqldump` client when
available (passing the password through `MYSQL_PWD`, never on the command line)
and otherwise falls back to a dependency-free Node dumper that reconstructs the
schema and rows from the live connection. The `backups/` directory is
git-ignored because a dump contains user rows and password hashes.

To restore into a fresh database, apply the dump with the MySQL client:

```bash
mysql -h <host> -u <user> -p <database> < backups/learnhub-<date>.sql
```

Review managed-host snapshots in addition to this script; the script is a
portable fallback, not a replacement for the provider's automated backups.

### Bucket

Bucket contents are **not** covered by the database backup. Back up the bucket
separately and verify its versioning / lifecycle / replication settings by hand
(see [storage-setup.md](storage-setup.md)). Periodically export or sync the
bucket to a second location and test a restore.

### Restore checklist

1. Restore the database from the chosen dump or snapshot.
2. Restore the bucket (or confirm it is intact).
3. Confirm the environment variables (`SESSION_SECRET`, `ADMIN_*`, `DB_*` /
   `DATABASE_URL`, `S3_*`) are set on the host.
4. Start the app; it re-runs the idempotent migration.
5. Log in as an administrator and spot-check a material download.

## Related documents

- [storage-setup.md](storage-setup.md) - private bucket setup and manual checks.
- [system-design.md](system-design.md) - architecture and storage design.
- [testing.md](testing.md) - how to verify a deployment with the test suites.
