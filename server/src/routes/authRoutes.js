const express = require('express');
const authController = require('../controllers/authController');
const { registerLimiter } = require('../middleware/rateLimit');

const router = express.Router();

router.get('/csrf', authController.getCsrf);
router.get('/me', authController.getMe);
router.post('/register', registerLimiter, authController.postRegister);
router.post('/login', authController.postLogin);
router.post('/logout', authController.postLogout);

module.exports = router;
