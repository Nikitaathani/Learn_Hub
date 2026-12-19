# Database (MySQL)

LearnHub stores all of its data in a single MySQL 8 database named `learnhub`
(InnoDB, `utf8mb4`). There is no file-based database in the project.

## Files in this folder

| File | Purpose |
| --- | --- |
| `learnhub_schema.sql` | Schema-only dump (`mysqldump --no-data`): every `CREATE TABLE`, index and key. No rows and no passwords. Use it to create an empty, ready-to-seed database. |
| `learnhub_full_backup.sql` | Full logical dump with data (users, materials, quizzes, attempts, and so on). **Contains user data and bcrypt password hashes** - it is git-ignored and must be kept private. |

## Tables

- `users` - accounts (student / teacher / admin) with bcrypt password hashes
- `subjects` - the semester 1 to 8 subject catalog
- `materials` - uploaded notes / question papers / assignments and their moderation status
- `quizzes` - self-assessment quizzes per subject and topic
- `questions` - questions belonging to a quiz
- `attempts` - a student's quiz attempt and score
- `sessions` - express-session rows (MySQL-backed session store)

## 1. Create the database

```sql
CREATE DATABASE learnhub CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
```

The app connects directly to `DB_NAME`; it does not create the database itself.

## 2. Create the application user (placeholders only)

Replace `your_password` with a strong value, then set `DB_USER` / `DB_PASSWORD`
in `.env` to match:

```sql
CREATE USER 'learnhub'@'localhost' IDENTIFIED BY 'your_password';
GRANT ALL PRIVILEGES ON learnhub.* TO 'learnhub'@'localhost';
FLUSH PRIVILEGES;
```

## 3. Create the schema and seed

Either apply the schema dump directly:

```bash
mysql -u learnhub -p learnhub < database/learnhub_schema.sql
```

or let the app create the tables (idempotent):

```bash
npm run seed
```

`npm run seed` runs `server/src/db/migrate.js` (which applies
`server/src/db/schema.sql`) and then inserts the 36-subject catalog and the admin
account from `.env`. It never drops or truncates existing data.

## 4. Restore from a dump

Restore a full backup into the `learnhub` database:

```bash
mysql -u learnhub -p learnhub < database/learnhub_full_backup.sql
```

Uploaded files live on disk in `server/uploads/`, not in the database, so restore
that folder alongside the dump (see the main `README.md`).

## 5. Regenerate the dumps

The dumps are produced with `mysqldump` (it reads `DB_*` from `.env`; the password is
supplied through the `MYSQL_PWD` environment variable and is never printed):

```bash
# schema only
mysqldump --no-data --routines --triggers --result-file=database/learnhub_schema.sql learnhub

# full backup with data
mysqldump --single-transaction --routines --triggers --result-file=database/learnhub_full_backup.sql learnhub
```
