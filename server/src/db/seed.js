const bcrypt = require('bcrypt');
const { pool } = require('./pool');
const { runMigrations } = require('./migrate');
const config = require('../config/env');

// Starter subject catalog (semesters 1 to 8) used to bootstrap a fresh database.
const starterSubjects = [
  // Semester 1 & 2 placeholders
  { code: 'MATH', name: 'Engineering Mathematics' },
  { code: 'MATH2', name: 'Engineering Mathematics II' },
  { code: 'PHYS', name: 'Engineering Physics' },
  { code: 'BEE', name: 'Basic Electrical Engineering' },
  { code: 'COMM', name: 'Technical Communication Skills' },
  // Semester 3 placeholders
  { code: 'DM', name: 'Discrete Mathematics' },
  { code: 'DSA', name: 'Data Structures and Algorithms' },
  { code: 'DDCO', name: 'Digital Design and Computer Organization' },
  { code: 'OOP', name: 'Object Oriented Programming' },
  { code: 'PSTAT', name: 'Probability and Statistics' },
  // Semester 4 placeholders
  { code: 'DAA', name: 'Design and Analysis of Algorithms' },
  { code: 'DBMS', name: 'Database Management Systems' },
  { code: 'OS', name: 'Operating Systems' },
  { code: 'CA', name: 'Computer Architecture' },
  { code: 'TOC', name: 'Theory of Computation' },
  // Semester 5 placeholders
  { code: 'CN', name: 'Computer Networks' },
  { code: 'SE', name: 'Software Engineering' },
  { code: 'CD', name: 'Compiler Design' },
  { code: 'WT', name: 'Web Technology' },
  { code: 'PE1', name: 'Professional Elective 1' },
  // Semester 6 placeholders
  { code: 'AI', name: 'Artificial Intelligence' },
  { code: 'ML', name: 'Machine Learning' },
  { code: 'CC', name: 'Cloud Computing' },
  { code: 'INFOSEC', name: 'Information Security' },
  { code: 'CNS', name: 'Cryptography and Network Security' },
  { code: 'PE2', name: 'Professional Elective 2' },
  // Semester 7 placeholders
  { code: 'BDA', name: 'Big Data Analytics' },
  { code: 'DS', name: 'Distributed Systems' },
  { code: 'DL', name: 'Deep Learning' },
  { code: 'PE3', name: 'Professional Elective 3' },
  { code: 'OE', name: 'Open Elective' },
  // Semester 8 placeholders
  { code: 'PROJ', name: 'Project Work' },
  { code: 'INTSEM', name: 'Internship and Seminar' },
  { code: 'PE4', name: 'Professional Elective 4' },
  { code: 'ETHICS', name: 'Ethics and Professional Practice' },
  // Additional CSE placeholder preserved for compatibility
  { code: 'ES', name: 'Embedded Systems' }
];

async function seed() {
  console.log('Ensuring tables are initialized...');
  await runMigrations();

  console.log('Seeding CSE curriculum subjects for SoCSE, KLE Technological University...');

  // The seed only ever inserts new subjects or refreshes the name of an existing
  // code. It never DELETEs or TRUNCATEs: existing subjects, materials, quizzes,
  // users and uploads are always preserved.
  const subjectSql = `
    INSERT INTO subjects (code, name)
    VALUES (?, ?)
    ON DUPLICATE KEY UPDATE name = VALUES(name)
  `;

  const connection = await pool.getConnection();
  try {
    await connection.beginTransaction();
    for (const sub of starterSubjects) {
      await connection.query(subjectSql, [sub.code, sub.name]);
    }
    await connection.commit();
  } catch (err) {
    await connection.rollback();
    throw err;
  } finally {
    connection.release();
  }
  console.log(`Seeded ${starterSubjects.length} SoCSE CSE subjects.`);

  console.log('Seeding initial administrator account from configuration...');
  const passwordHash = await bcrypt.hash(config.adminPassword, 12);

  // Only create the admin on first run. On later runs (e.g. the one-off import
  // or every restart) the existing account is left untouched, so a password
  // changed in the app is never reset back to ADMIN_PASSWORD.
  await pool.query(
    `INSERT INTO users (name, email, password_hash, role, is_active)
     VALUES (?, ?, ?, 'admin', 1)
     ON DUPLICATE KEY UPDATE
       name = VALUES(name),
       role = 'admin',
       is_active = 1,
       updated_at = CURRENT_TIMESTAMP`,
    ['LearnHub', config.adminEmail, passwordHash]
  );
  console.log(`Admin account initialized for ${config.adminEmail}.`);
  console.log('Database seeding finished without test fixtures or fake statistics.');
}

if (require.main === module) {
  seed()
    .then(async () => {
      console.log('Seed completed successfully.');
      await pool.end();
      process.exit(0);
    })
    .catch(async (err) => {
      console.error('Seed failed:', err);
      await pool.end().catch(() => {});
      process.exit(1);
    });
}

module.exports = { seed, starterSubjects };
