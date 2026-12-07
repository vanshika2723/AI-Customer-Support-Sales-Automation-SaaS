
const { generateChatbotReply } = require("../utils/chatbotService");
const WorkspaceMember = require("../models/WorkspaceMember");

const sendChatbotMessage = async (req, res) => {
  try {
    const { workspaceId, question } = req.body;

    if (!workspaceId || !question?.trim()) {
      return res.status(400).json({
        success: false,
        message: "Workspace ID and question are required",
      });
    }

    if (question.trim().length > 2000) {
      return res.status(400).json({
        success: false,
        message: "Question cannot exceed 2000 characters",
      });
    }

    const membership = await WorkspaceMember.findOne({
      workspaceId,
      userId: req.user._id,
      status: "Active",
    });

    if (!membership) {
      return res.status(403).json({
        success: false,
        message: "You do not have access to this workspace",
      });
    }

    const result = await generateChatbotReply(
      workspaceId,
      question.trim()
    );

    return res.status(200).json(result);
  } catch (error) {
    console.error("Chatbot Controller Error:", error.message);

    return res.status(500).json({
      success: false,
      message: "Unable to process your message. Please try again.",
    });
  }
};

module.exports = { sendChatbotMessage };
