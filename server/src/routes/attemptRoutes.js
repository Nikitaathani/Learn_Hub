const express = require('express');
const quizController = require('../controllers/quizController');
const { requireActiveUser } = require('../middleware/auth');

const router = express.Router();

router.use(requireActiveUser);

router.get('/', quizController.getMyAttempts);
router.get('/:id/results', quizController.getAttemptResults);

module.exports = router;
