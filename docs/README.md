# LearnHub documentation

Index of the project documentation. Every document below is generated from the
real code, schema and configuration in this repository.

| Document | What it covers |
| --- | --- |
| [system-design.md](system-design.md) | Requirements, architecture, layered design, request flow, login and upload/approval/download sequence diagrams, authentication and authorization, file storage, error handling and the main design decisions. |
| [database.md](database.md) | The ER diagram generated from `server/src/db/schema.sql`, a column reference for every table, indexes, constraints, foreign keys and the seed data. |
| [api.md](api.md) | Every JSON API endpoint by area (auth, home, subjects, materials, quizzes, admin) with method, path, role, request and response shapes. |
| [testing.md](testing.md) | The API test suite and the Selenium browser tests: how to run them, what each file checks, and the defects found and fixed during testing. |
| [deployment.md](deployment.md) | Deployment architecture, required environment variables, storage bucket requirements, upload size limit, startup checks and backup/restore. |

## Supporting documents

| Document | What it covers |
| --- | --- |
| [storage-setup.md](storage-setup.md) | Private S3-compatible bucket setup (Backblaze B2) and the manual console checks. |
| [project-structure.md](project-structure.md) | A deeper walkthrough of the repository folder layout. |
| [migration-inventory.md](migration-inventory.md) | A page-by-page/route inventory produced during the migration. |
| [quiz-plan.md](quiz-plan.md) | The plan for authoring the bundled quiz content. |

## Start here

- New to the project: read the root [README.md](../README.md) first.
- Deploying: read [deployment.md](deployment.md).
- Understanding the code: read [system-design.md](system-design.md) and
  [database.md](database.md).
