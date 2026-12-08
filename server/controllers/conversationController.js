
const mongoose = require("mongoose");

const Conversation = require("../models/Conversation");
const Message = require("../models/Message");
const WorkspaceMember = require("../models/WorkspaceMember");
const Workspace = require("../models/Workspace");
const ChatbotConfig = require("../models/ChatbotConfig");

const { generateChatbotReply } = require("../utils/chatbotService");

const ALLOWED_STATUSES = ["Open", "Pending", "Resolved", "Closed"];
const MAX_MESSAGE_LENGTH = 5000;

const isValidId = (id) =>
  typeof id === "string" &&
  /^[a-fA-F0-9]{24}$/.test(id) &&
  mongoose.Types.ObjectId.isValid(id);

const isValidEmail = (email) =>
  typeof email === "string" &&
  email.length <= 254 &&
  /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);

const validateMessage = (message) => {
  return (
    typeof message === "string" &&
    message.trim().length > 0 &&
    message.trim().length <= MAX_MESSAGE_LENGTH
  );
};

const checkWorkspaceAccess = async (workspaceId, userId) => {
  return WorkspaceMember.findOne({
    workspaceId,
    userId,
    status: "Active",
  });
};

// Check public workspace and chatbot availability
const checkPublicWorkspace = async (workspaceId) => {
  if (!isValidId(workspaceId)) {
    return { error: "Invalid Workspace ID", status: 400 };
  }

  const workspace = await Workspace.findById(workspaceId);

  if (!workspace) {
    return { error: "Workspace not found", status: 404 };
  }

  const config = await ChatbotConfig.findOne({ workspaceId });

  if (config && config.isEnabled === false) {
    return {
      error: "This chatbot is currently disabled",
      status: 403,
    };
  }

  return { workspace };
};

// GET WORKSPACE CONVERSATIONS
const getConversations = async (req, res) => {
  try {
    const { workspaceId } = req.params;

    if (!isValidId(workspaceId)) {
      return res.status(400).json({
        success: false,
        message: "Invalid Workspace ID",
      });
    }

    const membership = await checkWorkspaceAccess(
      workspaceId,
      req.user._id
    );

    if (!membership) {
      return res.status(403).json({
        success: false,
        message: "You do not have access to this workspace",
      });
    }

    const conversations = await Conversation.find({ workspaceId })
      .populate("assignedTo", "fullName email")
      .sort({ lastMessageAt: -1 });

    return res.status(200).json({
      success: true,
      count: conversations.length,
      conversations,
    });
  } catch (error) {
    console.error("Get Conversations Error:", error.message);

    return res.status(500).json({
      success: false,
      message: "Unable to fetch conversations",
    });
  }
};

// GET CONVERSATION MESSAGES
const getConversationMessages = async (req, res) => {
  try {
    const { conversationId } = req.params;

    if (!isValidId(conversationId)) {
      return res.status(400).json({
        success: false,
        message: "Invalid Conversation ID",
      });
    }

    const conversation = await Conversation.findById(conversationId);

    if (!conversation) {
      return res.status(404).json({
        success: false,
        message: "Conversation not found",
      });
    }

    const membership = await checkWorkspaceAccess(
      conversation.workspaceId,
      req.user._id
    );

    if (!membership) {
      return res.status(403).json({
        success: false,
        message: "You do not have access to this conversation",
      });
    }

    const messages = await Message.find({
      conversationId,
      workspaceId: conversation.workspaceId,
    }).sort({ createdAt: 1 });

    return res.status(200).json({
      success: true,
      count: messages.length,
      messages,
    });
  } catch (error) {
    console.error("Get Conversation Messages Error:", error.message);

    return res.status(500).json({
      success: false,
      message: "Unable to fetch messages",
    });
  }
};

// UPDATE CONVERSATION STATUS
const updateConversationStatus = async (req, res) => {
  try {
    const { conversationId } = req.params;
    const { status } = req.body;

    if (!isValidId(conversationId)) {
      return res.status(400).json({
        success: false,
        message: "Invalid Conversation ID",
      });
    }

    if (!ALLOWED_STATUSES.includes(status)) {
      return res.status(400).json({
        success: false,
        message: "Invalid conversation status",
      });
    }

    const conversation = await Conversation.findById(conversationId);

    if (!conversation) {
      return res.status(404).json({
        success: false,
        message: "Conversation not found",
      });
    }

    const membership = await checkWorkspaceAccess(
      conversation.workspaceId,
      req.user._id
    );

    if (!membership) {
      return res.status(403).json({
        success: false,
        message: "You do not have access to this conversation",
      });
    }

    conversation.status = status;

    await conversation.save();

    return res.status(200).json({
      success: true,
      message: "Conversation status updated successfully",
      conversation,
    });
  } catch (error) {
    console.error("Update Conversation Status Error:", error.message);

    return res.status(500).json({
      success: false,
      message: "Unable to update conversation status",
    });
  }
};

// CREATE PUBLIC CUSTOMER CONVERSATION
const createCustomerConversation = async (req, res) => {
  try {
    const {
      workspaceId,
      customerName,
      customerEmail,
      message,
    } = req.body;

    if (!workspaceId || !validateMessage(message)) {
      return res.status(400).json({
        success: false,
        message: "Workspace ID and a valid message are required",
      });
    }

    const workspaceCheck = await checkPublicWorkspace(workspaceId);

    if (workspaceCheck.error) {
      return res.status(workspaceCheck.status).json({
        success: false,
        message: workspaceCheck.error,
      });
    }

    if (
      customerName !== undefined &&
      (typeof customerName !== "string" ||
        customerName.trim().length > 100)
    ) {
      return res.status(400).json({
        success: false,
        message: "Customer name must not exceed 100 characters",
      });
    }

    if (
      customerEmail !== undefined &&
      customerEmail !== "" &&
      !isValidEmail(customerEmail.trim())
    ) {
      return res.status(400).json({
        success: false,
        message: "Please enter a valid customer email",
      });
    }

    const cleanMessage = message.trim();

    const conversation = await Conversation.create({
      workspaceId,
      customerName:
        typeof customerName === "string" && customerName.trim()
          ? customerName.trim()
          : "Guest",
      customerEmail:
        typeof customerEmail === "string"
          ? customerEmail.trim().toLowerCase()
          : "",
      source: "website",
      status: "Open",
      lastMessage: cleanMessage,
      lastMessageAt: new Date(),
    });

    const customerMessage = await Message.create({
      conversationId: conversation._id,
      workspaceId,
      senderType: "customer",
      message: cleanMessage,
    });

    let aiReply;
    let sources = [];

    try {
      const result = await generateChatbotReply(
        workspaceId,
        cleanMessage,
        conversation._id
      );

      aiReply = result.answer;
      sources = result.sources || [];
    } catch (error) {
      console.error("Customer Chat AI Error:", error.message);

      aiReply =
        "Sorry, I'm unable to respond right now. Please contact our support team for assistance.";
    }

    const aiMessage = await Message.create({
      conversationId: conversation._id,
      workspaceId,
      senderType: "ai",
      message: aiReply,
      sources,
    });

    conversation.lastMessage = aiReply;
    conversation.lastMessageAt = new Date();

    await conversation.save();

    return res.status(201).json({
      success: true,
      message: "Customer conversation created successfully",
      conversation,
      customerMessage,
      aiMessage,
    });
  } catch (error) {
    console.error("Create Customer Conversation Error:", error.message);

    return res.status(500).json({
      success: false,
      message: "Unable to create customer conversation",
    });
  }
};

// SEND PUBLIC CUSTOMER MESSAGE
const sendPublicCustomerMessage = async (req, res) => {
  try {
    const { conversationId, workspaceId, message } = req.body;

    if (!conversationId || !workspaceId || !validateMessage(message)) {
      return res.status(400).json({
        success: false,
        message: "Conversation ID, workspace ID and a valid message are required",
      });
    }

    if (!isValidId(conversationId)) {
      return res.status(400).json({
        success: false,
        message: "Invalid Conversation ID",
      });
    }

    const workspaceCheck = await checkPublicWorkspace(workspaceId);

    if (workspaceCheck.error) {
      return res.status(workspaceCheck.status).json({
        success: false,
        message: workspaceCheck.error,
      });
    }

    const conversation = await Conversation.findOne({
      _id: conversationId,
      workspaceId,
    });

    if (!conversation) {
      return res.status(404).json({
        success: false,
        message: "Conversation not found",
      });
    }

    if (["Resolved", "Closed"].includes(conversation.status)) {
      return res.status(400).json({
        success: false,
        message: "This conversation is closed. Please start a new conversation.",
      });
    }

    const cleanMessage = message.trim();

    const customerMessage = await Message.create({
      conversationId: conversation._id,
      workspaceId,
      senderType: "customer",
      message: cleanMessage,
    });

    let aiReply;
    let sources = [];

    try {
      const result = await generateChatbotReply(
        workspaceId,
        cleanMessage,
        conversation._id
      );

      aiReply = result.answer;
      sources = result.sources || [];
    } catch (error) {
      console.error("Public Chat AI Error:", error.message);

      aiReply =
        "Sorry, I'm unable to respond right now. Please contact our support team for assistance.";
    }

    const aiMessage = await Message.create({
      conversationId: conversation._id,
      workspaceId,
      senderType: "ai",
      message: aiReply,
      sources,
    });

    conversation.lastMessage = aiReply;
    conversation.lastMessageAt = new Date();

    await conversation.save();

    return res.status(200).json({
      success: true,
      message: "Message sent successfully",
      conversation,
      customerMessage,
      aiMessage,
    });
  } catch (error) {
    console.error("Send Public Customer Message Error:", error.message);

    return res.status(500).json({
      success: false,
      message: "Unable to send message",
    });
  }
};

module.exports = {
  getConversations,
  getConversationMessages,
  updateConversationStatus,
  createCustomerConversation,
  sendPublicCustomerMessage,
};
