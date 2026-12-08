
const mongoose = require("mongoose");

const ChatbotConfig = require("../models/ChatbotConfig");
const WorkspaceMember = require("../models/WorkspaceMember");

const ALLOWED_POSITIONS = ["bottom-right", "bottom-left"];

const MAX_LENGTHS = {
  botName: 80,
  welcomeMessage: 1000,
  placeholder: 100,
  offlineMessage: 1000,
};

const isValidId = (id) =>
  typeof id === "string" &&
  /^[a-fA-F0-9]{24}$/.test(id) &&
  mongoose.Types.ObjectId.isValid(id);

const hasWorkspaceAccess = async (workspaceId, userId) => {
  return WorkspaceMember.findOne({
    workspaceId,
    userId,
    status: "Active",
  });
};

// Validate chatbot configuration fields
const validateConfigUpdates = (updates) => {
  for (const [field, maxLength] of Object.entries(MAX_LENGTHS)) {
    if (updates[field] !== undefined) {
      if (
        typeof updates[field] !== "string" ||
        !updates[field].trim() ||
        updates[field].trim().length > maxLength
      ) {
        return `${field} must contain 1-${maxLength} characters`;
      }

      updates[field] = updates[field].trim();
    }
  }

  if (updates.primaryColor !== undefined) {
    if (
      typeof updates.primaryColor !== "string" ||
      !/^#[0-9A-Fa-f]{6}$/.test(updates.primaryColor)
    ) {
      return "Please provide a valid hex color";
    }
  }

  if (updates.position !== undefined) {
    if (!ALLOWED_POSITIONS.includes(updates.position)) {
      return "Invalid chatbot position";
    }
  }

  if (updates.isEnabled !== undefined) {
    if (typeof updates.isEnabled !== "boolean") {
      return "isEnabled must be true or false";
    }
  }

  return null;
};

// GET CHATBOT CONFIGURATION
const getChatbotConfig = async (req, res) => {
  try {
    const { workspaceId } = req.params;

    if (!isValidId(workspaceId)) {
      return res.status(400).json({
        success: false,
        message: "Invalid Workspace ID",
      });
    }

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

    return res.status(200).json({
      success: true,
      config,
    });
  } catch (error) {
    console.error("Get Chatbot Config Error:", error.message);

    return res.status(500).json({
      success: false,
      message: "Failed to fetch chatbot configuration",
    });
  }
};

// UPDATE CHATBOT CONFIGURATION
const updateChatbotConfig = async (req, res) => {
  try {
    const { workspaceId } = req.params;

    if (!isValidId(workspaceId)) {
      return res.status(400).json({
        success: false,
        message: "Invalid Workspace ID",
      });
    }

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

    const validationError = validateConfigUpdates(updates);

    if (validationError) {
      return res.status(400).json({
        success: false,
        message: validationError,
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

    return res.status(200).json({
      success: true,
      message: "Chatbot configuration updated successfully",
      config,
    });
  } catch (error) {
    console.error("Update Chatbot Config Error:", error.message);

    return res.status(500).json({
      success: false,
      message: "Failed to update chatbot configuration",
    });
  }
};

// GET PUBLIC CHATBOT CONFIGURATION
const getPublicChatbotConfig = async (req, res) => {
  try {
    const { workspaceId } = req.params;

    if (!isValidId(workspaceId)) {
      return res.status(400).json({
        success: false,
        message: "Invalid Workspace ID",
      });
    }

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

    return res.status(200).json({
      success: true,
      config,
    });
  } catch (error) {
    console.error("Public Chatbot Config Error:", error.message);

    return res.status(500).json({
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
