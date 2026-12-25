# Object Storage Setup (Backblaze B2)

LearnHub stores uploaded files in a private S3-compatible bucket so they survive
container restarts and deploys. When the bucket is not configured the app falls
back to the local `server/uploads/` directory, which is only meant for local
development and tests.

## How files flow (do not change this)

- Object keys are random UUIDs plus the original extension (for example
  `448d151d-....docx`). The original filename is stored only in the database
  (`materials.original_filename`).
- The API never returns a public or pre-signed URL. Downloads and inline views
  are streamed through the server only after the permission check
  (`canAccessNonApproved`), so the bucket stays private at all times.
- In production the bucket is mandatory. If it is missing or a bucket call
  fails, an upload returns `503 STORAGE_UNAVAILABLE` and no file is written to
  the container's local disk. Local disk is used only when
  `NODE_ENV=development` or `NODE_ENV=test`.
- If the database insert fails after a file has already reached the bucket, the
  object is deleted so no orphan is left behind.

## Settings to verify manually in the Backblaze console

Verify each item below by hand in the Backblaze web console. These cannot be
checked from the code.

1. Bucket type must be **Private** (not Public). Under
   *Buckets > <your bucket> > Bucket Settings*, confirm the bucket is private
   and that no "Public" URL is enabled.
2. The application key must be limited to **this one bucket only**. Under
   *Account > Application Keys*, create/edit a key and confirm:
   - It is an **Application Key**, not the Master Application Key.
   - "Allow access to Bucket(s)" lists only the LearnHub files bucket.
   - "Type of Access" is **Read and Write** (needed for upload/download/delete).
   - No other buckets are selected.
3. The key values live **only** in the host's environment variables. The
   following must be set as secret runtime environment variables on the host and
   must never be committed to the repository or written into any file:
   - `S3_ENDPOINT`
   - `S3_REGION`
   - `S3_BUCKET`
   - `S3_ACCESS_KEY_ID`
   - `S3_SECRET_ACCESS_KEY`
   - `S3_FORCE_PATH_STYLE` (optional; leave unset for Backblaze)

   For Backblaze the endpoint looks like
   `https://s3.<region>.backblazeb2.com` and the region is the short region code
   (for example `us-east-005`). Refer to these values by variable name only;
   never paste the key material into tickets, chat, logs or the repository.

## Bucket backup

Bucket contents are **not** covered by the database backup. Back up the bucket
separately and verify these Backblaze options by hand:

- **Bucket versioning**: keep it enabled so overwritten/deleted objects can be
  recovered.
- **Object Lock / retention**: consider enabling it if accidental deletion must
  be prevented.
- **Lifecycle rules**: review them so objects are not silently deleted.
- **Replication / snapshot**: review any configured replication target and
  confirm it stays current.
- Periodically export or sync the bucket to a second location (for example
  `rclone sync` to another provider) and test a restore.
