
const mongoose = require("mongoose");
const createAuditLog = require("../utils/createAuditLog");
const ChatbotConfig = require("../models/ChatbotConfig");
const WorkspaceMember = require("../models/WorkspaceMember");
const cloudinary = require("../config/cloudinary");

const ALLOWED_POSITIONS = ["bottom-right", "bottom-left"];

const MAX_LENGTHS = {
  botName: 60,
  welcomeMessage: 500,
  placeholder: 100,
  offlineMessage: 500,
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

  if (updates.avatarUrl !== undefined) {
    if (
      typeof updates.avatarUrl !== "string" ||
      updates.avatarUrl.length > 1000
    ) {
      return "Avatar URL must be a valid string of maximum 1000 characters";
    }

    updates.avatarUrl = updates.avatarUrl.trim();

    if (updates.avatarUrl) {
      try {
        const parsedUrl = new URL(updates.avatarUrl);

        if (!["http:", "https:"].includes(parsedUrl.protocol)) {
          return "Avatar URL must use HTTP or HTTPS";
        }
      } catch {
        return "Please provide a valid avatar URL";
      }
    }
  }

  if (updates.suggestedQuestions !== undefined) {
    if (
      !Array.isArray(updates.suggestedQuestions) ||
      updates.suggestedQuestions.length > 5
    ) {
      return "Maximum 5 suggested questions are allowed";
    }

    if (
      !updates.suggestedQuestions.every(
        (question) =>
          typeof question === "string" &&
          question.trim().length > 0 &&
          question.trim().length <= 150
      )
    ) {
      return "Each suggested question must contain 1-150 characters";
    }

    updates.suggestedQuestions = updates.suggestedQuestions.map(
      (question) => question.trim()
    );
  }

  if (
    updates.position !== undefined &&
    !ALLOWED_POSITIONS.includes(updates.position)
  ) {
    return "Invalid chatbot position";
  }

  if (
    updates.isEnabled !== undefined &&
    typeof updates.isEnabled !== "boolean"
  ) {
    return "isEnabled must be true or false";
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
      config = await ChatbotConfig.create({
        workspaceId,
        isConfigured: false,
      });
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
      "avatarUrl",
      "suggestedQuestions",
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

    // Fetch existing config BEFORE updating it
    const previousConfig = await ChatbotConfig.findOne({
      workspaceId,
    }).select("isEnabled");

    const wasNewConfig = !previousConfig;
    const previousEnabledState = previousConfig?.isEnabled;

    updates.isConfigured = true;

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

    // Create audit log
    await createAuditLog({
      workspaceId,
      actorId: req.user._id,
      action: wasNewConfig
        ? "CHATBOT_CONFIG_CREATED"
        : "CHATBOT_CONFIG_UPDATED",
      resource: "ChatbotConfig",
      resourceId: config._id,
      description: wasNewConfig
        ? "Chatbot configuration was created"
        : "Chatbot configuration was updated",
      metadata: {
        updatedFields: Object.keys(updates).filter(
          (field) => field !== "isConfigured"
        ),
        isEnabled: config.isEnabled,
        appearanceChanged: [
          "primaryColor",
          "avatarUrl",
          "position",
          "botName",
        ].some((field) => updates[field] !== undefined),
        enabledStateChanged:
          !wasNewConfig &&
          updates.isEnabled !== undefined &&
          previousEnabledState !== config.isEnabled,
      },
      req,
    });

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

// UPLOAD CHATBOT AVATAR
const uploadChatbotAvatar = async (req, res) => {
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

    if (!req.file || !req.file.buffer) {
      return res.status(400).json({
        success: false,
        message: "Please select an avatar image",
      });
    }

    const allowedMimeTypes = [
      "image/jpeg",
      "image/png",
      "image/webp",
    ];

    if (!allowedMimeTypes.includes(req.file.mimetype)) {
      return res.status(400).json({
        success: false,
        message: "Only JPG, PNG and WEBP images are allowed",
      });
    }

    if (req.file.size > 2 * 1024 * 1024) {
      return res.status(400).json({
        success: false,
        message: "Avatar image must be smaller than 2 MB",
      });
    }

    if (
      !process.env.CLOUDINARY_CLOUD_NAME ||
      !process.env.CLOUDINARY_API_KEY ||
      !process.env.CLOUDINARY_API_SECRET
    ) {
      return res.status(503).json({
        success: false,
        message: "Avatar storage is not configured",
      });
    }

    const uploadResult = await new Promise((resolve, reject) => {
      const stream = cloudinary.uploader.upload_stream(
        {
          folder: "vireleo/chatbot-avatars",
          public_id: workspaceId,
          overwrite: true,
          resource_type: "image",
          transformation: [
            {
              width: 400,
              height: 400,
              crop: "fill",
              gravity: "face",
            },
          ],
        },
        (error, result) => {
          if (error) {
            return reject(error);
          }

          resolve(result);
        }
      );

      stream.end(req.file.buffer);
    });

    if (!uploadResult || !uploadResult.secure_url) {
      throw new Error("Cloudinary did not return an image URL");
    }

    const config = await ChatbotConfig.findOneAndUpdate(
      { workspaceId },
      {
        $set: {
          avatarUrl: uploadResult.secure_url,
          isConfigured: true,
        },
      },
      {
        new: true,
        upsert: true,
        runValidators: true,
        setDefaultsOnInsert: true,
      }
    );

    // Create avatar upload audit log
    await createAuditLog({
      workspaceId,
      actorId: req.user._id,
      action: "CHATBOT_AVATAR_UPLOADED",
      resource: "ChatbotConfig",
      resourceId: config._id,
      description: "Chatbot avatar was uploaded or replaced",
      metadata: {
        storage: "Cloudinary",
      },
      req,
    });

    return res.status(200).json({
      success: true,
      message: "Chatbot avatar uploaded successfully",
      avatarUrl: uploadResult.secure_url,
      config,
    });
  } catch (error) {
    console.error("Upload Chatbot Avatar Error:", {
      message: error.message,
      http_code: error.http_code,
      name: error.name,
      cloudinaryError: error.error?.message,
    });

    return res.status(500).json({
      success: false,
      message: error.message || "Failed to upload chatbot avatar",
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

    const config = await ChatbotConfig.findOne({ workspaceId }).select(
      "workspaceId botName welcomeMessage primaryColor avatarUrl suggestedQuestions position isEnabled placeholder offlineMessage"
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
  uploadChatbotAvatar,
};
