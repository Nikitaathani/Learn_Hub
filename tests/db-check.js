const db = require('../src/db/connection');

console.log('Inspecting SQLite tables and schema...');

const tables = db.prepare("SELECT name FROM sqlite_master WHERE type='table' ORDER BY name;").all();
console.log('Tables found:', tables.map(t => t.name).join(', '));

const expectedTables = ['attempts', 'materials', 'questions', 'quizzes', 'sessions', 'subjects', 'users'];
for (const table of expectedTables) {
  if (!tables.some(t => t.name === table)) {
    throw new Error(`Expected table "${table}" is missing from SQLite database`);
  }
}

const subjectsCount = db.prepare('SELECT count(*) as count FROM subjects').get().count;
console.log(`Subjects seeded count: ${subjectsCount}`);
if (subjectsCount !== 36) {
  throw new Error(`Expected 36 SoCSE starter subjects, found ${subjectsCount}`);
}

const admin = db.prepare("SELECT email, role, is_active FROM users WHERE role = 'admin'").get();
console.log('Admin account found:', admin);
if (!admin || admin.email !== 'admin@learnhub.edu' || admin.is_active !== 1) {
  throw new Error('Admin account is missing or misconfigured');
}

const fakeMaterialsCount = db.prepare('SELECT count(*) as count FROM materials').get().count;
const nonAdminUsersCount = db.prepare("SELECT count(*) as count FROM users WHERE role != 'admin'").get().count;
console.log(`Materials count: ${fakeMaterialsCount}, Non-admin users count: ${nonAdminUsersCount}`);

console.log('Database integrity check PASSED successfully!');
