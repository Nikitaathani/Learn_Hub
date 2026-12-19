const quizRepository = require('../repositories/quizzesRepository');
const subjectsRepository = require('../repositories/subjectsRepository');

/**
 * Normalize the questions array from a request body. Accepts either
 * req.body.questions (JSON) or `questions[i][field]` keys (form-encoded).
 */
function parseQuestionsFromBody(body) {
  if (Array.isArray(body.questions)) {
    return body.questions.filter((q) => q && q.question_text);
  }
  const questionsMap = {};
  for (const [key, val] of Object.entries(body || {})) {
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

/**
 * Validate quiz metadata + questions. Returns { errors, parsedSubjectId, parsedSemester, questions }.
 */
async function validateQuizPayload(body) {
  const { title, subject_id, semester, topic } = body || {};
  const parsedSubjectId = parseInt(subject_id, 10);
  const parsedSemester = parseInt(semester, 10);
  const questions = parseQuestionsFromBody(body);
  const errors = {};

  if (!title || title.trim().length < 3) {
    errors.title = 'Quiz title must be at least 3 characters long.';
  }

  if (isNaN(parsedSubjectId) || !(await subjectsRepository.findById(parsedSubjectId))) {
    errors.subject_id = 'Please select a valid curriculum subject.';
  }

  if (isNaN(parsedSemester) || parsedSemester < 1 || parsedSemester > 8) {
    errors.semester = 'Semester must be between 1 and 8.';
  }

  if (!topic || topic.trim().length < 2) {
    errors.topic = 'Topic or syllabus unit is required.';
  }

  if (questions.length === 0) {
    errors.questions = 'At least one complete question with 4 options is required.';
  }

  return { errors, parsedSubjectId, parsedSemester, questions, title: (title || '').trim(), topic: (topic || '').trim() };
}

/**
 * Score a quiz attempt from a submitted answers map. Pure function, no I/O.
 * answers is either { [questionId]: 'A' } or { [`answers[${id}]`]: 'A' }.
 */
function scoreAttempt(questions, answers = {}) {
  let score = 0;
  for (const q of questions) {
    const chosen = answers[q.id] || answers[`answers[${q.id}]`];
    if (chosen && String(chosen).toUpperCase() === String(q.correct_option).toUpperCase()) {
      score++;
    }
  }
  return score;
}

async function getQuizzesPage(user, filters) {
  const subjectId = filters.subject ? parseInt(filters.subject, 10) : null;
  const semester = filters.semester ? parseInt(filters.semester, 10) : null;

  const quizzes = await quizRepository.list({
    subjectId: subjectId && !isNaN(subjectId) ? subjectId : null,
    semester: semester && !isNaN(semester) && semester >= 1 && semester <= 8 ? semester : null
  });

  const subjects = await subjectsRepository.listAll();

  let myQuizzes = [];
  if (user && user.role === 'teacher') {
    myQuizzes = await quizRepository.listByCreator(user.id);
  }

  const attemptsRepository = require('../repositories/attemptsRepository');
  const recentAttempts = user ? await attemptsRepository.recentByUser(user.id, 5) : [];

  return { quizzes, subjects, myQuizzes, recentAttempts };
}

module.exports = {
  parseQuestionsFromBody,
  validateQuizPayload,
  scoreAttempt,
  getQuizzesPage
};
