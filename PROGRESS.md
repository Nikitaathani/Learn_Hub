# LearnHub Rebuild Progress

## Step 1: Learn the existing project (Done)
- [x] Read package.json, .env, src/server.js, etc.
- [x] Write docs/migration-inventory.md
- [x] Commit to git branch `react-version`

## Step 2: Project structure (In Progress)
- [ ] Create `client/` (Vite + React)
- [ ] Create `server/` structure
- [ ] Root `package.json` scripts

## Step 3: Database: MySQL
- [ ] Convert SQLite schema to MySQL (`server/src/db/schema.sql`)
- [ ] Write seed runner (`npm run seed`)
- [ ] Write SQLite to MySQL migration script
- [ ] Update `.env.example`

## Step 4: Backend API (Node + Express)
- [ ] Convert routes to JSON API
- [ ] Implement Auth (JWT/Sessions)
- [ ] CSRF protection for API
- [ ] Roles and Permissions
- [ ] Materials & Quizzes API
- [ ] Port notes import script

## Step 5: Frontend (React)
- [ ] React Router setup
- [ ] AuthContext
- [ ] Page components (Home, Login, Browse, etc.)
- [ ] Shared components (Navbar, Footer, etc.)
- [ ] Tailwind setup for React

## Step 6: Connect and serve
- [ ] Vite proxy configuration
- [ ] Production build and serve setup

## Step 7: Tests
- [ ] Update existing tests
- [ ] Add new API tests

## Step 8: Run and verify
- [ ] Final parity check

## Step 9: Clean up and docs
- [ ] Remove old EJS/SQLite code
- [ ] Update README.md
