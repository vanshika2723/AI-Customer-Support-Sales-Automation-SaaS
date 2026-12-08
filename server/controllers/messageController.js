
const mongoose = require("mongoose");

const Conversation = require("../models/Conversation");
const Message = require("../models/Message");
const WorkspaceMember = require("../models/WorkspaceMember");

// Send support agent reply
const sendAgentReply = async (req, res) => {
  try {
    const { conversationId } = req.params;
    const { message } = req.body;

    // Validate conversation ID
    if (!mongoose.Types.ObjectId.isValid(conversationId)) {
      return res.status(400).json({
        success: false,
        message: "Invalid Conversation ID",
      });
    }

    // Validate message
    if (typeof message !== "string" || !message.trim()) {
      return res.status(400).json({
        success: false,
        message: "Message is required",
      });
    }

    if (message.trim().length > 5000) {
      return res.status(400).json({
        success: false,
        message: "Message cannot exceed 5000 characters",
      });
    }

    const conversation = await Conversation.findById(conversationId);

    if (!conversation) {
      return res.status(404).json({
        success: false,
        message: "Conversation not found",
      });
    }

    // Verify active workspace membership
    const membership = await WorkspaceMember.findOne({
      workspaceId: conversation.workspaceId,
      userId: req.user._id,
      status: "Active",
    });

    if (!membership) {
      return res.status(403).json({
        success: false,
        message: "You do not have access to this conversation",
      });
    }

    // Prevent replies to closed conversations
    if (["Resolved", "Closed"].includes(conversation.status)) {
      return res.status(400).json({
        success: false,
        message: "This conversation is already closed or resolved",
      });
    }

    const newMessage = await Message.create({
      conversationId: conversation._id,
      workspaceId: conversation.workspaceId,
      senderType: "agent",
      senderId: req.user._id,
      message: message.trim(),
    });

    conversation.lastMessage = message.trim();
    conversation.lastMessageAt = new Date();
    conversation.status = "Open";

    await conversation.save();

    return res.status(201).json({
      success: true,
      message: "Reply sent successfully",
      data: newMessage,
    });
  } catch (error) {
    console.error("Agent Reply Error:", error.message);

    return res.status(500).json({
      success: false,
      message: "Unable to send reply",
    });
  }
};

module.exports = { sendAgentReply };
