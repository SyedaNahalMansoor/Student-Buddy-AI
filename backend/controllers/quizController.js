const Quiz = require('../models/Quiz');
const Note = require('../models/Note');
const { GoogleGenerativeAI } = require('@google/generative-ai');

const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY);

exports.generateQuiz = async (req, res) => {
  try {
    const { noteId, difficulty = 'medium', numQuestions = 5 } = req.body;
    
    const note = await Note.findOne({ _id: noteId, user: req.user.userId });
    if (!note) {
      return res.status(404).json({ message: 'Note not found' });
    }
    
    const model = genAI.getGenerativeModel({ model: 'gemini-pro' });
    
    const prompt = `Generate ${numQuestions} ${difficulty} difficulty multiple choice questions based on the following text. 
    Format each question as JSON with: question text, four options (array), correct answer, and a brief explanation.
    Return as a JSON array.
    
    Text: ${note.content.substring(0, 3000)}`;
    
    const result = await model.generateContent(prompt);
    const responseText = result.response.text();
    
    // Extract JSON from the response
    const jsonMatch = responseText.match(/\[[\s\S]*\]/);
    const questions = jsonMatch ? JSON.parse(jsonMatch[0]) : [];
    
    const quiz = new Quiz({
      user: req.user.userId,
      noteId,
      title: `${difficulty.charAt(0).toUpperCase() + difficulty.slice(1)} Quiz - ${note.title}`,
      questions,
      difficulty,
    });
    
    await quiz.save();
    
    res.json({ quiz });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Error generating quiz', error: error.message });
  }
};

exports.getUserQuizzes = async (req, res) => {
  try {
    const quizzes = await Quiz.find({ user: req.user.userId })
      .populate('noteId', 'title fileName')
      .sort({ createdAt: -1 });
    res.json(quizzes);
  } catch (error) {
    res.status(500).json({ message: 'Error fetching quizzes' });
  }
};

exports.submitQuiz = async (req, res) => {
  try {
    const { quizId, answers } = req.body;
    
    const quiz = await Quiz.findOne({ _id: quizId, user: req.user.userId });
    if (!quiz) {
      return res.status(404).json({ message: 'Quiz not found' });
    }
    
    let score = 0;
    const results = quiz.questions.map((question, index) => {
      const isCorrect = answers[index] === question.correctAnswer;
      if (isCorrect) score++;
      return {
        question: question.question,
        userAnswer: answers[index],
        correctAnswer: question.correctAnswer,
        isCorrect,
        explanation: question.explanation,
      };
    });
    
    const percentageScore = (score / quiz.questions.length) * 100;
    quiz.score = percentageScore;
    quiz.completed = true;
    await quiz.save();
    
    // Update user stats
    const User = require('../models/User');
    const user = await User.findById(req.user.userId);
    const newTotalQuizzes = user.learningStats.totalQuizzes + 1;
    const newAverageScore = ((user.learningStats.averageScore * user.learningStats.totalQuizzes) + percentageScore) / newTotalQuizzes;
    
    await User.findByIdAndUpdate(req.user.userId, {
      $inc: { 'learningStats.totalQuizzes': 1 },
      $set: { 'learningStats.averageScore': newAverageScore }
    });
    
    res.json({ score: percentageScore, total: quiz.questions.length, results });
  } catch (error) {
    res.status(500).json({ message: 'Error submitting quiz', error: error.message });
  }
};

exports.getQuizById = async (req, res) => {
  try {
    const quiz = await Quiz.findOne({ _id: req.params.id, user: req.user.userId })
      .populate('noteId', 'title fileName');
    if (!quiz) {
      return res.status(404).json({ message: 'Quiz not found' });
    }
    res.json(quiz);
  } catch (error) {
    res.status(500).json({ message: 'Error fetching quiz' });
  }
};