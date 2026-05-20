const { GoogleGenerativeAI } = require('@google/generative-ai');

const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY);

const extractTextFromPDF = async (buffer) => {
  const pdfParse = require('pdf-parse');
  const data = await pdfParse(buffer);
  return data.text;
};

const extractTextFromDOC = async (buffer) => {
  const mammoth = require('mammoth');
  const result = await mammoth.extractRawText({ buffer });
  return result.value;
};

const generateAIResponse = async (prompt) => {
  const model = genAI.getGenerativeModel({ model: 'gemini-1.5-flash'});  
  const result = await model.generateContent(prompt);
  return result.response.text();
};

module.exports = {
  extractTextFromPDF,
  extractTextFromDOC,
  generateAIResponse,
};