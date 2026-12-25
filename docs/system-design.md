# System Design

LearnHub is a three-tier web application for managing academic study material and
self-assessment quizzes in a computer science department. This document describes
the requirements, the architecture, the request and data flows, and the main
design decisions. Everything here reflects the code in `server/` and `client/`;
where a detail is not implemented it is left out.

> **Disclaimer:** LearnHub is an independent student academic project. It is not
> an official website, service, or publication of KLE Technological University.

## 1. Requirements summary

**Functional**

- Register and log in with a department email address (`ALLOWED_EMAIL_DOMAIN`).
- Three roles: `student`, `teacher`, `admin`.
- Drill down from semester (1 to 8) to subject to individual material.
- Teachers upload files (PDF, DOC, DOCX, PPT, PPTX, JPG, JPEG, PNG, MP4) tagged
  with subject, semester and topic.
- Administrators moderate every teacher upload: approve, or reject with a reason.
- Students see only `approved` material and can view (PDF/images inline) and
  download it.
- Teachers create quizzes (multiple choice, four options, one correct) and
  students attempt them and view their score.
- Administrators manage users (activate / deactivate) and all material.

**Non-functional**

- Server-side authorization for every protected action (the UI is not the guard).
- Secure handling of credentials, sessions, uploads and file access.
- Material uploads must survive container restarts and redeploys (object storage).
- No invented statistics: the home page counts come from the database.

## 2. Architecture

```mermaid
flowchart TD
    Browser["Browser (React SPA)"]
    subgraph Server["Node + Express API"]
        MW["Middleware: helmet, json, session, csrf, rateLimit"]
        ROUTES["routes"]
        CTRL["controllers"]
        SVC["services"]
        REPO["repositories"]
    end
    DB[("MySQL 8")]
    STORAGE["File storage (private bucket or local disk)"]

    Browser -->|fetch /api, session cookie| MW
    MW --> ROUTES --> CTRL --> SVC --> REPO
    REPO -->|parameterized SQL| DB
    SVC -->|upload / stream| STORAGE
    CTRL -->|download / inline view| Browser
```

The React single-page app is built by Vite and, in production, served as static
files by the same Express process that serves the API. During development the
Vite dev server proxies `/api` to Express. There is one runtime process and one
database.

## 3. Layered design and responsibilities

| Layer | Location | Responsibility |
| --- | --- | --- |
| Routes | `server/src/routes/` | Declare paths and attach guards (`requireActiveUser`, `requireRole`, `requireUploadRole`); no business logic |
| Controllers | `server/src/controllers/` | Translate HTTP requests to service calls, shape the JSON response and error codes |
| Services | `server/src/services/` | Business rules: credential checks, material validation, quiz scoring, page data, file storage |
| Repositories | `server/src/repositories/` | All SQL, using parameterized (`?`) queries; the only layer that touches MySQL |
| Middleware | `server/src/middleware/` | Cross-cutting concerns: sessions, CSRF, auth, upload handling, rate limiting, error handling |
| Database | `server/src/db/` | Pool, schema, migrations, seed, session store, bulk importers |
| Client | `client/src/` | React pages, API modules, auth/config contexts, route guards |

The dependency direction is one-way: `routes → controllers → services →
repositories`. Repositories never call services; services never handle HTTP.

## 4. Request flow

A typical authenticated, state-changing request:

1. `server.js` starts Express after checking the production config and running
   migrations.
2. `app.js` applies `helmet`, body parsing, the MySQL-backed session, then
   `csrfProtection`.
3. The request reaches the matching router, which applies `requireActiveUser`
   and any role guard.
4. The controller validates input, delegates to a service, and calls a
   repository.
5. The repository runs a parameterized query through the shared pool.
6. The controller returns `{ data }` on success or the error handler returns
   `{ error: { code, message, fields } }`.

Read-only requests (`GET`, `HEAD`, `OPTIONS`) skip the CSRF check; every
state-changing request must present the session CSRF token.

## 5. Sequence: login with CSRF

```mermaid
sequenceDiagram
    participant U as User
    participant SPA as React SPA
    participant API as Express API
    participant DB as MySQL

    U->>SPA: open the login page
    SPA->>API: GET /api/auth/csrf
    API->>API: create session, store csrfToken
    API-->>SPA: { csrfToken }
    U->>SPA: submit email and password
    SPA->>API: POST /api/auth/login (X-CSRF-Token)
    API->>API: csrfProtection verifies the token
    API->>DB: SELECT user by email
    DB-->>API: user row
    API->>API: bcrypt.compare, check is_active
    API->>API: req.session.user = user
    API-->>SPA: { user }
    SPA->>API: GET /api/auth/csrf
    API-->>SPA: { csrfToken }
```

The client fetches a CSRF token on startup and re-fetches it after login and
logout, because logging out destroys the session and therefore the old token
(`client/src/api/client.js`, `client/src/context/AuthContext.jsx`). If the server
rejects a state-changing request with `CSRF_INVALID` or `CSRF_MISSING`, the client
refreshes the token once and retries; CSRF stays enforced.

## 6. Sequence: teacher upload, admin approval, student download

```mermaid
sequenceDiagram
    participant T as Teacher
    participant API as Express API
    participant ST as File storage
    participant DB as MySQL
    participant A as Admin
    participant S as Student

    T->>API: POST /api/materials (multipart, X-CSRF-Token)
    API->>API: requireUploadRole, then multer
    API->>API: validate metadata, CSRF, file type and size
    API->>ST: store file (key = uuid + extension)
    API->>DB: INSERT materials (status = pending)
    API-->>T: 201 { id, status: pending }

    A->>API: POST /api/admin/materials/:id/approve
    API->>DB: UPDATE materials SET status = approved
    API-->>A: 200

    S->>API: GET /api/materials/:id/download
    API->>DB: SELECT material by id
    API->>API: canAccessNonApproved (approved is visible)
    API->>ST: open a read stream
    ST-->>API: stream
    API-->>S: file attachment
```

The role check runs before `multer`, so an unauthorized upload never writes a
file. The file is stored before the database row is inserted; if the insert fails
the object is deleted so no orphan is left behind.

## 7. Authentication and authorization

**Authentication**

- Passwords are hashed with `bcrypt`, cost 12 (`server/src/services/authService.js`).
- Login checks the email domain (`ALLOWED_EMAIL_DOMAIN`, default `kletech.ac.in`),
  the `is_active` flag, then compares the password hash. Failure returns
  `400` (bad credentials) or `403` (deactivated account).
- The session is stored in MySQL and exposed as an `httpOnly`, `sameSite=lax`
  cookie named `learnhub_sid`, `secure` in production, with a 24-hour expiry
  (`server/src/app.js`).
- A separate timed lockout (three failed admin-code attempts per 15 minutes per
  IP) protects administrator self-registration.

**Authorization**

- `requireActiveUser` re-reads the user from the database on every protected
  request and rejects missing (`401`) or inactive (`403`) accounts
  (`server/src/middleware/auth.js`).
- `requireRole(...roles)` enforces role membership on specific routes.
- `requireUploadRole` is a pre-`multer` guard for uploads.
- Ownership rules inside controllers: a teacher may only edit or delete their own
  material and quizzes; an admin may act on any material and may delete any quiz.
- Visibility rule: only `approved` material is visible to students, anonymous
  users and other teachers; the owner and admins can see non-approved material
  (`canAccessNonApproved`).
- The quiz answer key (`correct_option`) is only returned to the author or an
  admin.

## 8. File storage design

- Uploads are handled by `multer` into a private directory that is outside any
  static root (`server/src/middleware/upload.js`).
- The stored name is a random UUID plus the original extension; the original
  filename is kept only in the database (`materials.original_filename`).
- `server/src/services/storageService.js` abstracts storage. When an S3-compatible
  bucket is fully configured the file goes to the bucket; otherwise it stays on
  local disk. In production local disk is refused — a missing bucket or a failed
  upload returns `503 STORAGE_UNAVAILABLE` and writes nothing locally.
- The API never returns a public or signed URL. Downloads
  (`GET /api/materials/:id/download`) and inline views
  (`GET /api/materials/:id/view`) are streamed through the server after a
  permission check, with `X-Content-Type-Options: nosniff`. Inline viewing is
  limited to PDF and image files.
- See [storage-setup.md](storage-setup.md) for the bucket configuration and
  backup requirements.

## 9. Error handling

`server/src/middleware/errorHandler.js` maps errors to a consistent JSON shape
`{ error: { code, message, fields } }`:

| Situation | Status | Code |
| --- | --- | --- |
| Upload larger than the limit | 413 | `FILE_TOO_LARGE` |
| Disallowed file type | 400 | `INVALID_FILE_TYPE` |
| More than one uploaded file | 400 | `UNEXPECTED_FILE` |
| Database unreachable | 503 | `DATABASE_UNAVAILABLE` |
| Database query failure | 500 | `DATABASE_ERROR` |
| Any other unhandled error | 500 | `INTERNAL_ERROR` |
| Unmatched `/api` path | 404 | `NOT_FOUND` |

Stack traces and file paths are never sent to the client. The client
(`client/src/api/client.js`) surfaces the server's message and falls back to a
generic message only when the response has no JSON body.

## 10. Main design decisions

**Single deployable service instead of a server-rendered monolith.**
The previous iteration rendered HTML on the server. Splitting into a React SPA
and a JSON API was chosen so the client and server can be developed and tested
independently, so the same API can serve other clients, and so the UI logic lives
in one place. The cost is more moving parts and the need for CSRF tokens on the
API; those are handled explicitly (see sections 5 and 9).

**Layered monolith instead of microservices.**
A single Express service with clear layers was chosen over microservices because
the application has one team, one database and modest traffic. Microservices
would add network calls, distributed transactions and operational overhead with
no benefit at this scale. The layered structure keeps the same separation of
concerns (routing, business rules, data access) that a future split could reuse.

**Session cookies instead of stateless tokens.**
Server sessions stored in MySQL were chosen because they allow immediate
invalidation (deactivating a user takes effect on the next request) and keep the
token out of JavaScript via an `httpOnly` cookie. The trade-off is a shared session
store, which is why the store lives in MySQL rather than in process memory.

**Storage abstraction instead of direct disk writes.**
Wrapping storage behind `storageService` allows local disk in development and a
private bucket in production without changing controllers, and makes the
"production must not write to local disk" rule enforceable in one place.

## 11. Related documents

- [database.md](database.md) — schema, indexes and seed data.
- [api.md](api.md) — every endpoint, its role and its responses.
- [testing.md](testing.md) — test strategy and results.
- [deployment.md](deployment.md) — deployment, environment and backups.
