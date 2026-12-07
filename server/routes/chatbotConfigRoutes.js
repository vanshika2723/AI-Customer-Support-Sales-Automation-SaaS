
const express = require("express");
const router = express.Router();

const { protect } = require("../middleware/authMiddleware");

const {
  getChatbotConfig,
  updateChatbotConfig,
  getPublicChatbotConfig,
} = require("../controllers/chatbotConfigController");

// Get Configuration
router.get("/:workspaceId", protect, getChatbotConfig);

// Update Configuration
router.put("/:workspaceId", protect, updateChatbotConfig);
// Public Configuration - No Login Required
router.get("/public/:workspaceId", getPublicChatbotConfig);

module.exports = router;
