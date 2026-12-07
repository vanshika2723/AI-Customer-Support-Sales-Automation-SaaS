
const ChatbotConfig = require("../models/ChatbotConfig");
const WorkspaceMember = require("../models/WorkspaceMember");

const hasWorkspaceAccess = async (workspaceId, userId) => {
  return WorkspaceMember.findOne({
    workspaceId,
    userId,
    status: "Active",
  });
};

// Get Chatbot Configuration
const getChatbotConfig = async (req, res) => {
  try {
    const { workspaceId } = req.params;

    const membership = await hasWorkspaceAccess(
      workspaceId,
      req.user._id
    );

    if (!membership) {
      return res.status(403).json({
        success: false,
        message: "You do not have access to this workspace",
      });
    }

    let config = await ChatbotConfig.findOne({ workspaceId });

    if (!config) {
      config = await ChatbotConfig.create({ workspaceId });
    }

    res.status(200).json({
      success: true,
      config,
    });
  } catch (error) {
    console.error("Get Chatbot Config Error:", error);

    res.status(500).json({
      success: false,
      message: "Failed to fetch chatbot configuration",
    });
  }
};

// Update Chatbot Configuration
const updateChatbotConfig = async (req, res) => {
  try {
    const { workspaceId } = req.params;

    const membership = await hasWorkspaceAccess(
      workspaceId,
      req.user._id
    );

    if (!membership) {
      return res.status(403).json({
        success: false,
        message: "You do not have access to this workspace",
      });
    }

    const allowedFields = [
      "botName",
      "welcomeMessage",
      "primaryColor",
      "position",
      "isEnabled",
      "placeholder",
      "offlineMessage",
    ];

    const updates = {};

    allowedFields.forEach((field) => {
      if (req.body[field] !== undefined) {
        updates[field] = req.body[field];
      }
    });

    if (Object.keys(updates).length === 0) {
      return res.status(400).json({
        success: false,
        message: "No valid configuration fields provided",
      });
    }

    if (
      updates.primaryColor &&
      !/^#[0-9A-Fa-f]{6}$/.test(updates.primaryColor)
    ) {
      return res.status(400).json({
        success: false,
        message: "Please provide a valid hex color",
      });
    }

    if (
      updates.position &&
      !["bottom-right", "bottom-left"].includes(updates.position)
    ) {
      return res.status(400).json({
        success: false,
        message: "Invalid chatbot position",
      });
    }

    const config = await ChatbotConfig.findOneAndUpdate(
      { workspaceId },
      { $set: updates },
      {
        new: true,
        runValidators: true,
        upsert: true,
        setDefaultsOnInsert: true,
      }
    );

    res.status(200).json({
      success: true,
      message: "Chatbot configuration updated successfully",
      config,
    });
  } catch (error) {
    console.error("Update Chatbot Config Error:", error);

    res.status(500).json({
      success: false,
      message: "Failed to update chatbot configuration",
    });
  }
};

// Get Public Chatbot Configuration
const getPublicChatbotConfig = async (req, res) => {
  try {
    const { workspaceId } = req.params;

    const config = await ChatbotConfig.findOne({ workspaceId })
      .select(
        "workspaceId botName welcomeMessage primaryColor position isEnabled placeholder offlineMessage"
      );

    if (!config) {
      return res.status(404).json({
        success: false,
        message: "Chatbot configuration not found",
      });
    }

    res.status(200).json({
      success: true,
      config,
    });
  } catch (error) {
    console.error("Public Chatbot Config Error:", error);

    res.status(500).json({
      success: false,
      message: "Failed to fetch public chatbot configuration",
    });
  }
};

module.exports = {
  getChatbotConfig,
  updateChatbotConfig,
    getPublicChatbotConfig,
};
