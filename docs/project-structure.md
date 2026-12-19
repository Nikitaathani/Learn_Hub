# LearnHub — Project Structure

LearnHub is a three-tier academic resource management system. The **frontend** is a
single-page app built with **React 18** and bundled by **Vite** (React Router for
navigation, Tailwind for styling) under `client/`. The **backend** is a **Node.js +
Express** JSON API under `server/` that talks to the database only through a
parameterized repository layer. The **database** is **MySQL 8** (InnoDB, `utf8mb4`),
accessed via the `mysql2/promise` connection pool defined in `server/src/db/pool.js`;
the `database/` folder ships the schema dump, a full backup dump and setup/restore
docs. There is no SQLite anywhere in the project.

_Tree below is two levels deep and excludes `node_modules/`. `...` marks a folder
whose contents are the same kind of files shown above it._

```
client/src/
├── App.jsx
├── main.jsx
├── api/
│   ├── admin.js
│   ├── auth.js
│   ├── client.js
│   ├── config.js
│   ├── materials.js
│   └── quizzes.js
├── components/
│   ├── AcceptedFileTypes.jsx
│   ├── Alert.jsx
│   ├── Breadcrumb.jsx
│   ├── EmptyState.jsx
│   ├── Footer.jsx
│   ├── Layout.jsx
│   ├── LoadingState.jsx
│   ├── MaterialCard.jsx
│   ├── Navbar.jsx
│   └── ProtectedRoute.jsx
├── context/
│   ├── AuthContext.jsx
│   └── ConfigContext.jsx
├── hooks/
│   └── useReveal.js
├── pages/
│   ├── Home.jsx
│   ├── NotFound.jsx
│   ├── Forbidden.jsx
│   ├── admin/        (AdminDashboard.jsx)
│   ├── auth/         (Login.jsx, Register.jsx)
│   ├── legal/        (PrivacyPolicy.jsx, Terms.jsx)
│   ├── materials/    (Browse.jsx, EditMaterial.jsx, MaterialDetail.jsx,
│   │                  MyUploads.jsx, Search.jsx, Upload.jsx)
│   └── quizzes/      (AttemptQuiz.jsx, CreateEditQuiz.jsx, MyAttempts.jsx,
│                      QuizResults.jsx, Quizzes.jsx)
└── styles/
    ├── base.css
    ├── components.css
    ├── input.css
    ├── responsive.css
    └── variables.css

server/src/
├── app.js
├── server.js
├── config/
│   └── env.js
├── controllers/
│   ├── adminController.js
│   ├── authController.js
│   ├── materialsController.js
│   ├── pageController.js
│   └── quizController.js
├── db/
│   ├── import-notes.js
│   ├── migrate.js
│   ├── pool.js
│   ├── schema.sql
│   ├── seed.js
│   └── sessionStore.js
├── middleware/
│   ├── auth.js
│   ├── csrf.js
│   ├── errorHandler.js
│   ├── rateLimit.js
│   └── upload.js
├── repositories/
│   ├── attemptsRepository.js
│   ├── materialsRepository.js
│   ├── quizzesRepository.js
│   ├── subjectsRepository.js
│   └── usersRepository.js
├── routes/
│   ├── adminRoutes.js
│   ├── attemptRoutes.js
│   ├── authRoutes.js
│   ├── materialsRoutes.js
│   ├── pageRoutes.js
│   └── quizRoutes.js
└── services/
    ├── authService.js
    ├── materialsService.js
    ├── pageService.js
    └── quizService.js

database/
├── README.md                 (create DB/user, migrate, seed, restore)
├── learnhub_schema.sql       (schema-only dump: --no-data, no passwords/user data)
└── learnhub_full_backup.sql  (full dump with data — git-ignored)
```

_Generated: read-only audit — 2026-12-19._
