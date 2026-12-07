
const { GoogleGenerativeAI } = require("@google/generative-ai");

const getGeminiModel = () => {
  if (!process.env.GEMINI_API_KEY) {
    throw new Error("GEMINI_API_KEY is missing in environment variables");
  }

  const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY);

  return genAI.getGenerativeModel({
    model: "gemini-3.5-flash-lite",
  });
};

const generateAIResponse = async (prompt) => {
  try {
    const model = getGeminiModel();

    const result = await model.generateContent(prompt);

    const response = result.response;

    return response.text();
  } catch (error) {
    console.error("Gemini AI Error:", error.message);
    throw new Error("Unable to generate AI response");
  }
};

module.exports = {
  generateAIResponse,
};
