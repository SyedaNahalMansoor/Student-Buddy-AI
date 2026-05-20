const express = require('express');
const router = express.Router();
const { generateQuiz, getUserQuizzes, submitQuiz, getQuizById } = require('../controllers/quizController');
const authMiddleware = require('../middleware/auth');

router.post('/generate', authMiddleware, generateQuiz);
router.get('/', authMiddleware, getUserQuizzes);
router.post('/submit', authMiddleware, submitQuiz);
router.get('/:id', authMiddleware, getQuizById);

module.exports = router;