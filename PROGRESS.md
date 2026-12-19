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
- [x] Convert SQLite schema to MySQL (`server/src/db/schema.sql`)
- [x] Write seed runner (`npm run seed`)
- [x] Write SQLite to MySQL migration script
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

## Step 8: Run and verify (BLOCKED)
- [ ] Final parity check against docs/migration-inventory.md
- BLOCKED: MySQL is running locally (service `MySQL80`) but no DB user/password
  is available in this environment. `npm run seed` fails with
  `ER_ACCESS_DENIED_ERROR Access denied for user 'root'@'localhost'`.
  Set `DB_USER` / `DB_PASSWORD` in `.env` (and create the `learnhub` database),
  then run `npm run seed` and `npm run dev` to complete this step.
- Closely related: `npm test` (Step 7 suite) also requires a reachable, seeded DB.

## Step 9: Clean up and docs (Done)
- [x] Rewrite `README.md` for React + Node/Express + MySQL
- [x] Update `.env.example` (placeholders only, includes DB_*) and `.gitignore`
- [x] Remove old EJS/SQLite code: `src/` (views, controllers, db, middleware, styles)
      and `public/` (css, js, assets) and the root uploads scaffold.
      The complete legacy version is preserved in git commit `fe34919`
      ("Initial commit (EJS version)") on branch `react-version`, so the removal is
      fully reversible. Root `uploads/` files are left on disk but git-ignored.
- [x] Root `package-lock.json` regenerated (old ejs/nodemailer deps removed)

## Decisions made
- Session store: wrote a small MySQL-backed store (`server/src/db/sessionStore.js`)
  instead of adding `express-mysql-session`, to stay within the allowed deps.
- `allowPublicKeyRetrieval: true` added to the pool/migrate connection so MySQL 8
  `caching_sha2_password` works over plain local TCP.
- The app connects directly to `DB_NAME`; the database itself must be created
  first (`CREATE DATABASE learnhub ...`). Documented in README.
- Result review: the legacy `attempts` table stores only score/total, not
  per-question answers, so results list each question with its correct answer
  (unchanged from the old app).
