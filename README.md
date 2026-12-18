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

- **Frontend:** Plain HTML, CSS, and vanilla JavaScript (no React, no frontend frameworks, no CSS frameworks)
- **Templating:** EJS (server-rendered templates with default output escaping)
- **Backend:** Node.js with Express
- **Database:** SQLite via `better-sqlite3` with Write-Ahead Logging (WAL) and foreign keys enabled
- **Session Management:** `express-session` with SQLite-backed persistent session store
- **Authentication:** `bcrypt` password hashing with salt rounds of 12
- **CSRF Protection:** Cryptographically random session tokens verified on all state-changing forms
- **Security:** `helmet` security headers, strict Content Security Policy, rate limiting, and parameterized SQL queries
- **File Uploads:** `multer` stored in a private directory outside the public root, with file extension and binary magic-byte verification

---

## Roles and Access

- **Student:** Register, log in, search, browse, view and download approved materials, and take quizzes.
- **Teacher:** All student capabilities, plus upload materials (pending until an admin approves), manage own uploads (edit and delete), and create, edit, and delete own quizzes.
- **Admin:** All teacher capabilities, plus upload with immediate publishing, moderate all submissions (approve or reject with reasons), edit and delete any material, and manage users.

The administrator account is initialized via the seed script using `.env` values and is never self-registered.

---

## Environment Configuration

Copy the example environment configuration to `.env`:

```bash
cp .env.example .env
```

Default configuration variables:

```ini
PORT=3000
NODE_ENV=development
SESSION_SECRET=learnhub_super_secret_session_key_replace_in_production_8732
SITE_URL=http://localhost:3000
ADMIN_EMAIL=admin@learnhub.edu
ADMIN_PASSWORD=AdminSecurePass2026!
MAX_FILE_SIZE_MB=500

# Institution Context Configuration
INSTITUTION_NAME="KLE Technological University"
DEPARTMENT_NAME="School of Computer Science and Engineering"
DEPARTMENT_SHORT="SoCSE"
INSTITUTION_CITY="Hubballi, Karnataka"
CONTACT_EMAIL=contact@learnhub.edu
ALLOWED_EMAIL_DOMAIN=
ADMIN_REGISTRATION_CODE=your_secret_admin_registration_code_here
```

### Upload Size Configuration
The `MAX_FILE_SIZE_MB` variable defines the maximum file size limit in megabytes (defaults to 500 MB if unspecified).

Key deployment considerations:
- **Server Restart:** The application server must be restarted whenever `MAX_FILE_SIZE_MB` in `.env` is modified.
- **Reverse Proxies and Web Hosts:** Upstream reverse proxies and hosting platforms enforce their own request body size limits that must be configured to match or exceed this threshold. For example, in Nginx, add or update `client_max_body_size 500m;` in the `http` or `server` configuration block.
- **Host Request Limits and Disk Capacity:** Check the hosting provider request size limit and ensure that the persistent disk volume holding the private `uploads/` directory has sufficient available space for concurrent large uploads.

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
```bash
npm install
```

### 2. Initialize Database and Seed Data
Run the database migrations and seed script:
```bash
npm run seed
```
This initializes the SQLite schema (`database.sqlite`), creates 18 core undergraduate SoCSE CSE courses across semesters 1 to 8, and seeds the initial administrator account from `.env`. No fake materials, users, or statistics are seeded.

### 3. Start the Server
Development or standard run:
```bash
npm start
```
The application will be accessible at the address configured in `SITE_URL` (by default `http://localhost:3000`).

---

## Importing Notes in Bulk

Administrators can bulk-import pre-authored study notes from the `notes/` directory using the manual CLI importer (`src/db/import-notes.js`). This command never runs automatically on server startup.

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
npm run import:notes -- sem3
npm run import:notes -- sem4
npm run import:notes -- sem5
npm run import:notes -- sem6
npm run import:notes -- sem7
npm run import:notes -- sem8
```
To scan and import all semester folders under `notes/` in one run:
```bash
npm run import:notes
```

> **Note on Placeholder Subject Lists:** The pre-seeded subjects and curriculum note folders (`sem1` through `sem8`, including placeholder elective tracks) use standard B.E. CSE placeholder codes and titles. Replace them with the official SoCSE curriculum subject list in `src/db/seed.js` once finalized.

### Behavior and Idempotency
- Validates file extension, maximum upload size, and binary magic bytes using the shared upload validator (`src/middleware/upload.js`).
- Skips unknown subject folders with a warning in the output summary.
- Computes a SHA-256 `content_hash` for each file and skips files already present in `materials`, so re-running never creates duplicate records or files.
- Copies accepted files into `uploads/` with UUID filenames and inserts rows as `approved` attributed to `ADMIN_EMAIL`.

### Viewing and Downloading Materials
- **View (`GET /materials/:id/view`)**: Opens PDF and image (`jpg`, `jpeg`, `png`) materials inline in a new browser tab (`Content-Disposition: inline`, `X-Content-Type-Options: nosniff`). Non-inline file types (such as `.docx`, `.pptx`, `.mp4`) hide the View button and return `400` if requested directly.
- **Download (`GET /materials/:id/download`)**: Saves any allowed material type to the device using a sanitized original filename (`Content-Disposition: attachment`, `X-Content-Type-Options: nosniff`).
- Both routes require an active logged-in user and restrict students to `approved` materials (admins and the uploading teacher can also access pending or rejected submissions).

---

## How to Replace the Subject List

The starter database includes a standard placeholder list of core CSE subjects. When the official SoCSE curriculum subject list is provided:

1. Open `src/db/seed.js`.
2. Locate the array `starterSubjects` under the comment `// TODO: Replace with the official SoCSE subject list`.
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

LearnHub uses dynamic canonical tags, Open Graph meta tags, and absolute URLs driven by `SITE_URL` in `.env`. To point a custom domain (e.g., `learnhub.kletech.ac.in` or a custom server domain) to your deployment:

### 1. Update Environment Variables
In your production environment or hosting dashboard, set:
```ini
NODE_ENV=production
SITE_URL=https://learnhub.yourdomain.edu
PORT=3000
SESSION_SECRET=<generate_a_cryptographically_secure_random_string>
ADMIN_EMAIL=<secure_admin_email>
ADMIN_PASSWORD=<secure_admin_password_at_least_8_characters>
```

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
        client_max_body_size 30M;
    }
}
```

Issue a free SSL certificate using Let's Encrypt / Certbot:
```bash
sudo certbot --nginx -d learnhub.yourdomain.edu
```

---

## Verification Test Scripts

- `node tests/phase1-unit.js`: In-process route verification for home, legal, 404, and headers
- `node tests/db-check.js`: SQLite schema, foreign keys, table indexes, and seed integrity check
- `node tests/check-forbidden.js`: Repository-wide scanner ensuring zero em dashes, zero gradients, zero emoji, zero pill buttons, and zero AI marketing copy
