
const mongoose = require("mongoose");

const Lead = require("../models/Lead");
const Conversation = require("../models/Conversation");
const Message = require("../models/Message");
const WorkspaceMember = require("../models/WorkspaceMember");
const Workspace = require("../models/Workspace");
const ChatbotConfig = require("../models/ChatbotConfig");

const createAuditLog = require("../utils/createAuditLog");

const { generateChatbotReply } = require("../utils/chatbotService");
const { getAIUsageStatus } = require("../utils/gemini");

const ALLOWED_STATUSES = ["Open", "Pending", "Resolved", "Closed"];
const MAX_MESSAGE_LENGTH = 5000;

const HANDOFF_REPLY =
  "Your request has been forwarded to our support team. A human support agent can follow up with you here.";

const isValidId = (id) =>
  typeof id === "string" &&
  /^[a-fA-F0-9]{24}$/.test(id) &&
  mongoose.Types.ObjectId.isValid(id);

const isValidEmail = (email) =>
  typeof email === "string" &&
  email.length <= 254 &&
  /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);

const validateMessage = (message) =>
  typeof message === "string" &&
  message.trim().length > 0 &&
  message.trim().length <= MAX_MESSAGE_LENGTH;

// SAFELY RETRIEVE AI USAGE STATUS
const getSafeAIUsageStatus = async (workspaceId) => {
  try {
    return await getAIUsageStatus(workspaceId);
  } catch (error) {
    console.error("AI Usage Status Error:", error.message);
    return null;
  }
};

// DETECT HUMAN HANDOFF REQUEST
const isHumanHandoffRequest = (message) => {
  const text = message.toLowerCase().trim();

  const handoffPatterns = [
    /\b(speak|talk|chat|connect|transfer|forward|escalate)\b.{0,70}\b(human|agent|person|representative|support team|customer service)\b/,
    /\b(human|live|real)\s+(support\s+)?(agent|person|representative)\b/,
    /\b(support|customer service)\s+(agent|representative|person)\b/,
    /\b(i want|i need|let me speak|please connect|can i speak|could i speak)\b.{0,70}\b(human|agent|person|representative)\b/,
    /\b(speak to|talk to|speak with|talk with)\s+(a\s+)?(real\s+)?(human|person|agent|representative)\b/,
    /\b(human assistance|human support|live support|live agent)\b/,
    /\b(speak to someone|talk to someone|real person)\b/,
  ];

  return handoffPatterns.some((pattern) => pattern.test(text));
};

// CHECK WORKSPACE ACCESS
const checkWorkspaceAccess = async (workspaceId, userId) => {
  return WorkspaceMember.findOne({
    workspaceId,
    userId,
    status: "Active",
  });
};

// CREATE OR UPDATE LEAD FROM CHATBOT CONVERSATION
const captureChatbotLead = async (conversation) => {
  try {
    const name = conversation.customerName?.trim();
    const email = conversation.customerEmail?.trim().toLowerCase();
    const phone = conversation.customerPhone?.trim();

    if (!name || name === "Guest" || !isValidEmail(email)) {
      return null;
    }

    let lead = await Lead.findOne({
      workspaceId: conversation.workspaceId,
      email,
    });

    if (lead) {
      lead.name = name;

      if (phone) {
        lead.phone = phone;
      }

      if (lead.source !== "manual") {
        lead.source = "chatbot";
      }

      await lead.save();
    } else {
      lead = await Lead.create({
        workspaceId: conversation.workspaceId,
        name,
        email,
        phone: phone || "",
        source: "chatbot",
        status: "New",
      });
    }

    conversation.leadId = lead._id;
    await conversation.save();

    return lead;
  } catch (error) {
    console.error("Chatbot Lead Capture Error:", error.message);
    return null;
  }
};

// VERIFY PUBLIC WORKSPACE AND CHATBOT STATUS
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

// SAVE HANDOFF EVENT
const createHandoff = async (conversation, workspaceId, req = null) => {
  const previousStatus = conversation.status;

  conversation.status = "Pending";
  conversation.lastMessage = HANDOFF_REPLY;
  conversation.lastMessageAt = new Date();

  await conversation.save();

  await createAuditLog({
    workspaceId,
    actorId: req?.user?._id || null,
    action: "HANDOFF_REQUESTED",
    resource: "Conversation",
    resourceId: conversation._id,
    description: "Customer requested human support",
    metadata: {
      previousStatus,
      newStatus: "Pending",
      customerName: conversation.customerName,
    },
    req,
  });

  const systemMessage = await Message.create({
    conversationId: conversation._id,
    workspaceId,
    senderType: "system",
    message: "Human support requested. This conversation is awaiting an agent.",
    isFallback: false,
  });

  const aiMessage = await Message.create({
    conversationId: conversation._id,
    workspaceId,
    senderType: "ai",
    message: HANDOFF_REPLY,
    sources: [],
    isFallback: false,
  });

  return { systemMessage, aiMessage };
};

// HANDLE AI USAGE LIMIT ERROR
const handleAIUsageLimitError = async (
  res,
  error,
  conversation,
  customerMessage
) => {
  if (error.code !== "AI_USAGE_LIMIT_EXCEEDED") {
    return false;
  }

  const aiUsage =
    error.usageStatus ||
    (await getSafeAIUsageStatus(conversation.workspaceId));

  return res.status(429).json({
    success: false,
    code: error.code,
    limitType: error.limitType,
    message: error.message,
    aiUsage,
    conversationId: conversation._id,
    conversation,
    customerMessage,
  });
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

    const previousStatus = conversation.status;

    conversation.status = status;
    await conversation.save();

    if (previousStatus !== status) {
      await createAuditLog({
        workspaceId: conversation.workspaceId,
        actorId: req.user._id,
        action: "CONVERSATION_STATUS_UPDATED",
        resource: "Conversation",
        resourceId: conversation._id,
        description: `Conversation status changed from ${previousStatus} to ${status}`,
        metadata: {
          previousStatus,
          newStatus: status,
        },
        req,
      });
    }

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

// ASSIGN CONVERSATION TO SUPPORT AGENT
const assignConversation = async (req, res) => {
  try {
    const { conversationId } = req.params;
    const { assignedTo } = req.body;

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

    const requesterMembership = await checkWorkspaceAccess(
      conversation.workspaceId,
      req.user._id
    );

    if (!requesterMembership) {
      return res.status(403).json({
        success: false,
        message: "You do not have access to this conversation",
      });
    }

    if (requesterMembership.role !== "Owner") {
      return res.status(403).json({
        success: false,
        message: "Only workspace owners can assign conversations",
      });
    }

    const previousAssignedTo = conversation.assignedTo
      ? conversation.assignedTo.toString()
      : null;

    if (assignedTo === null || assignedTo === "") {
      conversation.assignedTo = null;
    } else {
      if (!isValidId(assignedTo)) {
        return res.status(400).json({
          success: false,
          message: "Invalid Support Agent ID",
        });
      }

      const agentMembership = await WorkspaceMember.findOne({
        workspaceId: conversation.workspaceId,
        userId: assignedTo,
        role: "Support Agent",
        status: "Active",
      });

      if (!agentMembership) {
        return res.status(400).json({
          success: false,
          message: "Selected user is not an active Support Agent",
        });
      }

      conversation.assignedTo = assignedTo;
    }

    await conversation.save();

    const newAssignedTo = conversation.assignedTo
      ? conversation.assignedTo.toString()
      : null;

    if (previousAssignedTo !== newAssignedTo) {
      await createAuditLog({
        workspaceId: conversation.workspaceId,
        actorId: req.user._id,
        action: newAssignedTo
          ? "CONVERSATION_ASSIGNED"
          : "CONVERSATION_UNASSIGNED",
        resource: "Conversation",
        resourceId: conversation._id,
        description: newAssignedTo
          ? "Conversation was assigned to a support agent"
          : "Conversation was unassigned from its support agent",
        metadata: {
          previousAssignedTo,
          assignedTo: newAssignedTo,
        },
        req,
      });
    }

    const updatedConversation = await Conversation.findById(
      conversationId
    ).populate("assignedTo", "fullName email");

    return res.status(200).json({
      success: true,
      message: assignedTo
        ? "Conversation assigned successfully"
        : "Conversation unassigned successfully",
      conversation: updatedConversation,
    });
  } catch (error) {
    console.error("Assign Conversation Error:", error.message);

    return res.status(500).json({
      success: false,
      message: "Unable to assign conversation",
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
      customerPhone,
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
      (typeof customerEmail !== "string" ||
        !isValidEmail(customerEmail.trim()))
    ) {
      return res.status(400).json({
        success: false,
        message: "Please enter a valid customer email",
      });
    }

    if (
      customerPhone !== undefined &&
      (typeof customerPhone !== "string" ||
        customerPhone.trim().length > 20)
    ) {
      return res.status(400).json({
        success: false,
        message: "Customer phone must not exceed 20 characters",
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
      customerPhone:
        typeof customerPhone === "string"
          ? customerPhone.trim()
          : "",
      source: "chatbot",
      status: "Open",
      lastMessage: cleanMessage,
      lastMessageAt: new Date(),
    });

    await createAuditLog({
      workspaceId,
      actorId: null,
      action: "CONVERSATION_CREATED",
      resource: "Conversation",
      resourceId: conversation._id,
      description: "A new customer conversation was created",
      metadata: {
        source: "chatbot",
        customerName: conversation.customerName,
      },
      req,
    });

    await captureChatbotLead(conversation);

    const customerMessage = await Message.create({
      conversationId: conversation._id,
      workspaceId,
      senderType: "customer",
      message: cleanMessage,
    });

    // HUMAN HANDOFF TAKES PRIORITY OVER AI USAGE LIMITS
    if (isHumanHandoffRequest(cleanMessage)) {
      const { systemMessage, aiMessage } = await createHandoff(
        conversation,
        workspaceId,
        req
      );

      const aiUsage = await getSafeAIUsageStatus(workspaceId);

      return res.status(201).json({
        success: true,
        handoffRequested: true,
        message: "Human support request created successfully",
        aiUsage,
        conversation,
        customerMessage,
        systemMessage,
        aiMessage,
      });
    }

    let aiReply;
    let sources = [];
    let isFallback = false;

    try {
      const result = await generateChatbotReply(
        workspaceId,
        cleanMessage,
        conversation._id
      );

      aiReply = result.answer;
      sources = result.sources || [];
      isFallback = result.fallback === true;
    } catch (error) {
      if (
        await handleAIUsageLimitError(
          res,
          error,
          conversation,
          customerMessage
        )
      ) {
        return;
      }

      console.error("Customer Chat AI Error:", error.message);

      aiReply =
        "Sorry, I'm unable to respond right now. Please contact our support team for assistance.";

      isFallback = true;
    }

    const aiMessage = await Message.create({
      conversationId: conversation._id,
      workspaceId,
      senderType: "ai",
      message: aiReply,
      sources,
      isFallback,
    });

    conversation.lastMessage = aiReply;
    conversation.lastMessageAt = new Date();

    await conversation.save();

    const aiUsage = await getSafeAIUsageStatus(workspaceId);

    return res.status(201).json({
      success: true,
      handoffRequested: false,
      message: "Customer conversation created successfully",
      aiUsage,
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
        message:
          "Conversation ID, workspace ID and a valid message are required",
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
        message:
          "This conversation is closed. Please start a new conversation.",
      });
    }

    const cleanMessage = message.trim();

    const customerMessage = await Message.create({
      conversationId: conversation._id,
      workspaceId,
      senderType: "customer",
      message: cleanMessage,
    });

    // HUMAN HANDOFF REMAINS AVAILABLE EVEN IF AI LIMIT IS REACHED
    if (isHumanHandoffRequest(cleanMessage)) {
      const { systemMessage, aiMessage } = await createHandoff(
        conversation,
        workspaceId,
        req
      );

      const aiUsage = await getSafeAIUsageStatus(workspaceId);

      return res.status(200).json({
        success: true,
        handoffRequested: true,
        message: "Human support request created successfully",
        aiUsage,
        conversation,
        customerMessage,
        systemMessage,
        aiMessage,
      });
    }

    let aiReply;
    let sources = [];
    let isFallback = false;

    try {
      const result = await generateChatbotReply(
        workspaceId,
        cleanMessage,
        conversation._id
      );

      aiReply = result.answer;
      sources = result.sources || [];
      isFallback = result.fallback === true;
    } catch (error) {
      if (
        await handleAIUsageLimitError(
          res,
          error,
          conversation,
          customerMessage
        )
      ) {
        return;
      }

      console.error("Public Chat AI Error:", error.message);

      aiReply =
        "Sorry, I'm unable to respond right now. Please contact our support team for assistance.";

      isFallback = true;
    }

    const aiMessage = await Message.create({
      conversationId: conversation._id,
      workspaceId,
      senderType: "ai",
      message: aiReply,
      sources,
      isFallback,
    });

    conversation.lastMessage = aiReply;
    conversation.lastMessageAt = new Date();

    await conversation.save();

    const aiUsage = await getSafeAIUsageStatus(workspaceId);

    return res.status(200).json({
      success: true,
      handoffRequested: false,
      message: "Message sent successfully",
      aiUsage,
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
  assignConversation,
};
