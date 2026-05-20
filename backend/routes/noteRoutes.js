const express = require('express');
const router = express.Router();
const { uploadNote, getUserNotes, getNoteById, deleteNote } = require('../controllers/noteController');
const authMiddleware = require('../middleware/auth');
const upload = require('../middleware/upload');

router.post('/upload', authMiddleware, upload.single('file'), uploadNote);
router.get('/', authMiddleware, getUserNotes);
router.get('/:id', authMiddleware, getNoteById);
router.delete('/:id', authMiddleware, deleteNote);

module.exports = router;