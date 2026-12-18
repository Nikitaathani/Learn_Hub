const bcrypt = require('bcrypt');
const db = require('./connection');
const config = require('../config/env');
const { runMigrations } = require('./migrations');

async function seed() {
  console.log('Ensuring tables are initialized...');
  runMigrations();

  console.log('Seeding CSE curriculum subjects for SoCSE, KLE Technological University...');

  // TODO: Replace with the official SoCSE subject list.
  // Placeholder list of core Computer Science and Engineering subjects (B.E. Programme).
  // Semester 1 starter notes in notes/sem1/ reference MATH, DDCO, and OOP.
  // Semester 2 placeholder subjects in notes/sem2/ reference MATH2, PHYS, DSA, BEE, and COMM.
  // Semesters 3 to 8 placeholder subjects use standard B.E. CSE subjects below alongside existing codes;
  // update these codes, names, and notes/<semN>/<CODE>/ folders when replacing with the official SoCSE curriculum.
  // Standard abbreviations are used to avoid inventing official university course codes.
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

  // Safely clean up unreferenced legacy starter subjects before inserting SoCSE subjects
  db.prepare(`
    DELETE FROM subjects
    WHERE id NOT IN (SELECT DISTINCT subject_id FROM materials)
      AND id NOT IN (SELECT DISTINCT subject_id FROM quizzes)
  `).run();

  const insertSubject = db.prepare(`
    INSERT INTO subjects (code, name)
    VALUES (?, ?)
    ON CONFLICT(code) DO UPDATE SET name = excluded.name
  `);

  const insertSubjectsTx = db.transaction((subjects) => {
    for (const sub of subjects) {
      insertSubject.run(sub.code, sub.name);
    }
  });

  insertSubjectsTx(starterSubjects);
  console.log(`Seeded ${starterSubjects.length} SoCSE CSE subjects.`);

  console.log('Seeding initial administrator account from configuration...');
  const saltRounds = 12;
  const passwordHash = await bcrypt.hash(config.adminPassword, saltRounds);

  const insertOrUpdateAdmin = db.prepare(`
    INSERT INTO users (name, email, password_hash, role, is_active)
    VALUES (?, ?, ?, 'admin', 1)
    ON CONFLICT(email) DO UPDATE SET
      password_hash = excluded.password_hash,
      role = 'admin',
      is_active = 1,
      updated_at = datetime('now')
  `);

  insertOrUpdateAdmin.run('System Administrator', config.adminEmail, passwordHash);
  console.log(`Admin account initialized for ${config.adminEmail}.`);
  console.log('Database seeding finished without test fixtures or fake statistics.');
}

if (require.main === module) {
  seed()
    .then(() => {
      console.log('Seed completed successfully.');
      process.exit(0);
    })
    .catch((err) => {
      console.error('Seed failed:', err);
      process.exit(1);
    });
}

module.exports = { seed };
