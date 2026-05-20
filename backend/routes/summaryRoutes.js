const express = require('express');
const router = express.Router();
const { generateSummary, getUserSummaries, getSummaryById } = require('../controllers/summaryController');
const authMiddleware = require('../middleware/auth');

router.post('/generate', authMiddleware, generateSummary);
router.get('/', authMiddleware, getUserSummaries);
router.get('/:id', authMiddleware, getSummaryById);

module.exports = router;