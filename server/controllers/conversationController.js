
const Conversation = require("../models/Conversation");
const Message = require("../models/Message");
const WorkspaceMember = require("../models/WorkspaceMember");
const Workspace = require("../models/Workspace");
const { generateChatbotReply } = require("../utils/chatbotService");
// Get all conversations for a workspace
const getConversations = async (req, res) => {
  try {
    const { workspaceId } = req.params;

    const membership = await WorkspaceMember.findOne({
      workspaceId,
      userId: req.user._id,
      status: "Active",
    });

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

// Get messages of a conversation
const getConversationMessages = async (req, res) => {
  try {
    const { conversationId } = req.params;

    const conversation = await Conversation.findById(conversationId);

    if (!conversation) {
      return res.status(404).json({
        success: false,
        message: "Conversation not found",
      });
    }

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

// Update conversation status
const updateConversationStatus = async (req, res) => {
  try {
    const { conversationId } = req.params;
    const { status } = req.body;

    const allowedStatuses = [
      "Open",
      "Pending",
      "Resolved",
      "Closed",
    ];

    if (!allowedStatuses.includes(status)) {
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

const createCustomerConversation = async (req, res) => {
  try {
    const {
      workspaceId,
      customerName,
      customerEmail,
      message,
    } = req.body;

    if (!workspaceId || !message?.trim()) {
      return res.status(400).json({
        success: false,
        message: "Workspace ID and message are required",
      });
    }

    if (message.trim().length > 5000) {
      return res.status(400).json({
        success: false,
        message: "Message cannot exceed 5000 characters",
      });
    }

    const workspace = await Workspace.findById(workspaceId);

    if (!workspace) {
      return res.status(404).json({
        success: false,
        message: "Workspace not found",
      });
    }

    const conversation = await Conversation.create({
      workspaceId,
      customerName: customerName?.trim() || "Guest",
      customerEmail: customerEmail?.trim().toLowerCase() || "",
      source: "website",
      status: "Open",
      lastMessage: message.trim(),
      lastMessageAt: new Date(),
    });

    const customerMessage = await Message.create({
      conversationId: conversation._id,
      workspaceId,
      senderType: "customer",
      message: message.trim(),
    });

    let aiReply;
    let sources = [];

    try {
      const result = await generateChatbotReply(
        workspaceId,
        message.trim()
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


module.exports = {
  getConversations,
  getConversationMessages,
  updateConversationStatus,
  createCustomerConversation,
};
