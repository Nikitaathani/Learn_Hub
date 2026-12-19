const express = require('express');
const quizController = require('../controllers/quizController');
const { requireActiveUser, requireRole } = require('../middleware/auth');

const router = express.Router();

router.use(requireActiveUser);

// Alias route must be registered before the "/:id" wildcard.
router.get('/history', quizController.getQuizHistory);

router.get('/', quizController.listQuizzes);
router.post('/', requireRole('teacher'), quizController.createQuiz);
router.get('/:id', quizController.getQuiz);
router.post('/:id/edit', requireRole('teacher'), quizController.updateQuiz);
router.post('/:id/delete', quizController.deleteQuiz);
router.post('/:id/attempt', quizController.attemptQuiz);

module.exports = router;
