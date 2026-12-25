# Selenium smoke tests

Browser smoke tests for LearnHub (`admin-test.js`, `teacher-test.js`,
`student-test.js`). Screenshots are written to `selenium/results/`, which is
git-ignored.

## Configuration

Each script reads its target from environment variables:

- `BASE_URL` - defaults to `http://localhost:5173` (the Vite dev server).
- `ADMIN_EMAIL` / `ADMIN_PASSWORD` (and the equivalent teacher/student
  credentials) - the accounts the script logs in with.

## Database safety

These scripts only drive the site through a browser, but logins, uploads and
deletions they perform change the data behind whichever `BASE_URL` points at.

- Point them at the **local** site (`BASE_URL=http://localhost:5173`) during
  development.
- If you must point them at the **live** site, use dedicated **test accounts**
  only, never a real student, teacher or admin account, and expect the runs to
  create/modify records.
- Never aim them at a production database that holds data you cannot lose.

## Running

```
npm install
BASE_URL=http://localhost:5173 ADMIN_EMAIL=... ADMIN_PASSWORD=... node admin-test.js
```
