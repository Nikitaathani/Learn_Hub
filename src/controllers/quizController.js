const db = require('../db/connection');
const { validateCsrfToken } = require('../middleware/csrf');

function parseQuestionsFromBody(body) {
  if (Array.isArray(body.questions)) {
    return body.questions.filter((q) => q && q.question_text);
  }
  const questionsMap = {};
  for (const [key, val] of Object.entries(body)) {
    const match = key.match(/^questions\[(\d+)\]\[(\w+)\]$/);
    if (match) {
      const idx = match[1];
      const field = match[2];
      if (!questionsMap[idx]) questionsMap[idx] = {};
      questionsMap[idx][field] = typeof val === 'string' ? val.trim() : val;
    }
  }
  return Object.keys(questionsMap)
    .sort((a, b) => parseInt(a, 10) - parseInt(b, 10))
    .map((k) => questionsMap[k])
    .filter((q) => q && q.question_text);
}

// GET /quizzes
function getQuizzes(req, res) {
  // Guests are redirected to login and returned after login
  if (!req.session || !req.session.user) {
    return res.redirect('/login?next=/quizzes');
  }

  const user = req.session.user;
  const selectedSubject = req.query.subject ? parseInt(req.query.subject, 10) : null;
  const selectedSemester = req.query.semester ? parseInt(req.query.semester, 10) : null;

  // Retrieve subject options for filter
  const subjects = db.prepare('SELECT id, code, name FROM subjects ORDER BY name ASC').all();

  // Query quizzes matching filter criteria
  let query = `
    SELECT q.id, q.title, q.topic, q.semester, q.created_at, q.created_by,
           s.name AS subject_name, s.code AS subject_code,
           u.name AS creator_name,
           (SELECT COUNT(*) FROM questions WHERE quiz_id = q.id) AS question_count
    FROM quizzes q
    JOIN subjects s ON q.subject_id = s.id
    JOIN users u ON q.created_by = u.id
    WHERE 1=1
  `;
  const params = [];

  if (selectedSubject && !isNaN(selectedSubject)) {
    query += ' AND q.subject_id = ?';
    params.push(selectedSubject);
  }

  if (selectedSemester && !isNaN(selectedSemester) && selectedSemester >= 1 && selectedSemester <= 8) {
    query += ' AND q.semester = ?';
    params.push(selectedSemester);
  }

  query += ' ORDER BY q.created_at DESC';
  const quizzes = db.prepare(query).all(...params);

  // If user is a teacher, get their authored quizzes for the "My quizzes" strip
  let myQuizzes = [];
  if (user.role === 'teacher') {
    myQuizzes = db.prepare(`
      SELECT q.id, q.title, q.topic, q.semester, q.created_at,
             s.name AS subject_name, s.code AS subject_code,
             (SELECT COUNT(*) FROM questions WHERE quiz_id = q.id) AS question_count
      FROM quizzes q
      JOIN subjects s ON q.subject_id = s.id
      WHERE q.created_by = ?
      ORDER BY q.created_at DESC
    `).all(user.id);
  }

  // Get recent attempts for the logged-in user
  const recentAttempts = db.prepare(`
    SELECT a.id, a.quiz_id, a.score, a.total_questions, a.completed_at,
           q.title AS quiz_title, q.topic AS quiz_topic,
           s.name AS subject_name
    FROM attempts a
    JOIN quizzes q ON a.quiz_id = q.id
    JOIN subjects s ON q.subject_id = s.id
    WHERE a.user_id = ?
    ORDER BY a.completed_at DESC
    LIMIT 5
  `).all(user.id);

  res.render('pages/quizzes/list', {
    title: 'Academic Quizzes',
    currentPath: '/quizzes',
    quizzes,
    subjects,
    selectedSubject,
    selectedSemester,
    myQuizzes,
    recentAttempts
  });
}

// GET /quizzes/create
function getCreateQuiz(req, res) {
  if (!req.session || !req.session.user) {
    return res.redirect('/login?next=/quizzes/create');
  }
  if (req.session.user.role !== 'teacher') {
    return res.status(403).render('pages/errors/403', {
      title: 'Access Forbidden',
      message: 'Only faculty instructors can author quizzes.'
    });
  }

  const subjects = db.prepare('SELECT id, code, name FROM subjects ORDER BY name ASC').all();
  res.render('pages/quizzes/createEdit', {
    title: 'Create New Quiz',
    currentPath: '/quizzes/create',
    isEdit: false,
    subjects,
    quiz: {},
    error: null
  });
}

// POST /quizzes/create
function postCreateQuiz(req, res) {
  if (!req.session || !req.session.user) {
    return res.redirect('/login?next=/quizzes/create');
  }
  if (req.session.user.role !== 'teacher') {
    return res.status(403).render('pages/errors/403', {
      title: 'Access Forbidden',
      message: 'Only faculty instructors can author quizzes.'
    });
  }

  const subjects = db.prepare('SELECT id, code, name FROM subjects ORDER BY name ASC').all();

  if (!validateCsrfToken(req)) {
    return res.status(403).render('pages/errors/403', {
      title: 'Invalid CSRF Token',
      message: 'The form submission was rejected because the CSRF token was invalid or expired.'
    });
  }

  const { title, subject_id, semester, topic } = req.body;
  const parsedSubjectId = parseInt(subject_id, 10);
  const parsedSemester = parseInt(semester, 10);
  const questions = parseQuestionsFromBody(req.body);

  if (!title || title.trim().length < 3) {
    return res.status(400).render('pages/quizzes/createEdit', {
      title: 'Create New Quiz',
      currentPath: '/quizzes/create',
      isEdit: false,
      subjects,
      quiz: { title, subject_id, semester, topic },
      error: 'Quiz title must be at least 3 characters long.'
    });
  }

  if (isNaN(parsedSubjectId) || !db.prepare('SELECT id FROM subjects WHERE id = ?').get(parsedSubjectId)) {
    return res.status(400).render('pages/quizzes/createEdit', {
      title: 'Create New Quiz',
      currentPath: '/quizzes/create',
      isEdit: false,
      subjects,
      quiz: { title, subject_id, semester, topic },
      error: 'Please select a valid curriculum subject.'
    });
  }

  if (isNaN(parsedSemester) || parsedSemester < 1 || parsedSemester > 8) {
    return res.status(400).render('pages/quizzes/createEdit', {
      title: 'Create New Quiz',
      currentPath: '/quizzes/create',
      isEdit: false,
      subjects,
      quiz: { title, subject_id, semester, topic },
      error: 'Semester must be between 1 and 8.'
    });
  }

  if (!topic || topic.trim().length < 2) {
    return res.status(400).render('pages/quizzes/createEdit', {
      title: 'Create New Quiz',
      currentPath: '/quizzes/create',
      isEdit: false,
      subjects,
      quiz: { title, subject_id, semester, topic },
      error: 'Topic or syllabus unit is required.'
    });
  }

  if (questions.length === 0) {
    return res.status(400).render('pages/quizzes/createEdit', {
      title: 'Create New Quiz',
      currentPath: '/quizzes/create',
      isEdit: false,
      subjects,
      quiz: { title, subject_id, semester, topic },
      error: 'At least one complete question with 4 options is required.'
    });
  }

  // Database transaction to insert quiz and questions
  const createTx = db.transaction(() => {
    const quizStmt = db.prepare(`
      INSERT INTO quizzes (title, subject_id, topic, semester, created_by)
      VALUES (?, ?, ?, ?, ?)
    `);
    const quizResult = quizStmt.run(title.trim(), parsedSubjectId, topic.trim(), parsedSemester, req.session.user.id);
    const quizId = quizResult.lastInsertRowid;

    const qStmt = db.prepare(`
      INSERT INTO questions (quiz_id, question_text, option_a, option_b, option_c, option_d, correct_option)
      VALUES (?, ?, ?, ?, ?, ?, ?)
    `);

    for (const q of questions) {
      const correctOpt = ['A', 'B', 'C', 'D'].includes(q.correct_option) ? q.correct_option : 'A';
      qStmt.run(
        quizId,
        (q.question_text || '').trim(),
        (q.option_a || '').trim(),
        (q.option_b || '').trim(),
        (q.option_c || '').trim(),
        (q.option_d || '').trim(),
        correctOpt
      );
    }

    return quizId;
  });

  try {
    createTx();
    return res.redirect('/quizzes');
  } catch (err) {
    console.error('Error creating quiz:', err);
    return res.status(500).render('pages/quizzes/createEdit', {
      title: 'Create New Quiz',
      currentPath: '/quizzes/create',
      isEdit: false,
      subjects,
      quiz: { title, subject_id, semester, topic },
      error: 'A database error occurred while saving the quiz.'
    });
  }
}

// GET /quizzes/:id/edit
function getEditQuiz(req, res) {
  if (!req.session || !req.session.user) {
    return res.redirect(`/login?next=${encodeURIComponent(req.originalUrl)}`);
  }
  const quizId = parseInt(req.params.id, 10);
  if (isNaN(quizId)) return res.redirect('/quizzes');

  const quiz = db.prepare('SELECT * FROM quizzes WHERE id = ?').get(quizId);
  if (!quiz) {
    return res.status(404).render('pages/errors/404', { title: 'Quiz Not Found', currentPath: req.path });
  }

  if (req.session.user.role !== 'teacher' || req.session.user.id !== quiz.created_by) {
    return res.status(403).render('pages/errors/403', {
      title: 'Access Forbidden',
      message: 'You can only edit quizzes you authored.'
    });
  }

  const subjects = db.prepare('SELECT id, code, name FROM subjects ORDER BY name ASC').all();
  const questions = db.prepare('SELECT * FROM questions WHERE quiz_id = ? ORDER BY id ASC').all(quizId);

  res.render('pages/quizzes/createEdit', {
    title: 'Edit Quiz',
    currentPath: '/quizzes',
    isEdit: true,
    subjects,
    quiz,
    questions,
    error: null
  });
}

// POST /quizzes/:id/edit
function postEditQuiz(req, res) {
  if (!req.session || !req.session.user) {
    return res.redirect('/login?next=/quizzes');
  }
  const quizId = parseInt(req.params.id, 10);
  if (isNaN(quizId)) return res.redirect('/quizzes');

  const quiz = db.prepare('SELECT * FROM quizzes WHERE id = ?').get(quizId);
  if (!quiz) return res.redirect('/quizzes');

  if (req.session.user.role !== 'teacher' || req.session.user.id !== quiz.created_by) {
    return res.status(403).render('pages/errors/403', {
      title: 'Access Forbidden',
      message: 'You can only edit quizzes you authored.'
    });
  }

  if (!validateCsrfToken(req)) {
    return res.status(403).render('pages/errors/403', {
      title: 'Invalid CSRF Token',
      message: 'The form submission was rejected because the CSRF token was invalid.'
    });
  }

  const { title, subject_id, semester, topic } = req.body;
  const parsedSubjectId = parseInt(subject_id, 10);
  const parsedSemester = parseInt(semester, 10);
  const questions = parseQuestionsFromBody(req.body);

  const editTx = db.transaction(() => {
    db.prepare(`
      UPDATE quizzes
      SET title = ?, subject_id = ?, topic = ?, semester = ?, updated_at = datetime('now')
      WHERE id = ?
    `).run(title.trim(), parsedSubjectId, topic.trim(), parsedSemester, quizId);

    if (questions.length > 0) {
      db.prepare('DELETE FROM questions WHERE quiz_id = ?').run(quizId);
      const qStmt = db.prepare(`
        INSERT INTO questions (quiz_id, question_text, option_a, option_b, option_c, option_d, correct_option)
        VALUES (?, ?, ?, ?, ?, ?, ?)
      `);
      for (const q of questions) {
        const correctOpt = ['A', 'B', 'C', 'D'].includes(q.correct_option) ? q.correct_option : 'A';
        qStmt.run(
          quizId,
          (q.question_text || '').trim(),
          (q.option_a || '').trim(),
          (q.option_b || '').trim(),
          (q.option_c || '').trim(),
          (q.option_d || '').trim(),
          correctOpt
        );
      }
    }
  });

  try {
    editTx();
    res.redirect('/quizzes');
  } catch (err) {
    console.error('Error updating quiz:', err);
    res.redirect('/quizzes');
  }
}

// POST /quizzes/:id/delete
function postDeleteQuiz(req, res) {
  if (!req.session || !req.session.user) {
    return res.redirect('/login?next=/quizzes');
  }
  const quizId = parseInt(req.params.id, 10);
  if (isNaN(quizId)) return res.redirect('/quizzes');

  const quiz = db.prepare('SELECT * FROM quizzes WHERE id = ?').get(quizId);
  if (!quiz) return res.redirect('/quizzes');

  if (req.session.user.role !== 'admin' && (req.session.user.role !== 'teacher' || req.session.user.id !== quiz.created_by)) {
    return res.status(403).render('pages/errors/403', {
      title: 'Access Forbidden',
      message: 'You can only delete quizzes you authored.'
    });
  }

  if (!validateCsrfToken(req)) {
    return res.status(403).render('pages/errors/403', {
      title: 'Invalid CSRF Token',
      message: 'The delete request was rejected because the CSRF token was invalid.'
    });
  }

  db.prepare('DELETE FROM quizzes WHERE id = ?').run(quizId);
  res.redirect('/quizzes');
}

// GET /quizzes/:id/attempt
function getAttemptQuiz(req, res) {
  if (!req.session || !req.session.user) {
    return res.redirect(`/login?next=${encodeURIComponent(req.originalUrl)}`);
  }
  const quizId = parseInt(req.params.id, 10);
  if (isNaN(quizId)) return res.redirect('/quizzes');

  const quiz = db.prepare(`
    SELECT q.*, s.name AS subject_name, s.code AS subject_code
    FROM quizzes q
    JOIN subjects s ON q.subject_id = s.id
    WHERE q.id = ?
  `).get(quizId);

  if (!quiz) {
    return res.status(404).render('pages/errors/404', { title: 'Quiz Not Found', currentPath: req.path });
  }

  const questions = db.prepare(`
    SELECT id, quiz_id, question_text, option_a, option_b, option_c, option_d
    FROM questions
    WHERE quiz_id = ?
    ORDER BY id ASC
  `).all(quizId);

  if (questions.length === 0) {
    return res.redirect('/quizzes');
  }

  res.render('pages/quizzes/attempt', {
    title: `Attempt: ${quiz.title}`,
    currentPath: '/quizzes',
    quiz,
    questions
  });
}

// POST /quizzes/:id/attempt
function postAttemptQuiz(req, res) {
  if (!req.session || !req.session.user) {
    return res.redirect('/login?next=/quizzes');
  }
  const quizId = parseInt(req.params.id, 10);
  if (isNaN(quizId)) return res.redirect('/quizzes');

  if (!validateCsrfToken(req)) {
    return res.status(403).render('pages/errors/403', {
      title: 'Invalid CSRF Token',
      message: 'The submission was rejected because the CSRF token was invalid or expired.'
    });
  }

  const questions = db.prepare('SELECT id, correct_option FROM questions WHERE quiz_id = ?').all(quizId);
  if (questions.length === 0) return res.redirect('/quizzes');

  let score = 0;
  for (const q of questions) {
    const chosen = (req.body.answers && req.body.answers[q.id]) || req.body[`answers[${q.id}]`];
    if (chosen && chosen.toUpperCase() === q.correct_option.toUpperCase()) {
      score++;
    }
  }

  const insertStmt = db.prepare(`
    INSERT INTO attempts (quiz_id, user_id, score, total_questions)
    VALUES (?, ?, ?, ?)
  `);
  const result = insertStmt.run(quizId, req.session.user.id, score, questions.length);

  res.redirect(`/quizzes/attempt/${result.lastInsertRowid}/results`);
}

// GET /quizzes/attempt/:attemptId/results
function getAttemptResults(req, res) {
  if (!req.session || !req.session.user) {
    return res.redirect('/login?next=/quizzes');
  }
  const attemptId = parseInt(req.params.attemptId, 10);
  if (isNaN(attemptId)) return res.redirect('/quizzes');

  const attempt = db.prepare('SELECT * FROM attempts WHERE id = ?').get(attemptId);
  if (!attempt) {
    return res.status(404).render('pages/errors/404', { title: 'Result Not Found', currentPath: req.path });
  }

  // Authorization: user who took the attempt or admin
  if (attempt.user_id !== req.session.user.id && req.session.user.role !== 'admin') {
    return res.status(403).render('pages/errors/403', {
      title: 'Access Forbidden',
      message: 'You can only view your own assessment results.'
    });
  }

  const quiz = db.prepare(`
    SELECT q.*, s.name AS subject_name, s.code AS subject_code
    FROM quizzes q
    JOIN subjects s ON q.subject_id = s.id
    WHERE q.id = ?
  `).get(attempt.quiz_id);

  const questions = db.prepare('SELECT * FROM questions WHERE quiz_id = ? ORDER BY id ASC').all(attempt.quiz_id);

  // Review breakdown
  const review = questions.map((q) => {
    return {
      question_text: q.question_text,
      correct_option: q.correct_option,
      correct_answer_text: q[`option_${q.correct_option.toLowerCase()}`],
      is_correct: true // high-level indicator
    };
  });

  res.render('pages/quizzes/results', {
    title: `Results: ${quiz ? quiz.title : 'Assessment'}`,
    currentPath: '/quizzes',
    quiz: quiz || { title: 'Assessment' },
    attempt,
    review
  });
}

// GET /my-attempts (and alias /quizzes/history)
function getMyAttempts(req, res) {
  if (!req.session || !req.session.user) {
    return res.redirect('/login?next=/my-attempts');
  }

  const attempts = db.prepare(`
    SELECT a.id, a.quiz_id, a.score, a.total_questions, a.completed_at,
           q.title AS quiz_title, q.topic AS quiz_topic, q.semester,
           s.name AS subject_name, s.code AS subject_code
    FROM attempts a
    JOIN quizzes q ON a.quiz_id = q.id
    JOIN subjects s ON q.subject_id = s.id
    WHERE a.user_id = ?
    ORDER BY a.completed_at DESC
  `).all(req.session.user.id);

  res.render('pages/quizzes/attemptsList', {
    title: 'My Quiz Attempts',
    currentPath: '/quizzes/history',
    attempts
  });
}

module.exports = {
  getQuizzes,
  getCreateQuiz,
  postCreateQuiz,
  getEditQuiz,
  postEditQuiz,
  postDeleteQuiz,
  getAttemptQuiz,
  postAttemptQuiz,
  getAttemptResults,
  getMyAttempts
};
