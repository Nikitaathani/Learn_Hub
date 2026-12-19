const express = require('express');
const pageController = require('../controllers/pageController');

const router = express.Router();

router.get('/config', pageController.getConfig);
router.get('/home', pageController.getHome);

module.exports = router;
