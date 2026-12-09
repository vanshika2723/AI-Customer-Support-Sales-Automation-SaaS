
const express = require("express");
const router = express.Router();

const { protect } = require("../middleware/authMiddleware");
const { uploadAvatar } = require("../middleware/avatarUploadMiddleware");

const {
  getChatbotConfig,
  updateChatbotConfig,
  getPublicChatbotConfig,
  uploadChatbotAvatar,
} = require("../controllers/chatbotConfigController");

// Get Configuration
router.get("/:workspaceId", protect, getChatbotConfig);

// Update Configuration
router.put("/:workspaceId", protect, updateChatbotConfig);

// Upload Chatbot Avatar
router.post(
  "/:workspaceId/avatar",
  protect,
  uploadAvatar,
  uploadChatbotAvatar
);

// Public Configuration - No Login Required
router.get("/public/:workspaceId", getPublicChatbotConfig);

module.exports = router;
