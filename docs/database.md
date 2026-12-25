# Database

LearnHub uses a single MySQL 8 database. The engine is InnoDB and the character
set is `utf8mb4` with the `utf8mb4_unicode_ci` collation. The complete schema is
defined in [server/src/db/schema.sql](../server/src/db/schema.sql); everything in
this document is taken from that file.

The application reaches the database through a `mysql2/promise` connection pool
([server/src/db/pool.js](../server/src/db/pool.js)). All application SQL lives in
the repositories and uses parameterized (`?`) queries only. Timestamps are stored
in UTC and read back as strings (`timezone: 'Z'`, `dateStrings: true`).

> **Disclaimer:** LearnHub is an independent student academic project. It is not
> an official website, service, or publication of KLE Technological University.

## 1. Entity relationship diagram

```mermaid
erDiagram
    users ||--o{ materials : uploads
    users |o--o{ materials : reviews
    subjects ||--o{ materials : classifies
    users ||--o{ quizzes : authors
    subjects ||--o{ quizzes : classifies
    quizzes ||--o{ questions : contains
    quizzes ||--o{ attempts : attempted_in
    users ||--o{ attempts : takes

    users {
        int id PK
        varchar name
        varchar email
        varchar password_hash
        enum role
        tinyint is_active
        datetime created_at
        datetime updated_at
    }
    subjects {
        int id PK
        varchar code
        varchar name
        datetime created_at
    }
    materials {
        int id PK
        varchar title
        text description
        int subject_id FK
        varchar topic
        tinyint semester
        varchar file_path
        varchar original_filename
        bigint file_size
        varchar mime_type
        varchar file_extension
        varchar material_type
        char content_hash
        enum status
        text rejection_reason
        int uploaded_by FK
        int reviewed_by FK
        datetime reviewed_at
        datetime created_at
        datetime updated_at
    }
    quizzes {
        int id PK
        varchar title
        int subject_id FK
        varchar topic
        tinyint semester
        int created_by FK
        datetime created_at
        datetime updated_at
    }
    questions {
        int id PK
        int quiz_id FK
        text question_text
        text option_a
        text option_b
        text option_c
        text option_d
        enum correct_option
        datetime created_at
    }
    attempts {
        int id PK
        int quiz_id FK
        int user_id FK
        int score
        int total_questions
        datetime completed_at
    }
    sessions {
        varchar sid PK
        longtext sess
        bigint expired
    }
```

Cardinalities:

- A `user` uploads zero or more `materials` (one-to-many, `materials.uploaded_by`).
- A `user` reviews zero or more `materials`; `reviewed_by` is nullable
  (zero-or-one to many, `materials.reviewed_by`).
- A `subject` classifies zero or more `materials` and zero or more `quizzes`.
- A `user` authors zero or more `quizzes` and takes zero or more `attempts`.
- A `quiz` contains zero or more `questions` and zero or more `attempts`.
- `sessions` is standalone.

## 2. Tables

### sessions

Stores `express-session` rows. `expired` is the absolute expiry time in Unix
milliseconds.

| Column | Type | Null | Key | Description |
| --- | --- | --- | --- | --- |
| `sid` | `VARCHAR(255)` | No | PK | Session id |
| `sess` | `LONGTEXT` | No | | Serialized session data |
| `expired` | `BIGINT` | No | Index | Expiry time (Unix milliseconds) |

### users

| Column | Type | Null | Key | Description |
| --- | --- | --- | --- | --- |
| `id` | `INT UNSIGNED` | No | PK, auto-increment | Account id |
| `name` | `VARCHAR(120)` | No | | Display name |
| `email` | `VARCHAR(254)` | No | Unique `uq_users_email`, index `idx_users_email` | Login email (lower-cased) |
| `password_hash` | `VARCHAR(255)` | No | | bcrypt hash (cost 12) |
| `role` | `ENUM('student','teacher','admin')` | No | | Account role |
| `is_active` | `TINYINT(1)` | No | | 1 active, 0 deactivated (default 1) |
| `created_at` | `DATETIME` | No | | Row creation time (default `CURRENT_TIMESTAMP`) |
| `updated_at` | `DATETIME` | No | | Auto-updated on change |

### subjects

| Column | Type | Null | Key | Description |
| --- | --- | --- | --- | --- |
| `id` | `INT UNSIGNED` | No | PK, auto-increment | Subject id |
| `code` | `VARCHAR(40)` | No | Unique `uq_subjects_code` | Subject code |
| `name` | `VARCHAR(160)` | No | | Subject name |
| `created_at` | `DATETIME` | No | | Row creation time |

### materials

| Column | Type | Null | Key | Description |
| --- | --- | --- | --- | --- |
| `id` | `INT UNSIGNED` | No | PK, auto-increment | Material id |
| `title` | `VARCHAR(120)` | No | | Resource title |
| `description` | `TEXT` | Yes | | Optional description |
| `subject_id` | `INT UNSIGNED` | No | FK `fk_materials_subject`, index `idx_materials_subject` | Related subject |
| `topic` | `VARCHAR(100)` | No | | Topic or unit |
| `semester` | `TINYINT` | No | Index `idx_materials_status_sem` | Semester 1 to 8 |
| `file_path` | `VARCHAR(255)` | No | | Stored object key (UUID + extension) |
| `original_filename` | `VARCHAR(255)` | No | | Original upload filename |
| `file_size` | `BIGINT` | No | | File size in bytes |
| `mime_type` | `VARCHAR(120)` | No | | Declared MIME type |
| `file_extension` | `VARCHAR(16)` | No | | File extension |
| `material_type` | `VARCHAR(40)` | No | | Material type (default `notes`) |
| `content_hash` | `CHAR(64)` | Yes | Index `idx_materials_content_hash` | SHA-256 of the file (used by the importer to skip duplicates) |
| `status` | `ENUM('pending','approved','rejected')` | No | Index `idx_materials_status_sem` | Moderation status (default `pending`) |
| `rejection_reason` | `TEXT` | Yes | | Reason set when rejected |
| `uploaded_by` | `INT UNSIGNED` | No | FK `fk_materials_uploader`, index `idx_materials_uploader` | Uploader |
| `reviewed_by` | `INT UNSIGNED` | Yes | FK `fk_materials_reviewer` | Reviewing admin |
| `reviewed_at` | `DATETIME` | Yes | | Review time |
| `created_at` | `DATETIME` | No | | Row creation time |
| `updated_at` | `DATETIME` | No | | Auto-updated on change |

### quizzes

| Column | Type | Null | Key | Description |
| --- | --- | --- | --- | --- |
| `id` | `INT UNSIGNED` | No | PK, auto-increment | Quiz id |
| `title` | `VARCHAR(160)` | No | Unique `uq_quizzes_subject_title` | Quiz title |
| `subject_id` | `INT UNSIGNED` | No | FK `fk_quizzes_subject`, index `idx_quizzes_subject_sem` | Related subject |
| `topic` | `VARCHAR(100)` | No | | Topic or unit |
| `semester` | `TINYINT` | No | Index `idx_quizzes_subject_sem` | Semester 1 to 8 |
| `created_by` | `INT UNSIGNED` | No | FK `fk_quizzes_creator`, index `idx_quizzes_creator` | Author (teacher) |
| `created_at` | `DATETIME` | No | | Row creation time |
| `updated_at` | `DATETIME` | No | | Auto-updated on change |

### questions

| Column | Type | Null | Key | Description |
| --- | --- | --- | --- | --- |
| `id` | `INT UNSIGNED` | No | PK, auto-increment | Question id |
| `quiz_id` | `INT UNSIGNED` | No | FK `fk_questions_quiz`, index `idx_questions_quiz` | Parent quiz |
| `question_text` | `TEXT` | No | | Question text |
| `option_a` | `TEXT` | No | | Option A |
| `option_b` | `TEXT` | No | | Option B |
| `option_c` | `TEXT` | No | | Option C |
| `option_d` | `TEXT` | No | | Option D |
| `correct_option` | `ENUM('A','B','C','D')` | No | | Correct option |
| `created_at` | `DATETIME` | No | | Row creation time |

### attempts

| Column | Type | Null | Key | Description |
| --- | --- | --- | --- | --- |
| `id` | `INT UNSIGNED` | No | PK, auto-increment | Attempt id |
| `quiz_id` | `INT UNSIGNED` | No | FK `fk_attempts_quiz` | Attended quiz |
| `user_id` | `INT UNSIGNED` | No | FK `fk_attempts_user`, index `idx_attempts_user_quiz` | Attending user |
| `score` | `INT` | No | | Number of correct answers |
| `total_questions` | `INT` | No | | Total questions in the quiz |
| `completed_at` | `DATETIME` | No | | Completion time (default `CURRENT_TIMESTAMP`) |

## 3. Indexes and constraints

**Indexes**

- `idx_sessions_expired` on `sessions(expired)`.
- `uq_users_email` (unique) and `idx_users_email` on `users(email)`.
- `uq_subjects_code` (unique) on `subjects(code)`.
- `idx_materials_status_sem` on `materials(status, semester)`.
- `idx_materials_subject` on `materials(subject_id)`.
- `idx_materials_uploader` on `materials(uploaded_by)`.
- `idx_materials_content_hash` on `materials(content_hash)`.
- `uq_quizzes_subject_title` (unique) on `quizzes(subject_id, title)`.
- `idx_quizzes_subject_sem` on `quizzes(subject_id, semester)`.
- `idx_quizzes_creator` on `quizzes(created_by)`.
- `idx_questions_quiz` on `questions(quiz_id)`.
- `idx_attempts_user_quiz` on `attempts(user_id, quiz_id)`.

**Foreign keys**

| Constraint | Column | References | On delete |
| --- | --- | --- | --- |
| `fk_materials_subject` | `materials.subject_id` | `subjects(id)` | `RESTRICT` |
| `fk_materials_uploader` | `materials.uploaded_by` | `users(id)` | `CASCADE` |
| `fk_materials_reviewer` | `materials.reviewed_by` | `users(id)` | `SET NULL` |
| `fk_quizzes_subject` | `quizzes.subject_id` | `subjects(id)` | `RESTRICT` |
| `fk_quizzes_creator` | `quizzes.created_by` | `users(id)` | `CASCADE` |
| `fk_questions_quiz` | `questions.quiz_id` | `quizzes(id)` | `CASCADE` |
| `fk_attempts_quiz` | `attempts.quiz_id` | `quizzes(id)` | `CASCADE` |
| `fk_attempts_user` | `attempts.user_id` | `users(id)` | `CASCADE` |

**Check constraints**

- `chk_users_is_active`: `users.is_active IN (0, 1)`.
- `chk_materials_semester`: `materials.semester BETWEEN 1 AND 8`.
- `chk_quizzes_semester`: `quizzes.semester BETWEEN 1 AND 8`.

**Unique constraints**

- `users.email` must be unique.
- `subjects.code` must be unique.
- `quizzes(subject_id, title)` must be unique — a subject cannot have two quizzes
  with the same title.

## 4. Seed data

`npm run seed` runs [server/src/db/seed.js](../server/src/db/seed.js). It applies
the schema first (idempotent, `CREATE TABLE IF NOT EXISTS`) and then:

- Inserts the starter subject catalog from the `starterSubjects` array
  (36 subjects across semesters 1 to 8, including placeholder electives). The
  insert uses `INSERT ... ON DUPLICATE KEY UPDATE name = VALUES(name)`, so
  re-running refreshes names for existing codes and adds new ones.
- Inserts the initial administrator using `ADMIN_EMAIL` and a bcrypt hash of
  `ADMIN_PASSWORD`. On later runs the existing row is updated in place
  (`name`, `role = 'admin'`, `is_active = 1`) but the password hash is not reset,
  so a password changed in the app is preserved.

The seed never deletes or truncates data. No materials, quizzes, attempts or
fake statistics are seeded. The home-page counts are computed from the database
at request time.

## 5. Regenerating the diagram

The diagram above is hand-written from `schema.sql`. To regenerate it after a
schema change, either:

- Install the standalone Mermaid CLI and run
  `npx -y @mermaid-js/mermaid-cli -i <file>.mmd -o out.svg`, or
- Paste the `erDiagram` block into the Mermaid Live Editor
  (https://mermaid.live) and export it.

Because the diagram is committed as Mermaid text, GitHub renders it directly —
no separate image file is required.
