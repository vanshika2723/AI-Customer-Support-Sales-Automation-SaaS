
const mongoose = require("mongoose");

const Conversation = require("../models/Conversation");
const Message = require("../models/Message");
const WorkspaceMember = require("../models/WorkspaceMember");

const MAX_MESSAGE_LENGTH = 5000;

const isValidId = (id) =>
  typeof id === "string" &&
  /^[a-fA-F0-9]{24}$/.test(id) &&
  mongoose.Types.ObjectId.isValid(id);

const validateMessage = (message) =>
  typeof message === "string" &&
  message.trim().length > 0 &&
  message.trim().length <= MAX_MESSAGE_LENGTH;

// Verify active workspace membership
const checkMembership = async (workspaceId, userId) => {
  return WorkspaceMember.findOne({
    workspaceId,
    userId,
    status: "Active",
    role: { $in: ["Owner", "Support Agent"] },
  });
};

// Send support agent reply
const sendAgentReply = async (req, res) => {
  try {
    const { conversationId } = req.params;
    const { message } = req.body;

    if (!isValidId(conversationId)) {
      return res.status(400).json({
        success: false,
        message: "Invalid Conversation ID",
      });
    }

    if (!validateMessage(message)) {
      return res.status(400).json({
        success: false,
        message: "Message is required and cannot exceed 5000 characters",
      });
    }

    const conversation = await Conversation.findById(conversationId);

    if (!conversation) {
      return res.status(404).json({
        success: false,
        message: "Conversation not found",
      });
    }

    const membership = await checkMembership(
      conversation.workspaceId,
      req.user._id
    );

    if (!membership) {
      return res.status(403).json({
        success: false,
        message: "You do not have access to this conversation",
      });
    }

    if (["Resolved", "Closed"].includes(conversation.status)) {
      return res.status(400).json({
        success: false,
        message: "This conversation is already closed or resolved",
      });
    }

    const cleanMessage = message.trim();

    const newMessage = await Message.create({
      conversationId: conversation._id,
      workspaceId: conversation.workspaceId,
      senderType: "agent",
      senderId: req.user._id,
      message: cleanMessage,
      isInternal: false,
    });

    conversation.lastMessage = cleanMessage;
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

// Add internal note
const addInternalNote = async (req, res) => {
  try {
    const { conversationId } = req.params;
    const { message } = req.body;

    if (!isValidId(conversationId)) {
      return res.status(400).json({
        success: false,
        message: "Invalid Conversation ID",
      });
    }

    if (!validateMessage(message)) {
      return res.status(400).json({
        success: false,
        message: "Internal note is required and cannot exceed 5000 characters",
      });
    }

    const conversation = await Conversation.findById(conversationId);

    if (!conversation) {
      return res.status(404).json({
        success: false,
        message: "Conversation not found",
      });
    }

    const membership = await checkMembership(
      conversation.workspaceId,
      req.user._id
    );

    if (!membership) {
      return res.status(403).json({
        success: false,
        message: "You do not have access to this conversation",
      });
    }

    const note = await Message.create({
      conversationId: conversation._id,
      workspaceId: conversation.workspaceId,
      senderType: "internal",
      senderId: req.user._id,
      message: message.trim(),
      isInternal: true,
    });

    return res.status(201).json({
      success: true,
      message: "Internal note added successfully",
      data: note,
    });
  } catch (error) {
    console.error("Internal Note Error:", error.message);

    return res.status(500).json({
      success: false,
      message: "Unable to add internal note",
    });
  }
};

module.exports = {
  sendAgentReply,
  addInternalNote,
};
