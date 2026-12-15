const express = require('express');
const router = express.Router();
const {
  getCategories,
  getQuestions,
  verifyAnswer,
  getDailyChallenge
} = require('../controllers/quizController');

router.get('/categories', getCategories);
router.get('/questions', getQuestions);
router.post('/verify', verifyAnswer);
router.get('/daily', getDailyChallenge);

module.exports = router;