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
