# API Reference

The LearnHub API is a JSON API under `/api`. Successful responses are wrapped as
`{ "data": ... }`; failures are wrapped as
`{ "error": { "code": "...", "message": "...", "fields": { ... } } }`.

Two cross-cutting requirements apply to every state-changing request:

- **Session cookie.** Authentication uses an `httpOnly` session cookie named
  `learnhub_sid`. Fetch with credentials included (`credentials: "include"`).
- **CSRF header.** Every `POST` must send the session's CSRF token in the
  `X-CSRF-Token` header (a `_csrf` body field is also accepted). Read the token
  from `GET /api/auth/csrf`. Missing or invalid tokens return `403` with
  `CSRF_MISSING` / `CSRF_INVALID`. Read-only methods (`GET`, `HEAD`, `OPTIONS`)
  do not require the token.

Role guards return `401 UNAUTHENTICATED` when there is no session and
`403 FORBIDDEN` when the session role is not permitted. When a role column below
says "active user", any authenticated, active account is allowed.

> **Disclaimer:** LearnHub is an independent student academic project. It is not
> an official website, service, or publication of KLE Technological University.

## Auth

| Method | Path | Who may call | Request | Success | Errors |
| --- | --- | --- | --- | --- | --- |
| GET | `/api/auth/csrf` | Anyone | — | `200 { csrfToken }` | — |
| GET | `/api/auth/me` | Anyone | — | `200 { user }` (`user` is `null` when not logged in) | — |
| POST | `/api/auth/register` | Anyone (25 / 15 min / IP) | `name`, `email`, `password`, `confirm_password`, `role`, `admin_code` (admin only), `terms` | `201 { user }` | `400 REGISTRATION_FAILED` (validation), `429 REGISTRATION_FAILED` (admin-code lockout), `429 RATE_LIMITED` |
| POST | `/api/auth/login` | Anyone | `email`, `password`, `next` (optional) | `200 { user, next }` | `400 LOGIN_FAILED` (bad credentials), `403 LOGIN_FAILED` (deactivated account) |
| POST | `/api/auth/logout` | Anyone | — | `200 { success: true }` | — |

## Home

| Method | Path | Who may call | Request | Success | Errors |
| --- | --- | --- | --- | --- | --- |
| GET | `/api/config` | Anyone | — | `200 { siteUrl, institutionName, departmentName, departmentShort, institutionCity, contactEmail, allowedEmailDomain, hasAdminCode, maxFileSizeMb, allowedExtensions, acceptedFileTypeGroups }` | — |
| GET | `/api/home` | Anyone | — | `200 { subjects: [{ id, code, name, material_count }], stats: { materials, subjects, quizzes } }` | — |

## Subjects

There is no dedicated subjects endpoint. The subject catalog is returned inside
other responses:

- `GET /api/home` — all subjects with approved-material counts.
- `GET /api/materials` — the full subject list in `subjects`, plus
  `selectedSubject` when a `subject` filter is applied.
- `GET /api/quizzes` — the full subject list in `subjects`.
- `GET /api/materials/:id/edit` and `GET /api/admin/materials/:id/edit` — the
  subject list for the edit form.

## Materials

All routes below require an active user (`requireActiveUser`).

| Method | Path | Who may call | Request | Success | Errors |
| --- | --- | --- | --- | --- | --- |
| GET | `/api/materials` | Active user | Query: `semester`, `subject`, `q` | `200 { materials, subjects, query, selectedSemester, selectedSubject }` | — |
| GET | `/api/materials/mine` | Teacher, Admin | — | `200 { materials }` | `401`, `403` |
| POST | `/api/materials` | Teacher, Admin | `multipart/form-data`: `file` + `title`, `subject_id`, `semester`, `topic`, `description`; `X-CSRF-Token` | `201 { id, status, redirect, message }` | `400 VALIDATION_ERROR`, `403 CSRF_INVALID`, `403 FORBIDDEN`, `413 FILE_TOO_LARGE`, `400 INVALID_FILE_TYPE`, `400 UNEXPECTED_FILE`, `503 STORAGE_UNAVAILABLE` |
| GET | `/api/materials/:id` | Active user | — | `200 { material }` | `404 NOT_FOUND` (missing or not visible to the caller) |
| GET | `/api/materials/:id/view` | Active user | — | `200` inline file stream (PDF and images only) | `400 PREVIEW_UNSUPPORTED`, `404 NOT_FOUND` |
| GET | `/api/materials/:id/download` | Active user | — | `200` file attachment | `404 NOT_FOUND` |
| GET | `/api/materials/:id/edit` | Teacher, Admin | — | `200 { material, subjects }` | `403 FORBIDDEN`, `404 NOT_FOUND` |
| POST | `/api/materials/:id/edit` | Teacher (own), Admin | `title`, `subject_id`, `semester`, `topic`, `description` | `200 { message, redirect }` | `400 VALIDATION_ERROR`, `403 FORBIDDEN`, `404 NOT_FOUND` |
| POST | `/api/materials/:id/delete` | Teacher (own), Admin | — | `200 { message, redirect }` | `403 FORBIDDEN`, `404 NOT_FOUND` |

Notes:

- A teacher upload is created as `pending`; an admin upload is created as
  `approved`.
- A teacher editing their own material resets its status to `pending`.
- Students never see non-`approved` material; the owner teacher and admins do.

## Quizzes

All routes below require an active user (`requireActiveUser`).

| Method | Path | Who may call | Request | Success | Errors |
| --- | --- | --- | --- | --- | --- |
| GET | `/api/quizzes` | Active user | Query: `subject`, `semester` | `200 { quizzes, subjects, myQuizzes, recentAttempts }` | — |
| GET | `/api/quizzes/history` | Active user | — | `200 { attempts }` | — |
| GET | `/api/quizzes/:id` | Active user | — | `200 { quiz, questions, canEdit }` | `404 NOT_FOUND` |
| POST | `/api/quizzes` | Teacher | `title`, `subject_id`, `semester`, `topic`, `questions[]` | `201 { id, redirect }` | `400 VALIDATION_ERROR`, `403 FORBIDDEN` |
| POST | `/api/quizzes/:id/edit` | Teacher (author) | Same body as create | `200 { redirect }` | `400 VALIDATION_ERROR`, `403 FORBIDDEN`, `404 NOT_FOUND` |
| POST | `/api/quizzes/:id/delete` | Teacher (author), Admin | — | `200 { redirect }` | `403 FORBIDDEN`, `404 NOT_FOUND` |
| POST | `/api/quizzes/:id/attempt` | Active user | `answers` — map of question id to `"A".."D"` | `200 { attemptId, redirect }` | `400 EMPTY_QUIZ`, `404 NOT_FOUND` |

Notes:

- In `GET /api/quizzes/:id`, `correct_option` is only included for the quiz's
  author (teacher) or an admin; `canEdit` is `true` in the same cases.

## Attempts

| Method | Path | Who may call | Request | Success | Errors |
| --- | --- | --- | --- | --- | --- |
| GET | `/api/attempts` | Active user | — | `200 { attempts }` | — |
| GET | `/api/attempts/:id/results` | Owner, Admin | — | `200 { quiz, attempt, review }` | `403 FORBIDDEN`, `404 NOT_FOUND` |

## Admin

All routes below require an active user with the `admin` role.

| Method | Path | Who may call | Request | Success | Errors |
| --- | --- | --- | --- | --- | --- |
| GET | `/api/admin/dashboard` | Admin | Query: `tab` = `pending` \| `all` \| `users` (default `pending`) | `200 { currentTab, pendingMaterials, allMaterials, usersList, pendingCount, allMaterialsCount, usersCount }` | `401`, `403` |
| POST | `/api/admin/materials/:id/approve` | Admin | — | `200 { message }` | `404 NOT_FOUND` |
| POST | `/api/admin/materials/:id/reject` | Admin | `rejection_reason` (required) | `200 { message }` | `400 VALIDATION_ERROR`, `404 NOT_FOUND` |
| GET | `/api/admin/materials/:id/edit` | Admin | — | `200 { material, subjects }` | `404 NOT_FOUND` |
| POST | `/api/admin/materials/:id/edit` | Admin | `title`, `subject_id`, `semester`, `topic`, `description` | `200 { message, redirect }` | `400 VALIDATION_ERROR`, `404 NOT_FOUND` |
| POST | `/api/admin/materials/:id/delete` | Admin | — | `200 { message, redirect }` | `404 NOT_FOUND` |
| POST | `/api/admin/users/:id/toggle-status` | Admin | — | `200 { message, isActive }` | `400 VALIDATION_ERROR` (admin account), `404 NOT_FOUND` |

An unmatched `/api` path returns `404 NOT_FOUND` as JSON, never HTML.

## Related documents

- [system-design.md](system-design.md) — architecture and flows.
- [database.md](database.md) — schema behind the responses.
- [testing.md](testing.md) — tests that exercise these endpoints.
