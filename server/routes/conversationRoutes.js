
const express = require("express");

const {
  getConversations,
  getConversationMessages,
  updateConversationStatus,
  createCustomerConversation,
  sendPublicCustomerMessage,
} = require("../controllers/conversationController");

const { sendAgentReply } = require("../controllers/messageController");
const { protect } = require("../middleware/authMiddleware");
const { publicChatLimiter } = require("../middleware/rateLimiter");

const router = express.Router();

// Public customer chat - rate limited
router.post("/public", publicChatLimiter, createCustomerConversation);
router.post(
  "/public/message",
  publicChatLimiter,
  sendPublicCustomerMessage
);

// Protected inbox routes
router.get("/:workspaceId", protect, getConversations);
router.get("/:conversationId/messages", protect, getConversationMessages);
router.post("/:conversationId/messages", protect, sendAgentReply);
router.patch("/:conversationId/status", protect, updateConversationStatus);

module.exports = router;
