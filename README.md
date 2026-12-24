# LearnHub - Student Learning Resource Management System
### LearnHub for SoCSE, KLE Technological University

LearnHub is a centralized academic resource management platform built for students and faculty of the School of Computer Science and Engineering (SoCSE) at KLE Technological University, Hubballi, Karnataka. The system provides course notes, previous question papers, and assignments organized by subject and semester (1 to 8), with an administrative moderation workflow for quality assurance and subject-wise self-assessment quizzes.

LearnHub supports United Nations Sustainable Development Goal 4 (Quality Education), specifically targets 4.3, 4.4, and 4.5.

> **Disclaimer:** LearnHub is an independent student academic project developed for a Web Technology Lab review. It is not an official website, service, or publication of KLE Technological University. It does not use official university trademarks or claim endorsement.

---

## Project Context

- **Institution:** KLE Technological University, Vidyanagar, Hubballi, Karnataka 580031, India
- **Department:** School of Computer Science and Engineering (SoCSE)
- **Programme:** Bachelor of Engineering (B.E.) in Computer Science and Engineering
- **Course Name:** Web Technology Lab (Review 1 Project)
- **Student Team Members (4 Person Team):**
  - TODO: Student 1 (Name and USN)
  - TODO: Student 2 (Name and USN)
  - TODO: Student 3 (Name and USN)
  - TODO: Student 4 (Name and USN)
- **Faculty Guide / Course Instructor:**
  - TODO: Faculty Guide Name and Designation
- **SDG 4 Alignment:**
  - **Target 4.3:** Equal access to affordable technical and higher education
  - **Target 4.4:** Substantially increase the number of youth and adults with relevant technical skills
  - **Target 4.5:** Eliminate gender and economic disparities in education through accessible learning resources

---

## Tech Stack

- **Frontend:** React 18 with Vite, React Router (client-side routing), a React Context for auth, and Tailwind CSS 3.4 (Inter and Source Serif 4 fonts). The UI markup and Tailwind tokens are carried over 1:1 from the previous server-rendered templates, so the interface is unchanged.
- **Backend:** Node.js with Express. A JSON API is served under `/api`; responses are `{ data }` on success and `{ error: { code, message, fields } }` on failure. Code is layered: `routes -> controllers -> services -> repositories`.
- **Database:** MySQL 8 (InnoDB, `utf8mb4`) accessed through a `mysql2/promise` connection pool. All SQL lives in `server/src/repositories` and uses parameterized (`?`) queries only.
- **Session Management:** `express-session` with a small MySQL-backed store (`server/src/db/sessionStore.js`). Sessions are `httpOnly`, `sameSite=lax`, and `secure` in production.
- **Authentication:** `bcrypt` password hashing with salt rounds of 12, an allowed email domain check (`ALLOWED_EMAIL_DOMAIN`), and a timing-safe (`crypto.timingSafeEqual`) administrator registration code.
- **CSRF Protection:** A per-session token sent in the `X-CSRF-Token` header on every state-changing request, including multipart uploads.
- **Security:** `helmet` security headers with a strict Content Security Policy tuned for the built React bundle, `express-rate-limit`, `trust proxy` in production, and parameterized SQL.
- **File Uploads:** `multer` stored in a private directory (**`server/uploads/`**, outside any public root), with file extension, MIME, and binary magic-byte verification.

---

## Project Structure

```text
learn_hub/
  client/                       # React (Vite) single-page app
    public/                     # favicon, fonts, images
    src/
      api/                      # fetch wrapper + one module per area
      components/               # Navbar, Footer, Breadcrumb, cards, etc.
      context/                  # AuthContext, ConfigContext
      pages/                    # one page per screen (auth, materials, quizzes, admin, legal)
      styles/                   # input.css (+ base/components/responsive/variables)
      App.jsx, main.jsx
    index.html, tailwind.config.js, postcss.config.js, vite.config.js
  server/                       # Node + Express JSON API
    src/
      config/                   # env loading
      controllers/              # request handlers
      services/                 # business rules
      repositories/             # all SQL (parameterized)
      routes/                   # /api route definitions
      middleware/               # auth, csrf, upload, rateLimit, errorHandler
      db/                       # pool, schema.sql, migrate, seed, sessionStore, import-notes
      app.js, server.js
    tests/                      # API test suite + helpers
    uploads/                    # private uploaded files
  database/                     # MySQL dumps + README (schema-only + full backup, git-ignored)
  notes/                        # source study-notes for the bulk importer
  docs/                         # migration-inventory.md (feature-parity checklist)
  tests/check-forbidden.js      # repository scanner (no gradients/emoji/pills)
  package.json                  # root scripts (dev, build, start, seed, import:notes, test)
```

---

## Database (MySQL)

LearnHub uses a single MySQL 8 database (`DB_NAME`, InnoDB, `utf8mb4`) reached through a `mysql2/promise` connection pool. All SQL is parameterized (`?`) and lives in `server/src/repositories`. There is no file-based database in the project.

**Tables:**

| Table | Purpose |
| --- | --- |
| `users` | Accounts (student / teacher / admin) with bcrypt password hashes |
| `subjects` | The semester 1 to 8 subject catalog |
| `materials` | Uploaded notes / papers / assignments and their moderation status |
| `quizzes` | Self-assessment quizzes per subject and topic |
| `questions` | Questions belonging to a quiz |
| `attempts` | A student's quiz attempt and score |
| `sessions` | express-session rows (MySQL-backed session store) |

**Database files:**

- `server/src/db/pool.js` - MySQL connection pool (reads `DB_*` from `.env`)
- `server/src/db/schema.sql` - all `CREATE TABLE` statements (InnoDB, `utf8mb4`, keys and indexes)
- `server/src/db/migrate.js` - applies `schema.sql` (idempotent)
- `server/src/db/seed.js` - seeds the admin account and the 36 subjects; never deletes data
- `server/src/db/sessionStore.js` - MySQL-backed session store
- `server/src/repositories/` - all SQL queries (parameterized)
- `database/learnhub_schema.sql` - schema-only dump (`mysqldump --no-data`)
- `database/learnhub_full_backup.sql` - full dump with data (git-ignored)
- `database/README.md` - how to create the database and user, migrate, seed and restore

---

## Roles and Access

- **Student:** Register, log in, search, browse, view and download approved materials, and take quizzes (never uploads).
- **Teacher:** All student capabilities, plus upload materials (pending until an admin approves), manage own uploads (edit and delete), and create, edit, and delete own quizzes.
- **Admin:** All teacher capabilities, plus upload with immediate publishing, moderate all submissions (approve or reject with reasons), edit and delete any material, and manage users.

The administrator account is initialized via the seed script using `.env` values and is never self-registered.

---

## Environment Configuration

Copy the example environment configuration to `.env`:

```bash
cp .env.example .env
```

Configuration variables:

```ini
PORT=3000
NODE_ENV=development
SESSION_SECRET=replace_with_a_long_random_secret
SITE_URL=http://localhost:3000
ADMIN_EMAIL=admin@learnhub.edu
ADMIN_PASSWORD=AdminSecurePass2026!
MAX_FILE_SIZE_MB=500

# MySQL Database Configuration
DB_HOST=localhost
DB_PORT=3306
DB_USER=
DB_PASSWORD=
DB_NAME=learnhub

# Institution Context Configuration
INSTITUTION_NAME="KLE Technological University"
DEPARTMENT_NAME="School of Computer Science and Engineering"
DEPARTMENT_SHORT="SoCSE"
INSTITUTION_CITY="Hubballi, Karnataka"
CONTACT_EMAIL=contact@learnhub.edu
ALLOWED_EMAIL_DOMAIN=kletech.ac.in
ADMIN_REGISTRATION_CODE=your_secret_admin_registration_code_here
```

### MySQL Setup

Create the database and a user with privileges on it before running the seed (the app connects directly to `DB_NAME`, it does not create the database itself):

```sql
CREATE DATABASE learnhub CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
CREATE USER 'learnhub'@'localhost' IDENTIFIED BY 'your_password';
GRANT ALL PRIVILEGES ON learnhub.* TO 'learnhub'@'localhost';
FLUSH PRIVILEGES;
```

Then set `DB_USER` / `DB_PASSWORD` in `.env` to that user (or to `root` if you prefer).

> **Note:** MySQL 8 defaults to `caching_sha2_password`. The pool is configured with `allowPublicKeyRetrieval: true` so plain local TCP connections work; use TLS or a socket in production if you disable that.

### Upload Size Configuration
The `MAX_FILE_SIZE_MB` variable defines the maximum file size limit in megabytes (defaults to 500 MB if unspecified).

Key deployment considerations:
- **Server Restart:** The application server must be restarted whenever `MAX_FILE_SIZE_MB` in `.env` is modified.
- **Reverse Proxies and Web Hosts:** Upstream reverse proxies and hosting platforms enforce their own request body size limits that must be configured to match or exceed this threshold. For example, in Nginx, add or update `client_max_body_size 500m;` in the `http` or `server` configuration block.
- **Host Request Limits and Disk Capacity:** Check the hosting provider request size limit and ensure that the persistent disk volume holding the private `server/uploads/` directory has sufficient available space for concurrent large uploads.

### Admin Registration Code Security
The `ADMIN_REGISTRATION_CODE` configuration variable enables secure registration for administrator accounts:
- **Security Requirement:** Must be set to a long, cryptographically random value, kept strictly secret, and never shared publicly.
- **Behavior:** When set, users can register as an Administrator only by entering the exact access code, which is validated using constant-time timing-safe comparisons (`crypto.timingSafeEqual`) to prevent timing side-channel attacks. When the variable is left empty or omitted, the Admin role option is completely hidden from the registration form and the server rejects any registration attempt with `role=admin`.
- **Demo Rotation:** The code must be rotated immediately after lab reviews or demonstrations.

### Institutional Contact Placeholders (TODO)
- **Project Contact:** `contact@example.com` (TODO: Update to project team email address before deployment)
- **Privacy Officer Contact:** `contact@example.com` (TODO: Update to departmental data coordinator)
- **Terms and Administration Contact:** `contact@example.com` (TODO: Update to department chair or project coordinator)

---

## Setup and Run Instructions

### 1. Install Dependencies
Installs the root, `server/`, and `client/` dependencies:
```bash
npm run install:all
```

### 2. Create the MySQL Database
Run the SQL in [MySQL Setup](#mysql-setup) above and point `DB_*` in `.env` at it.

### 3. Initialize Database and Seed Data
```bash
npm run seed
```
This creates every table from `server/src/db/schema.sql` (idempotent), inserts the semester 1 to 8 subject catalog, and seeds the initial administrator account from `.env`. No fake materials, users, or statistics are seeded. The seed is safe to re-run.

### 4. Run in Development
```bash
npm run dev
```
This starts the Express API on `http://localhost:3000` and the Vite dev server on `http://localhost:5173`. Open the Vite URL; the dev server proxies `/api` to Express so cookies and CSRF headers behave exactly as in production.

### 5. Build and Run in Production
```bash
npm run build     # builds the React app into client/dist
NODE_ENV=production npm start
```
In production the Express server serves `client/dist` and falls back to `index.html` for any non-`/api` route, so client-side routing works on refresh and deep links.

---

## Backup and Restore

Back up the database and the uploaded files **together** so a restore is complete. The uploaded files are stored on disk in `server/uploads/` and are not part of the database, so both must be captured.

### 1. Database (mysqldump)
Create a full logical backup of the MySQL database:
```bash
mysqldump -u learnhub -p --default-character-set=utf8mb4 --single-transaction --routines --triggers learnhub > learnhub-backup.sql
```
Restore it (into the same or a fresh `learnhub` database):
```bash
mysql -u learnhub -p learnhub < learnhub-backup.sql
```

> Ready-made dumps also live in `database/`: `learnhub_schema.sql` (schema only) and `learnhub_full_backup.sql` (full backup with data, git-ignored). See `database/README.md` for details.

### 2. Uploaded files (server/uploads/)
Copy the private upload directory alongside the dump:
```bash
# back up
cp -r server/uploads server/uploads-backup

# restore
cp -r server/uploads-backup/. server/uploads/
```
On Windows (PowerShell):
```powershell
Copy-Item -Recurse -Force server\uploads server\uploads-backup
Copy-Item -Recurse -Force server\uploads-backup\* server\uploads\
```

### 3. Keep a copy off the project directory
For a full restore, keep the `learnhub-backup.sql` dump and the `server/uploads/` copy together - a MySQL dump on its own is not a complete backup without the uploaded files.

> **Notes:**
> - `npm run seed` never drops or truncates existing data. It only creates missing tables and inserts missing rows, so it is safe to run before or after any restore.
> - Do not delete the `notes/` source folder or the off-project backup during cleanup; they are useful for re-importing content.

---

## Importing Notes in Bulk

Administrators can bulk-import pre-authored study notes from the `notes/` directory using the manual CLI importer (`server/src/db/import-notes.js`). This command never runs automatically on server startup.

### Folder Layout
Organize source files by semester (`sem1` through `sem8`) and subject code matching the `subjects` table:
```text
notes/
  sem1/ ... sem8/
    <SUBJECT_CODE>/
      01-topic-slug.pdf
```

### Command Usage
Ensure the database is seeded first (`npm run seed`), then import a single semester or all semesters together:
```bash
npm run import:notes -- sem1
npm run import:notes -- sem2
# ... through sem8
```
To scan and import all semester folders under `notes/` in one run:
```bash
npm run import:notes
```

> **Note on Placeholder Subject Lists:** The pre-seeded subjects and curriculum note folders (`sem1` through `sem8`, including placeholder elective tracks) use standard B.E. CSE placeholder codes and titles. Replace them with the official SoCSE curriculum subject list in `server/src/db/seed.js` once finalized.

### Behavior and Idempotency
- Validates file extension, maximum upload size, and binary magic bytes using the shared upload validator (`server/src/middleware/upload.js`).
- Skips unknown subject folders with a warning in the output summary.
- Computes a SHA-256 `content_hash` for each file and skips files already present in `materials`, so re-running never creates duplicate records or files.
- Copies accepted files into `server/uploads/` with UUID filenames and inserts rows as `approved` attributed to `ADMIN_EMAIL`.

### Viewing and Downloading Materials
- **View (`GET /api/materials/:id/view`)**: Opens PDF and image (`jpg`, `jpeg`, `png`) materials inline in a new browser tab (`Content-Disposition: inline`, `X-Content-Type-Options: nosniff`). Non-inline file types (such as `.docx`, `.pptx`, `.mp4`) hide the View button and return `400` if requested directly.
- **Download (`GET /api/materials/:id/download`)**: Saves any allowed material type to the device using a sanitized original filename (`Content-Disposition: attachment`, `X-Content-Type-Options: nosniff`).
- Both routes require an active logged-in user and restrict students to `approved` materials (admins and the uploading teacher can also access pending or rejected submissions). File paths are resolved only from the database and are constrained to stay inside `server/uploads/`.

---

## How to Replace the Subject List

The starter database includes a standard placeholder list of core CSE subjects. When the official SoCSE curriculum subject list is provided:

1. Open `server/src/db/seed.js`.
2. Locate the array `starterSubjects`.
3. Update the array entries with the official subject codes and course titles:
   ```javascript
   const starterSubjects = [
     { code: '23CS301', name: 'Data Structures and Algorithms' },
     { code: '23CS302', name: 'Digital Systems Design' },
     // add official department subjects here
   ];
   ```
4. Re-run the seed script:
   ```bash
   npm run seed
   ```
   The seed script is safe and idempotent. It updates names for existing codes and adds new subjects without deleting materials or corrupting user data.

---

## Custom Domain and Production Deployment Guide

LearnHub uses absolute URLs driven by `SITE_URL` in `.env`. To point a custom domain (e.g., `learnhub.kletech.ac.in` or a custom server domain) to your deployment:

### 1. Update Environment Variables
In your production environment or hosting dashboard, set:
```ini
NODE_ENV=production
SITE_URL=https://learnhub.yourdomain.edu
PORT=3000
SESSION_SECRET=<generate_a_cryptographically_secure_random_string>
DB_HOST=<db_host>
DB_PORT=3306
DB_USER=<db_user>
DB_PASSWORD=<db_password>
DB_NAME=learnhub
ADMIN_EMAIL=<secure_admin_email>
ADMIN_PASSWORD=<secure_admin_password_at_least_8_characters>
```
Build the client before starting: `npm run build`.

### 2. Configure DNS Records
At your domain registrar or DNS management console:
- **For an apex domain:** Add an **A Record** pointing `@` to your server public IPv4 address.
- **For a subdomain:** Add a **CNAME Record** pointing `learnhub` to your platform hostname.

### 3. Setup Reverse Proxy and HTTPS (Nginx)
```nginx
server {
    server_name learnhub.yourdomain.edu;

    location / {
        proxy_pass http://127.0.0.1:3000;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection 'upgrade';
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
        client_max_body_size 500m;
    }
}
```

Issue a free SSL certificate using Let's Encrypt / Certbot:
```bash
sudo certbot --nginx -d learnhub.yourdomain.edu
```

---

## Verification Test Scripts

- `npm test`: Runs the API test suite (`server/tests/run-tests.js`), covering login/sessions, CSRF on multipart uploads, role restrictions, moderation, path-traversal safety, inline vs attachment View, and quiz scoring. Requires a reachable, seeded MySQL database.
- `node tests/check-forbidden.js`: Repository-wide scanner ensuring zero em dashes, zero gradients, zero emoji, zero pill buttons, and zero AI marketing copy across the client and server sources.
#   L e a r n _ H u b  
 #   L e a r n _ H u b  
 