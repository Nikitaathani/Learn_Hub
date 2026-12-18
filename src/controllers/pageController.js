const db = require('../db/connection');

function getHome(req, res) {
  // Query all subjects and the count of approved materials from real database records
  const subjects = db.prepare(`
    SELECT s.id, s.code, s.name, COUNT(m.id) AS material_count
    FROM subjects s
    LEFT JOIN materials m ON s.id = m.subject_id AND m.status = 'approved'
    GROUP BY s.id
    ORDER BY s.name ASC
  `).all();

  // Query real database counts for the optional stats strip
  const approvedMaterialsCount = db.prepare("SELECT COUNT(*) AS count FROM materials WHERE status = 'approved'").get().count || 0;
  const subjectsCount = db.prepare("SELECT COUNT(*) AS count FROM subjects").get().count || 0;
  const quizzesCount = db.prepare("SELECT COUNT(*) AS count FROM quizzes").get().count || 0;

  res.render('pages/home', {
    title: 'Home',
    currentPath: '/',
    subjects,
    stats: {
      materials: approvedMaterialsCount,
      subjects: subjectsCount,
      quizzes: quizzesCount
    }
  });
}

function getPrivacyPolicy(req, res) {
  res.render('pages/legal/privacy', {
    title: 'Privacy Policy',
    currentPath: '/privacy-policy'
  });
}

function getTerms(req, res) {
  res.render('pages/legal/terms', {
    title: 'Terms and Conditions',
    currentPath: '/terms'
  });
}

function getNotFound(req, res) {
  res.status(404).render('pages/errors/404', {
    title: 'Page Not Found',
    currentPath: req.originalUrl || req.path
  });
}

module.exports = {
  getHome,
  getPrivacyPolicy,
  getTerms,
  getNotFound
};
