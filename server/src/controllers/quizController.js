const quizRepository = require('../repositories/quizzesRepository');
const attemptsRepository = require('../repositories/attemptsRepository');
const quizService = require('../services/quizService');

/**
 * GET /api/quizzes
 */
async function listQuizzes(req, res, next) {
  try {
    const data = await quizService.getQuizzesPage(req.session.user, req.query);
    res.json({ data });
  } catch (err) {
    next(err);
  }
}

/**
 * GET /api/quizzes/:id
 * Returns quiz metadata + questions. correct_option is only included for the
 * quiz author (teacher) or an admin so students cannot read the answer key.
 */
async function getQuiz(req, res, next) {
  try {
    const id = parseInt(req.params.id, 10);
    if (isNaN(id)) {
      return res.status(404).json({ error: { code: 'NOT_FOUND', message: 'Quiz not found.' } });
    }

    const quiz = await quizRepository.findDetailById(id);
    if (!quiz) {
      return res.status(404).json({ error: { code: 'NOT_FOUND', message: 'Quiz not found.' } });
    }

    const user = req.session.user;
    const canSeeAnswers = user.role === 'admin' || (user.role === 'teacher' && user.id === quiz.created_by);

    const questions = canSeeAnswers
      ? await quizRepository.listQuestions(id)
      : await quizRepository.listQuestionsForAttempt(id);

    res.json({ data: { quiz, questions, canEdit: canSeeAnswers } });
  } catch (err) {
    next(err);
  }
}

/**
 * POST /api/quizzes  (teacher only)
 */
async function createQuiz(req, res, next) {
  try {
    const payload = await quizService.validateQuizPayload(req.body);
    if (Object.keys(payload.errors).length > 0) {
      return res.status(400).json({
        error: { code: 'VALIDATION_ERROR', message: Object.values(payload.errors)[0], fields: payload.errors }
      });
    }

    const id = await quizRepository.create({
      title: payload.title,
      subjectId: payload.parsedSubjectId,
      topic: payload.topic,
      semester: payload.parsedSemester,
      createdBy: req.session.user.id,
      questions: payload.questions
    });

    res.status(201).json({ data: { id, redirect: '/quizzes' } });
  } catch (err) {
    next(err);
  }
}

/**
 * POST /api/quizzes/:id/edit  (author only)
 */
async function updateQuiz(req, res, next) {
  try {
    const id = parseInt(req.params.id, 10);
    if (isNaN(id)) {
      return res.status(404).json({ error: { code: 'NOT_FOUND', message: 'Quiz not found.' } });
    }

    const quiz = await quizRepository.findById(id);
    if (!quiz) {
      return res.status(404).json({ error: { code: 'NOT_FOUND', message: 'Quiz not found.' } });
    }

    const user = req.session.user;
    if (user.role !== 'teacher' || user.id !== quiz.created_by) {
      return res.status(403).json({ error: { code: 'FORBIDDEN', message: 'You can only edit quizzes you authored.' } });
    }

    const payload = await quizService.validateQuizPayload(req.body);
    if (Object.keys(payload.errors).length > 0) {
      return res.status(400).json({
        error: { code: 'VALIDATION_ERROR', message: Object.values(payload.errors)[0], fields: payload.errors }
      });
    }

    await quizRepository.update({
      id,
      title: payload.title,
      subjectId: payload.parsedSubjectId,
      topic: payload.topic,
      semester: payload.parsedSemester,
      questions: payload.questions
    });

    res.json({ data: { redirect: '/quizzes' } });
  } catch (err) {
    next(err);
  }
}

/**
 * POST /api/quizzes/:id/delete  (author or admin)
 */
async function deleteQuiz(req, res, next) {
  try {
    const id = parseInt(req.params.id, 10);
    if (isNaN(id)) {
      return res.status(404).json({ error: { code: 'NOT_FOUND', message: 'Quiz not found.' } });
    }

    const quiz = await quizRepository.findById(id);
    if (!quiz) {
      return res.status(404).json({ error: { code: 'NOT_FOUND', message: 'Quiz not found.' } });
    }

    const user = req.session.user;
    if (user.role !== 'admin' && (user.role !== 'teacher' || user.id !== quiz.created_by)) {
      return res.status(403).json({ error: { code: 'FORBIDDEN', message: 'You can only delete quizzes you authored.' } });
    }

    await quizRepository.remove(id);
    res.json({ data: { redirect: '/quizzes' } });
  } catch (err) {
    next(err);
  }
}

/**
 * POST /api/quizzes/:id/attempt
 */
async function attemptQuiz(req, res, next) {
  try {
    const id = parseInt(req.params.id, 10);
    if (isNaN(id)) {
      return res.status(404).json({ error: { code: 'NOT_FOUND', message: 'Quiz not found.' } });
    }

    const questions = await quizRepository.listAnswerKey(id);
    if (questions.length === 0) {
      return res.status(400).json({ error: { code: 'EMPTY_QUIZ', message: 'This quiz has no questions.' } });
    }

    const answers = (req.body && req.body.answers) || {};
    const score = quizService.scoreAttempt(questions, answers);

    const attemptId = await attemptsRepository.create({
      quizId: id,
      userId: req.session.user.id,
      score,
      totalQuestions: questions.length
    });

    res.json({ data: { attemptId, redirect: `/quizzes/attempt/${attemptId}/results` } });
  } catch (err) {
    next(err);
  }
}

/**
 * GET /api/attempts/:id/results
 */
async function getAttemptResults(req, res, next) {
  try {
    const attemptId = parseInt(req.params.id, 10);
    if (isNaN(attemptId)) {
      return res.status(404).json({ error: { code: 'NOT_FOUND', message: 'Result not found.' } });
    }

    const attempt = await attemptsRepository.findById(attemptId);
    if (!attempt) {
      return res.status(404).json({ error: { code: 'NOT_FOUND', message: 'Result not found.' } });
    }

    const user = req.session.user;
    if (attempt.user_id !== user.id && user.role !== 'admin') {
      return res.status(403).json({ error: { code: 'FORBIDDEN', message: 'You can only view your own assessment results.' } });
    }

    const quiz = await quizRepository.findDetailById(attempt.quiz_id);
    const questions = await quizRepository.listQuestions(attempt.quiz_id);

    // The attempts table stores only the score, not per-question answers, so the
    // review mirrors the original app: it lists each question with its correct
    // answer and flags the item as correct (same as the old SQLite version).
    const review = questions.map((q) => ({
      question_text: q.question_text,
      correct_option: q.correct_option,
      correct_answer_text: q[`option_${String(q.correct_option).toLowerCase()}`],
      is_correct: true
    }));

    res.json({ data: { quiz: quiz || { title: 'Assessment' }, attempt, review } });
  } catch (err) {
    next(err);
  }
}

/**
 * GET /api/attempts
 */
async function getMyAttempts(req, res, next) {
  try {
    const attempts = await attemptsRepository.listByUser(req.session.user.id);
    res.json({ data: { attempts } });
  } catch (err) {
    next(err);
  }
}

/**
 * GET /api/quizzes/history (alias of getMyAttempts)
 */
const getQuizHistory = getMyAttempts;

module.exports = {
  listQuizzes,
  getQuiz,
  createQuiz,
  updateQuiz,
  deleteQuiz,
  attemptQuiz,
  getAttemptResults,
  getMyAttempts,
  getQuizHistory
};
