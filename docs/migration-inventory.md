# Migration Inventory - LearnHub

## 1. Routes (Endpoints)

| Method | Path | Role | Description |
|--------|------|------|-------------|
| GET | `/` | All | Home page |
| GET | `/privacy-policy` | All | Privacy policy page |
| GET | `/terms` | All | Terms of use page |
| GET | `/login` | Guest | Login page |
| POST | `/login` | Guest | Handle login |
| GET | `/register` | Guest | Registration page |
| POST | `/register` | Guest | Handle registration |
| POST | `/logout` | Authenticated | Handle logout |
| GET | `/browse` | Authenticated | Browse materials with filters (semester, subject) |
| GET | `/materials/search` | Authenticated | Search materials by title/topic |
| GET | `/materials/:id` | Authenticated | Material detail page |
| GET | `/materials/:id/view` | Authenticated | View material (inline PDF/Image) |
| GET | `/materials/:id/download` | Authenticated | Download material (attachment) |
| GET | `/upload` | Teacher/Admin | Upload material page |
| POST | `/upload` | Teacher/Admin | Handle material upload (CSRF, validation, magic bytes) |
| GET | `/my-uploads` | Teacher/Admin | View and manage own uploads |
| GET | `/materials/:id/edit` | Teacher/Admin | Edit material page (own or any if admin) |
| POST | `/materials/:id/edit` | Teacher/Admin | Handle material update |
| POST | `/materials/:id/delete` | Teacher/Admin | Handle material deletion |
| GET | `/quizzes` | Authenticated | List all quizzes, my quizzes, and recent attempts |
| GET | `/quizzes/create` | Teacher | Create quiz page |
| POST | `/quizzes/create` | Teacher | Handle quiz creation |
| GET | `/quizzes/:id/edit` | Teacher | Edit quiz page |
| POST | `/quizzes/:id/edit` | Teacher | Handle quiz update |
| POST | `/quizzes/:id/delete` | Teacher | Handle quiz deletion |
| GET | `/quizzes/:id/attempt` | Authenticated | Take a quiz |
| POST | `/quizzes/:id/attempt` | Authenticated | Submit quiz attempt |
| GET | `/quizzes/attempts/:id` | Authenticated | View specific attempt results |
| GET | `/quizzes/my-attempts` | Authenticated | View all own quiz attempts |
| GET | `/admin` | Admin | Admin dashboard (Pending, All Materials, Users) |
| POST | `/admin/materials/:id/approve` | Admin | Approve a pending material |
| POST | `/admin/materials/:id/reject` | Admin | Reject a pending material with reason |
| POST | `/admin/users/:id/toggle-status` | Admin | Activate/Deactivate user account |
| GET | `/api/csrf-token` | Authenticated | **(New)** Endpoint to get CSRF token for React frontend |
| GET | `/api/auth/me` | Authenticated | **(New)** Endpoint to get current user session info |

---

## 2. Pages and UI Components

### Pages
- **Home**: Hero section, Semester grid (1-8), "Why LearnHub" section.
- **Login/Register**: Auth forms with validation errors, role selection (Register), Admin code field (Register).
- **Browse Materials**: Filters (Semester, Subject), search bar, material cards.
- **Material Detail**: Metadata, View/Download buttons, moderation status (for owners/admins).
- **Upload/Edit Material**: Form with file dropzone, subject/semester selection, validation messages.
- **My Uploads**: Table/List of materials uploaded by the user with status badges.
- **Quiz List**: Categorized lists (All, My Quizzes), Recent attempts sidebar.
- **Quiz Attempt**: Question by question or list view with radio options.
- **Quiz Results**: Score summary, correct/wrong answer breakdown.
- **Admin Dashboard**: Tabs for moderation, material management, and user management.
- **Legal**: Privacy Policy and Terms of Use (static text).
- **Errors**: 403 Forbidden, 404 Not Found, 500 Server Error.

### Components (to be converted from EJS Partials)
- **Navbar**: Logo, links (Home, Browse, Quizzes, My Uploads, Admin), User profile dropdown, Logout.
- **Footer**: Branding, contact info, legal links, SDG 4 mention.
- **Breadcrumb**: Navigation path (Home / Subjects / Semester N).
- **MaterialCard**: Card UI for browse/search results.
- **SemesterGrid**: Home page grid of semester boxes.
- **FileDropzone**: Drag-and-drop or click-to-upload area.
- **Alert**: Success/Error flash messages.
- **SubjectFilter**: Dropdown/Select for subject filtering.

---

## 3. Database Schema (MySQL)

### Tables
- **users**: `id`, `name`, `email` (unique), `password_hash`, `role` (enum), `is_active` (boolean), `created_at`, `updated_at`.
- **subjects**: `id`, `code` (unique), `name`, `created_at`.
- **materials**: `id`, `title`, `description`, `subject_id` (FK), `topic`, `semester` (1-8), `file_path`, `original_filename`, `file_size`, `mime_type`, `file_extension`, `material_type` (notes), `content_hash`, `status` (pending, approved, rejected), `rejection_reason`, `uploaded_by` (FK), `reviewed_by` (FK), `reviewed_at`, `created_at`, `updated_at`.
- **quizzes**: `id`, `title`, `subject_id` (FK), `topic`, `semester`, `created_by` (FK), `created_at`, `updated_at`.
- **questions**: `id`, `quiz_id` (FK), `question_text`, `option_a`, `option_b`, `option_c`, `option_d`, `correct_option` (A, B, C, D), `created_at`.
- **attempts**: `id`, `quiz_id` (FK), `user_id` (FK), `score`, `total_questions`, `completed_at`.
- **sessions**: MySQL session store table (handled by `express-mysql-session`).

---

## 4. Middleware and Security

- **Auth Middleware**: `requireActiveUser`, `requireRole(role)`.
- **CSRF Middleware**: Token generation and validation (required for all POST/PUT/DELETE).
- **Upload Middleware**: `multer` configuration, extension validation, magic-byte verification (`verifyFileSignature`), hash computation.
- **Rate Limiting**: `registerLimiter` (25 req/15min), `failedAdminAttempts` (3 req/15min).
- **Security Headers**: `helmet` with strict CSP (to be updated for React).
- **Input Sanitization**: Filenames, descriptions, etc.

---

## 5. Environment Variables

- `PORT`: Server port.
- `NODE_ENV`: development/production.
- `SESSION_SECRET`: Session signing key.
- `SITE_URL`: Canonical site URL.
- `ADMIN_EMAIL`: Initial admin email for seeding.
- `ADMIN_PASSWORD`: Initial admin password for seeding.
- `MAX_FILE_SIZE_MB`: Max upload size (default 500MB).
- `DB_HOST`, `DB_PORT`, `DB_USER`, `DB_PASSWORD`, `DB_NAME`: MySQL connection details.
- `INSTITUTION_NAME`, `DEPARTMENT_NAME`, `DEPARTMENT_SHORT`, `INSTITUTION_CITY`, `CONTACT_EMAIL`, `ALLOWED_EMAIL_DOMAIN`, `ADMIN_REGISTRATION_CODE`: Institutional context.
