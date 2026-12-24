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

## Quiz quality overhaul (in progress)
Goal: every subject gets 10 distinct, accurate quizzes with 5 original MCQs each
(4 options, exactly 1 correct, varied correct-option position). Plan in
`docs/quiz-plan.md`; data in `quiz-data/semN/<CODE>.json`; idempotent importer
`npm run import:quizzes -- semN` (`server/src/db/import-quizzes.js`).

### Done before Semester 1 import
- [x] Duplicate root cause fixed: legacy EJS test inserted a quiz on every run and
      picked `subjects LIMIT 1` (AI) instead of OS. Added
      `UNIQUE KEY uq_quizzes_subject_title (subject_id, title)` on `quizzes`.
- [x] Backed up quiz data to `docs/backup-quizzes-2026-12-22.sql` (git-ignored);
      removed duplicate quizzes; re-pointed attempts; attributed quizzes to the
      seeded admin ("LearnHub").
- [x] `docs/quiz-plan.md` written (36 subjects, semester mapping, topic lists).
- [x] Importer `import-quizzes.js` + `import:quizzes` scripts (root + server).

### Semester 1 (MATH, DDCO, OOP) - DONE
- [x] `quiz-data/sem1/{MATH,DDCO,OOP}.json` - 10 quizzes x 5 questions each.
- [x] Imported (`npm run import:quizzes -- sem1`); re-run twice = 0 inserted,
      30 skipped -> idempotent.
- [x] Verified: each subject 10 quizzes / 50 questions; no duplicate titles; no
      duplicate question text; every question has 4 non-empty options + valid
      correct option; correct answers spread across A/B/C/D.
- [x] `npm test` -> 87 passed, 0 failed (added scoring all-correct=full /
      all-wrong=0, quiz list role/filter checks, and import-validation tests).
- [x] `npm run build` -> production build OK.
- [x] DB state after sem1: 31 quizzes (1 OS + 30 new), 152 questions.
- STOP after sem1 for review, per instruction.

### Semester 2 (MATH2, PHYS, BEE, COMM) - DONE
- [x] `quiz-data/sem2/{MATH2,PHYS,BEE,COMM}.json` - 10 quizzes x 5 questions each.
- [x] Imported (`npm run import:quizzes -- sem2`); re-run = 0 inserted, 40 skipped
      -> idempotent.
- [x] Verified: each subject 10 quizzes / 50 questions; no duplicate titles; no
      duplicate question text; every question has 4 non-empty options + valid
      correct option; correct answers spread across A/B/C/D; file-vs-DB comparison
      shows every title and question present (0 missing).
- [x] `npm test` -> 87 passed, 0 failed.
- [x] `npm run build` -> production build OK.
- [x] DB state after sem2: 71 quizzes (1 OS + 70 new), 352 questions.
- STOP after sem2 for review, per instruction.

### Semester 3 (DM, DSA, PSTAT) - DONE
- [x] `quiz-data/sem3/{DM,DSA,PSTAT}.json` - 10 quizzes x 5 questions each.
      DSA and PSTAT each had 11 planned topics; kept the 10 that best cover the
      subject (DSA dropped "Recursion and Recurrences", covered again in DAA;
      PSTAT dropped "Joint Distributions and Covariance").
- [x] Imported (`npm run import:quizzes -- sem3`); re-run = 0 inserted, 30 skipped
      -> idempotent.
- [x] Verified: each subject 10 quizzes / 50 questions; no duplicate titles; no
      duplicate question text; every question has 4 non-empty options + valid
      correct option; correct answers spread across A/B/C/D; file-vs-DB comparison
      shows every title and question present (0 missing).
- [x] `npm test` -> 87 passed, 0 failed.
- [x] `npm run build` -> production build OK.
- [x] DB state after sem3: 101 quizzes (1 OS + 100 new), 502 questions.
- STOP after sem3 for review, per instruction.

### Semester 4 (DAA, DBMS, OS, CA, TOC) - DONE
- [x] `quiz-data/sem4/{DAA,DBMS,OS,CA,TOC}.json`. DAA/DBMS/CA/TOC each have 10
      quizzes x 5 questions; OS.json has 9 quizzes because the existing OS quiz
      "Operating Systems Scheduling & Concurrency" (id=1, topic "CPU Scheduling
      Algorithms") counts as 1 of OS's 10. It already had its 3 extra questions
      added (2 original + 3 new = 5 total), so no duplicate quiz was created.
      DAA/DBMS/CA/TOC each had 11 planned topics; kept the 10 that best cover the
      subject (DAA dropped "Amortized Analysis"; DBMS dropped "Views, Triggers and
      Stored Procedures"; CA dropped "Memory Consistency and Parallelism"; TOC
      dropped "The Chomsky Hierarchy").
- [x] Imported (`npm run import:quizzes -- sem4`); re-run = 0 inserted, 49 skipped
      -> idempotent.
- [x] Verified: each subject 10 quizzes / 50 questions; no duplicate titles; no
      duplicate question text; every question has 4 non-empty options + valid
      correct option; no quiz has fewer than 5 questions; correct answers spread
      across A/B/C/D; file-vs-DB comparison shows every title and question present
      (0 missing, 0 mismatch).
- [x] `npm test` -> 87 passed, 0 failed.
- [x] `npm run build` -> production build OK.
- [x] DB state after sem4: 150 quizzes (1 OS + 149 new), 750 questions.
- STOP after sem4 for review, per instruction.

### Semester 5 (CN, SE, CD, WT, PE1) - DONE
- [x] `quiz-data/sem5/{CN,SE,CD,WT,PE1}.json` - 10 quizzes x 5 questions each
      (50 new). CN/SE/CD/WT each had 12 planned topics and PE1 had 11; kept the
      10 that best cover each subject. An earlier partial `sem5/CD.json`
      (some quizzes had 6 questions) was overwritten with the standard shape.
- [x] Imported (`npm run import:quizzes -- sem5`); re-run = 0 inserted, 50
      skipped -> idempotent.
- [x] Verified: each subject 10 quizzes / 50 questions; no duplicate titles; no
      duplicate question text; every question 4 non-empty options + valid correct
      option; exactly 5 questions per quiz; correct answers spread across A/B/C/D.
- [x] DB state after sem5: 200 quizzes, 1000 questions.

### Semester 6 (AI, ML, CC, INFOSEC, CNS, PE2, ES) - DONE
- [x] `quiz-data/sem6/{AI,ML,CC,INFOSEC,CNS,PE2,ES}.json` - 10 quizzes x 5
      questions each (70 new). AI/ML/CC/INFOSEC/PE2/ES each had 11 planned topics
      and CNS had 12; kept the 10 that best cover each subject. Earlier partial
      `sem6/{ML,PE2}.json` files were overwritten with the standard shape.
- [x] Imported (`npm run import:quizzes -- sem6`); re-run = 0 inserted, 70
      skipped -> idempotent.
- [x] Verified (same checks as above). DB state after sem6: 270 quizzes, 1350
      questions.

### Semester 7 (BDA, DS, DL, PE3, OE) - DONE
- [x] `quiz-data/sem7/{BDA,DS,DL,PE3,OE}.json` - 10 quizzes x 5 questions each
      (50 new). Each subject had 11 planned topics; kept topics 1-10.
- [x] Imported (`npm run import:quizzes -- sem7`); re-run = 0 inserted, 50
      skipped -> idempotent.
- [x] Verified (same checks as above). DB state after sem7: 320 quizzes, 1600
      questions.

### Semester 8 (PROJ, INTSEM, PE4, ETHICS) - DONE
- [x] `quiz-data/sem8/{PROJ,INTSEM,PE4,ETHICS}.json` - 10 quizzes x 5 questions
      each (40 new). Each subject had 11 planned topics; kept topics 1-10.
- [x] Imported (`npm run import:quizzes -- sem8`); re-run = 0 inserted, 40
      skipped -> idempotent.
- [x] Verified (same checks as above). DB state after sem8: 360 quizzes, 1800
      questions.

### Semesters 5-8 done in one continuous run
- [x] Semesters 1-4 left untouched and re-confirmed at 10 quizzes / 50 questions
      each (150 quizzes / 750 questions).
- [x] `npm test` -> 87 passed, 0 failed.
- [x] `npm run build` -> production build OK.
- [x] Final DB state: 36 subjects, 360 quizzes, 1800 questions. Every quiz has
      exactly 5 questions, every question exactly 4 options with exactly 1 valid
      correct option; no duplicate quiz titles and no duplicate question text
      within any subject; correct answers spread across A/B/C/D. No `*.sqlite*`
      files present.
- Ran the whole of Semesters 5-8 in a single pass (no stop-for-review between
  semesters), per instruction.

Note: `DSA`, `DDCO`, `OOP` appear under two semesters in `notes/`; per instruction
they follow the semester where existing materials sit (DDCO/OOP -> sem1, DSA -> sem2
and sem3; each still gets 10 quizzes for its subject).
