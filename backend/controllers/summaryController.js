const Summary = require('../models/Summary');
const Note = require('../models/Note');
const { GoogleGenerativeAI } = require('@google/generative-ai');

const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY);

exports.generateSummary = async (req, res) => {
  try {
    const { noteId, type = 'both' } = req.body;
    
    const note = await Note.findOne({ _id: noteId, user: req.user.userId });
    if (!note) {
      return res.status(404).json({ message: 'Note not found' });
    }
    
    const model = genAI.getGenerativeModel({ model: 'gemini-1.5-flash'});
    
    let shortSummary = '';
    let detailedSummary = '';
    let keyPoints = [];
    
    if (type === 'short' || type === 'both') {
      const shortPrompt = `Create a concise summary (max 150 words) of the following text:\n\n${note.content.substring(0, 3000)}`;
      const shortResult = await model.generateContent(shortPrompt);
      shortSummary = shortResult.response.text();
    }
    
    if (type === 'detailed' || type === 'both') {
      const detailedPrompt = `Create a comprehensive detailed summary with key concepts and main ideas from the following text:\n\n${note.content.substring(0, 3000)}`;
      const detailedResult = await model.generateContent(detailedPrompt);
      detailedSummary = detailedResult.response.text();
      
      const keyPointsPrompt = `Extract 5-7 key bullet points from the following text. Return only the bullet points, each on a new line starting with "-":\n\n${note.content.substring(0, 2000)}`;
      const keyPointsResult = await model.generateContent(keyPointsPrompt);
      keyPoints = keyPointsResult.response.text().split('\n').filter(point => point.trim().startsWith('-'));
    }
    
    const summary = new Summary({
      user: req.user.userId,
      noteId,
      title: `Summary of ${note.title}`,
      shortSummary,
      detailedSummary,
      keyPoints,
    });
    
    await summary.save();
    
    res.json({ summary });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Error generating summary', error: error.message });
  }
};

exports.getUserSummaries = async (req, res) => {
  try {
    const summaries = await Summary.find({ user: req.user.userId })
      .populate('noteId', 'title fileName')
      .sort({ createdAt: -1 });
    res.json(summaries);
  } catch (error) {
    res.status(500).json({ message: 'Error fetching summaries' });
  }
};

exports.getSummaryById = async (req, res) => {
  try {
    const summary = await Summary.findOne({ _id: req.params.id, user: req.user.userId })
      .populate('noteId', 'title fileName');
    if (!summary) {
      return res.status(404).json({ message: 'Summary not found' });
    }
    res.json(summary);
  } catch (error) {
    res.status(500).json({ message: 'Error fetching summary' });
  }
};