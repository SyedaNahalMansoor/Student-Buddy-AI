const mongoose = require('mongoose');

const summarySchema = new mongoose.Schema({
  user: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true,
  },
  noteId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Note',
  },
  title: {
    type: String,
    required: true,
  },
  shortSummary: {
    type: String,
    required: true,
  },
  detailedSummary: {
    type: String,
    required: true,
  },
  keyPoints: [String],
  createdAt: {
    type: Date,
    default: Date.now,
  },
});

module.exports = mongoose.model('Summary', summarySchema);