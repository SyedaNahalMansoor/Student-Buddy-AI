const Note = require('../models/Note');
const cloudinary = require('../config/cloudinary');
const pdfParse = require('pdf-parse');
const mammoth = require('mammoth');

exports.uploadNote = async (req, res) => {
  try {
    const { title, category } = req.body;
    const file = req.file;
    
    if (!file) {
      return res.status(400).json({ message: 'No file uploaded' });
    }
    
    // Upload to Cloudinary
    const result = await new Promise((resolve, reject) => {
      const uploadStream = cloudinary.uploader.upload_stream(
        { resource_type: 'auto', folder: 'studybuddy_notes' },
        (error, result) => {
          if (error) reject(error);
          else resolve(result);
        }
      );
      uploadStream.end(file.buffer);
    });
    
    // Extract text content based on file type
    let content = '';
    const fileType = file.mimetype.includes('pdf') ? 'pdf' : 
                     file.mimetype.includes('doc') ? 'doc' : 'txt';
    
    if (fileType === 'pdf') {
      const data = await pdfParse(file.buffer);
      content = data.text;
    } else if (fileType === 'doc') {
      const result = await mammoth.extractRawText({ buffer: file.buffer });
      content = result.value;
    } else {
      content = file.buffer.toString('utf-8');
    }
    
    const note = new Note({
      user: req.user.userId,
      title,
      fileName: file.originalname,
      fileUrl: result.secure_url,
      fileType,
      category,
      content: content.substring(0, 5000), // Limit content length
    });
    
    await note.save();
    
    // Update user stats
    const User = require('../models/User');
    await User.findByIdAndUpdate(req.user.userId, {
      $inc: { 'learningStats.totalNotes': 1 }
    });
    
    res.status(201).json({ message: 'Note uploaded successfully', note });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Error uploading note', error: error.message });
  }
};

exports.getUserNotes = async (req, res) => {
  try {
    const notes = await Note.find({ user: req.user.userId }).sort({ createdAt: -1 });
    res.json(notes);
  } catch (error) {
    res.status(500).json({ message: 'Error fetching notes' });
  }
};

exports.getNoteById = async (req, res) => {
  try {
    const note = await Note.findOne({ _id: req.params.id, user: req.user.userId });
    if (!note) {
      return res.status(404).json({ message: 'Note not found' });
    }
    res.json(note);
  } catch (error) {
    res.status(500).json({ message: 'Error fetching note' });
  }
};

exports.deleteNote = async (req, res) => {
  try {
    const note = await Note.findOneAndDelete({ _id: req.params.id, user: req.user.userId });
    if (!note) {
      return res.status(404).json({ message: 'Note not found' });
    }
    res.json({ message: 'Note deleted successfully' });
  } catch (error) {
    res.status(500).json({ message: 'Error deleting note' });
  }
};