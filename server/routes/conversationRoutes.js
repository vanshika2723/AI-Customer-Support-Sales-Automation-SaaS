
const express = require("express");

const {
  getConversations,
  getConversationMessages,
    updateConversationStatus,
    createCustomerConversation,
} = require("../controllers/conversationController");
const { sendAgentReply } = require("../controllers/messageController");
const { protect } = require("../middleware/authMiddleware");

const router = express.Router();

router.get("/:workspaceId", protect, getConversations);
router.post("/:conversationId/messages", protect, sendAgentReply);

router.get(
  "/:conversationId/messages",
  protect,
  getConversationMessages
);
router.patch(
  "/:conversationId/status",
  protect,
  updateConversationStatus
);
// Public customer chat - no login required
router.post("/public", createCustomerConversation);
module.exports = router;
