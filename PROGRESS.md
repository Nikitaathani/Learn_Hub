# LearnHub Rebuild Progress

## Step 1: Learn the existing project (Done)
- [x] Read package.json, .env, src/server.js, etc.
- [x] Write docs/migration-inventory.md
- [x] Commit to git branch `react-version`

## Step 2: Project structure (Done)
- [x] Root `package.json` scripts
- [x] Create `server/` structure
- [x] Create `client/` (Vite + React)

## Step 3: Database: MySQL (Done)
- [x] Define the MySQL schema (`server/src/db/schema.sql`)
- [x] Write seed runner (`npm run seed`)
- [x] Write a one-time data-restore script for the legacy data (later removed)
- [x] Update `.env.example`

## Step 4: Backend API (Node + Express) (Done)
- [x] Convert routes to JSON API
- [x] Implement Auth (Sessions)
- [x] CSRF protection for API
- [x] Roles and Permissions
- [x] Materials & Quizzes API
- [x] Port notes import script

## Step 5: Frontend (React) (Done)
- [x] React Router setup
- [x] AuthContext
- [x] Page components (Home, Login, Browse, etc.)
- [x] Shared components (Navbar, Footer, etc.)
- [x] Tailwind setup for React

## Step 6: Connect and serve (Done)
- [x] Vite proxy configuration (`client/vite.config.js` proxies `/api` -> :3000)
- [x] Root `dev` runs server + client together (concurrently)
- [x] Production build and serve setup (`npm run build`; Express serves `client/dist` with SPA fallback)

## Step 7: Tests (Done - code written)
- [x] Move and update existing tests (old EJS test scripts removed)
- [x] New API tests (`server/tests/run-tests.js` + `helpers.js`): auth/sessions, CSRF on multipart, role checks, moderation, path traversal, inline vs attachment View, quiz scoring/history
- [x] Update `tests/check-forbidden.js` to scan client source (`.jsx`/`.mjs`)

## Step 8: Run and verify (Done)
- [x] MySQL reachable via the configured `learnhub` user; `npm run seed` created all
      tables, the 36-subject SoCSE catalog and the admin account from `.env`.
- [x] `npm test` API suite passes end-to-end: 36 passed, 0 failed (auth/sessions,
      CSRF on multipart, student 403 on upload with no orphan file, teacher upload
      pending + hidden from students, admin approval publishes, path-traversal
      rejection, inline View for PDFs/images only, quiz scoring and role access).
- [x] `npm run dev` verified: API on :3000, Vite on :5173 with `/api` proxied
      (`/api/home` returns all 36 subjects).
- [x] Production verified: `npm run build` then `npm start` serves `client/dist`,
      deep links (`/browse`, `/quizzes`) fall back to `index.html`, and
      CSP / X-Content-Type-Options / X-Frame-Options headers are present.
- Note: the database user is `learnhub` (not `root`); `DB_USER` in `.env` is set
  accordingly. Login flow, roles and page/route parity were confirmed against
  `docs/migration-inventory.md`.

## Step 9: Clean up and docs (Done)
- [x] Rewrite `README.md` for React + Node/Express + MySQL
- [x] Update `.env.example` (placeholders only, includes DB_*) and `.gitignore`
- [x] Remove old EJS code: `src/` (views, controllers, db, middleware, styles)
      and `public/` (css, js, assets) and the root uploads scaffold.
      The complete legacy version is preserved in git commit `fe34919`
      ("Initial commit (EJS version)") on branch `react-version`, so the removal is
      fully reversible.
- [x] Root `package-lock.json` regenerated (old ejs/nodemailer deps removed)

## Decisions made
- Session store: wrote a small MySQL-backed store (`server/src/db/sessionStore.js`)
  instead of adding `express-mysql-session`, to stay within the allowed deps.
- `allowPublicKeyRetrieval: true` added to the pool/migrate connection so MySQL 8
  `caching_sha2_password` works over plain local TCP.
- The app connects directly to `DB_NAME`; the database itself must be created
  first (`CREATE DATABASE learnhub ...`). Documented in README.
- Result review: the `attempts` table stores only score/total, not per-question
  answers, so results list each question with its correct answer.

## Data restore (legacy data -> MySQL) (Done; migration script later removed - see below)
- [x] Step 1 (read-only): reported row counts for every table in the legacy
      database vs MySQL, counted files in the legacy `uploads/` folder and
      `server/uploads/`, and confirmed `materials.file_path` is a bare filename
      resolved against the upload directory.
- [x] Step 2: added a one-time restore script (`server/src/db/copy-legacy-to-mysql.js`)
      with a matching npm script. Idempotent (skip existing by PK, users by email,
      subjects by code), single transaction, parameterized queries, no
      drops/truncates, `sessions` not copied, FKs remapped, files copied from the
      legacy `uploads/` folder into `server/uploads/`, per-table and per-semester
      summary.
- [x] Step 3: ran the restore and verified. MySQL counts match the legacy database
      exactly (users 246, subjects 36, materials 156, quizzes 19, questions 38,
      attempts 17; sessions left as-is at 27). Every `materials` row has its file in
      `server/uploads/`; no orphan foreign keys. A student session sees approved
      notes for all 8 semesters (14/20/21/20/20/20/20/16) and View/Download return
      the file. Second run inserted nothing (idempotent).
- [x] Step 4: added a "Backup and Restore" section to `README.md` (mysqldump +
      copying `server/uploads/`) and removed the DELETE from `seed.js` so
      `npm run seed` never drops or truncates existing data.

### Restore decisions
- The restore script replaced an earlier, simpler variant (which did not copy files
  or remap foreign keys); the old file was removed to avoid two competing
  implementations.
- `server/uploads/` already held 1 unrelated file, so 158 were copied (skipped 0 by
  name); the directory now holds 159 files.
- The legacy database, the legacy `uploads/` folder, `notes/` and
  `D:\learn_hub_backup` were left untouched.

## One-time data migration removed (Done)
The one-time restore is complete, so the legacy-import path was removed and LearnHub
now runs on MySQL only:
- [x] Deleted the one-time restore script from `server/src/db/`.
- [x] Removed the data-restore npm scripts from the root and server `package.json`.
- [x] Removed the legacy storage-engine devDependency (`server/package.json`).
- [x] Removed the legacy database path from `server/src/config/env.js`.
- [x] Fixed a stale session-store comment in `server/src/db/sessionStore.js`.
- [x] Updated `README.md` and this file.
- [x] `npm test` re-run and passing after the removal.
- Note: the legacy database, legacy `uploads/`, `notes/` and `D:\learn_hub_backup`
  were left on disk untouched; the legacy database and the legacy `uploads/` folder
  were later moved out of the project into `D:\learn_hub_archive`. An audit (code
  search, live MySQL proof, and a server smoke test) confirmed nothing depends on
  the legacy storage engine.
