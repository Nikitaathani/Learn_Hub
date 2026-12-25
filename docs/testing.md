# Testing

LearnHub has two independent test suites:

- An **API test suite** in `server/tests/` that drives the JSON API end to end.
- **Selenium browser smoke tests** in `selenium/` that drive the real UI in Chrome.

Both suites change data. They must only be run against a **local** database and a
**local** site; never point them at production data. The API suite refuses to run
against a non-local database host unless `ALLOW_NON_LOCAL_TESTS=1` is set.

> **Disclaimer:** LearnHub is an independent student academic project. It is not
> an official website, service, or publication of KLE Technological University.

## 1. Strategy

- **Layer coverage.** The API suite exercises the routes, controllers, services
  and repositories together against a real MySQL database (integration style),
  because the bugs that mattered were in the interaction between layers.
- **Role and permission matrix.** For every admin-only endpoint the suite checks
  that a teacher and a student get `403` and the admin gets `200`.
- **Regression checks.** Fixed defects are pinned with a named check so they
  cannot silently return.
- **Browser confirmation.** The Selenium tests confirm that the visible UI
  (navigation links, route guards, filters and empty states) matches the server
  rules.
- **No production impact.** The suite creates its own throwaway users and
  materials and deletes them in a `finally` block.

## 2. Running the API tests

```bash
npm run seed     # once, so the subjects and admin account exist
npm test
```

`server/tests/run-tests.js` starts the Express app on an ephemeral port and runs
the checks against it. It needs a reachable MySQL configured through `.env`.

What the suite covers (108 checks in total when run against a seeded local
database):

- Home and config endpoints, plus numeric stats.
- Database-outage handling (`503 DATABASE_UNAVAILABLE`) and query-failure
  handling (`500 DATABASE_ERROR`).
- Registration, login, `/me`, logout, and the CSRF token lifecycle across
  login/logout.
- Multipart uploads: CSRF enforcement, forbidden-role blocking before any file is
  written, and oversize-upload rejection (`413`).
- The material approval flow: teacher upload → pending → hidden from students →
  admin approve → visible → browse.
- Browse by subject and by subject+semester (intersection), unknown subjects
  returning an empty list, and pending material never leaking into a filtered
  list.
- Inline view limited to PDF/images, attachment download, and path-traversal
  rejection.
- Quiz creation (teacher only), scoring (partial, all-correct, all-wrong), result
  ownership, and quiz filtering by subject and semester.
- The admin-only endpoint matrix (teacher `403`, student `403`, admin `200`).
- Import validation guard rails for `quiz-data` JSON.

Cleanup runs in a `finally` block: created materials (and their files) and created
test users are deleted.

## 3. Running the Selenium tests

```bash
cd selenium
npm install
BASE_URL=http://localhost:5173 STUDENT_EMAIL=... STUDENT_PASSWORD=... node student-test.js
```

Each script reads `BASE_URL` (default `http://localhost:5173`) and its own
credentials from environment variables:

- `student-test.js` → `STUDENT_EMAIL` / `STUDENT_PASSWORD`
- `teacher-test.js` → `TEACHER_EMAIL` / `TEACHER_PASSWORD`
- `admin-test.js` → `ADMIN_EMAIL` / `ADMIN_PASSWORD`

The scripts open a visible Chrome window (1440x900), pace each action, and write
one screenshot per check into `selenium/results/` (git-ignored). Never commit real
passwords; pass them on the command line or through your shell environment.

### Checks per file

**student-test.js** (8 checks)

1. Student logs in.
2. Student sees no Upload link.
3. Student is denied the upload page.
4. Student is denied the moderation page.
5. Student sees materials with View and Download.
6. Student browses materials by subject (filter link works, URL carries the
   subject, every card belongs to it, heading matches).
7. Student sees the empty state for a subject with no materials.
8. Student filters quizzes by subject (dropdown filters the quiz list).

**teacher-test.js** (5 checks)

1. Teacher logs in.
2. Teacher sees the Upload link.
3. Teacher can open the upload form.
4. Teacher is denied the moderation page.
5. Teacher sees materials with View and Download.

**admin-test.js** (4 checks)

1. Admin logs in.
2. Admin sees the Upload link.
3. Admin can open the moderation page.
4. Admin sees materials with View and Download.

## 4. Defects found and fixed during testing

- **CSRF token rejected after logout.** Logging out destroys the session, which
  also destroys the CSRF token stored in it, so the next state-changing request
  (for example the next login) was rejected with `CSRF_INVALID`. Fixed by having
  the client re-fetch a token bound to the new session after logout and after
  login, and by retrying once with a fresh token when the server rejects a stale
  one (`client/src/api/client.js`, `client/src/context/AuthContext.jsx`). Pinned
  by the "login with a stale token after logout is rejected" and "login succeeds
  after refreshing the CSRF token" checks in the API suite.
- **Teacher could reach the admin page.** The moderation page was reachable by a
  teacher account. Fixed so the server role guard denies non-admins and the client
  route guard shows the forbidden page. Pinned by the "Teacher is denied the
  moderation page" Selenium check and by the admin-only endpoint matrix in the API
  suite.
- **Missing subject filter on Browse.** The browse page did not filter by subject
  (and the quiz list did not filter by subject either). Fixed so the subject
  filter returns only that subject's approved material, combines with the semester
  filter as an intersection, and treats an unknown subject as an empty result
  rather than ignoring the filter. Pinned by "Student browses materials by
  subject" (Selenium) and by the browse/quiz subject-filter checks in the API
  suite.

## 5. Related documents

- [system-design.md](system-design.md) — what is being tested.
- [api.md](api.md) — endpoint contracts.
- [../selenium/README.md](../selenium/README.md) — Selenium configuration and
  database-safety notes.
