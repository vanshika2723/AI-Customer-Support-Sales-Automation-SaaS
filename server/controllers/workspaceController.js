
const mongoose = require("mongoose");
const createAuditLog = require("../utils/createAuditLog");
const Workspace = require("../models/Workspace");
const WorkspaceMember = require("../models/WorkspaceMember");
const KnowledgeItem = require("../models/KnowledgeItem");
const KnowledgeChunk = require("../models/KnowledgeChunk");
const Conversation = require("../models/Conversation");
const Message = require("../models/Message");
const Lead = require("../models/Lead");
const ChatbotConfig = require("../models/ChatbotConfig");
const AIUsage = require("../models/AIUsage");

const isValidId = (id) => mongoose.Types.ObjectId.isValid(id);

const isValidUrl = (value) => {
  try {
    const url = new URL(value);
    return ["http:", "https:"].includes(url.protocol);
  } catch {
    return false;
  }
};

const isValidEmail = (email) => {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
};

const isValidTimezone = (timezone) => {
  try {
    Intl.DateTimeFormat("en-US", {
      timeZone: timezone,
    });
    return true;
  } catch {
    return false;
  }
};

// OWNER AUTHORIZATION
const verifyWorkspaceOwner = async (workspaceId, userId) => {
  const [workspace, membership] = await Promise.all([
    Workspace.findById(workspaceId),
    WorkspaceMember.findOne({
      workspaceId,
      userId,
      role: "Owner",
      status: "Active",
    }),
  ]);

  if (
    !workspace ||
    !membership ||
    workspace.ownerId.toString() !== userId.toString()
  ) {
    return null;
  }

  return workspace;
};

// CREATE WORKSPACE
const createWorkspace = async (req, res) => {
  let session;

  try {
    const {
      name,
      industry,
      websiteUrl,
      timezone,
      supportEmail,
    } = req.body;

    if (
      typeof name !== "string" ||
      typeof industry !== "string" ||
      !name.trim() ||
      !industry.trim()
    ) {
      return res.status(400).json({
        success: false,
        message: "Business name and industry are required",
      });
    }

    if (name.trim().length > 100 || industry.trim().length > 100) {
      return res.status(400).json({
        success: false,
        message: "Name and industry cannot exceed 100 characters",
      });
    }

    if (
      websiteUrl !== undefined &&
      typeof websiteUrl !== "string"
    ) {
      return res.status(400).json({
        success: false,
        message: "Website URL must be a string",
      });
    }

    const normalizedWebsite = websiteUrl?.trim() || "";

    if (normalizedWebsite && !isValidUrl(normalizedWebsite)) {
      return res.status(400).json({
        success: false,
        message: "Please enter a valid HTTP or HTTPS website URL",
      });
    }

    if (
      supportEmail !== undefined &&
      typeof supportEmail !== "string"
    ) {
      return res.status(400).json({
        success: false,
        message: "Support email must be a string",
      });
    }

    const normalizedEmail =
      supportEmail?.trim().toLowerCase() || "";

    if (
      normalizedEmail &&
      (!isValidEmail(normalizedEmail) ||
        normalizedEmail.length > 254)
    ) {
      return res.status(400).json({
        success: false,
        message: "Please enter a valid support email",
      });
    }

    if (
      timezone !== undefined &&
      typeof timezone !== "string"
    ) {
      return res.status(400).json({
        success: false,
        message: "Timezone must be a string",
      });
    }

    const selectedTimezone =
      timezone?.trim() || "Asia/Kolkata";

    if (
      selectedTimezone.length > 100 ||
      !isValidTimezone(selectedTimezone)
    ) {
      return res.status(400).json({
        success: false,
        message: "Please select a valid timezone",
      });
    }

    session = await mongoose.startSession();

    let workspace;

    await session.withTransaction(async () => {
      [workspace] = await Workspace.create(
        [
          {
            name: name.trim(),
            industry: industry.trim(),
            websiteUrl: normalizedWebsite,
            timezone: selectedTimezone,
            supportEmail: normalizedEmail,
            ownerId: req.user._id,
          },
        ],
        { session }
      );

      await WorkspaceMember.create(
        [
          {
            workspaceId: workspace._id,
            userId: req.user._id,
            role: "Owner",
            status: "Active",
          },
        ],
        { session }
      );
    });
await createAuditLog({
  workspaceId: workspace._id,
  actorId: req.user._id,
  action: "WORKSPACE_CREATED",
  resource: "Workspace",
  resourceId: workspace._id,
  description: `Workspace "${workspace.name}" was created`,
  metadata: {
    industry: workspace.industry,
  },
  req,
});
    return res.status(201).json({
      success: true,
      message: "Workspace created successfully",
      workspace,
    });
  } catch (error) {
    console.error("Workspace Creation Error:", error.message);

    return res.status(500).json({
      success: false,
      message: "Failed to create workspace",
    });
  } finally {
    if (session) {
      await session.endSession();
    }
  }
};

// GET MY WORKSPACES
const getMyWorkspaces = async (req, res) => {
  try {
    const memberships = await WorkspaceMember.find({
      userId: req.user._id,
      status: "Active",
    }).populate("workspaceId");

    const workspaces = memberships
      .filter((member) => member.workspaceId)
      .map((member) => ({
        ...member.workspaceId.toObject(),
        role: member.role,
      }));

    return res.status(200).json({
      success: true,
      count: workspaces.length,
      workspaces,
    });
  } catch (error) {
    console.error("Workspace Fetch Error:", error.message);

    return res.status(500).json({
      success: false,
      message: "Failed to fetch workspaces",
    });
  }
};

// UPDATE WORKSPACE
const updateWorkspace = async (req, res) => {
  try {
    const { workspaceId } = req.params;

    if (!isValidId(workspaceId)) {
      return res.status(400).json({
        success: false,
        message: "Invalid Workspace ID",
      });
    }

    const {
      name,
      industry,
      websiteUrl,
      timezone,
      supportEmail,
    } = req.body;

    if (
      typeof name !== "string" ||
      typeof industry !== "string" ||
      !name.trim() ||
      !industry.trim()
    ) {
      return res.status(400).json({
        success: false,
        message: "Workspace name and industry are required",
      });
    }

    if (name.trim().length > 100 || industry.trim().length > 100) {
      return res.status(400).json({
        success: false,
        message: "Name and industry cannot exceed 100 characters",
      });
    }

    if (
      websiteUrl !== undefined &&
      typeof websiteUrl !== "string"
    ) {
      return res.status(400).json({
        success: false,
        message: "Website URL must be a string",
      });
    }

    const normalizedWebsite = websiteUrl?.trim() || "";

    if (normalizedWebsite && !isValidUrl(normalizedWebsite)) {
      return res.status(400).json({
        success: false,
        message: "Please enter a valid HTTP or HTTPS website URL",
      });
    }

    if (
      supportEmail !== undefined &&
      typeof supportEmail !== "string"
    ) {
      return res.status(400).json({
        success: false,
        message: "Support email must be a string",
      });
    }

    const normalizedEmail =
      supportEmail?.trim().toLowerCase() || "";

    if (
      normalizedEmail &&
      (!isValidEmail(normalizedEmail) ||
        normalizedEmail.length > 254)
    ) {
      return res.status(400).json({
        success: false,
        message: "Please enter a valid support email",
      });
    }

    if (
      timezone !== undefined &&
      typeof timezone !== "string"
    ) {
      return res.status(400).json({
        success: false,
        message: "Timezone must be a string",
      });
    }

    const selectedTimezone =
      timezone?.trim() || "Asia/Kolkata";

    if (
      selectedTimezone.length > 100 ||
      !isValidTimezone(selectedTimezone)
    ) {
      return res.status(400).json({
        success: false,
        message: "Please select a valid timezone",
      });
    }

    const workspace = await verifyWorkspaceOwner(
      workspaceId,
      req.user._id
    );

    if (!workspace) {
      return res.status(403).json({
        success: false,
        message: "Only workspace owners can update this workspace",
      });
    }

    workspace.name = name.trim();
    workspace.industry = industry.trim();
    workspace.websiteUrl = normalizedWebsite;
    workspace.timezone = selectedTimezone;
    workspace.supportEmail = normalizedEmail;

    await workspace.save();
    await createAuditLog({
  workspaceId: workspace._id,
  actorId: req.user._id,
  action: "WORKSPACE_UPDATED",
  resource: "Workspace",
  resourceId: workspace._id,
  description: `Workspace "${workspace.name}" settings were updated`,
  metadata: {
    updatedFields: [
      "name",
      "industry",
      "websiteUrl",
      "timezone",
      "supportEmail",
    ],
  },
  req,
});

    return res.status(200).json({
      success: true,
      message: "Workspace updated successfully",
      workspace,
    });
  } catch (error) {
    console.error("Workspace Update Error:", error.message);

    return res.status(500).json({
      success: false,
      message: "Failed to update workspace",
    });
  }
};

// UPDATE AI USAGE LIMITS
const updateAIUsageLimits = async (req, res) => {
  try {
    const { workspaceId } = req.params;

    if (!isValidId(workspaceId)) {
      return res.status(400).json({
        success: false,
        message: "Invalid Workspace ID",
      });
    }

    const {
      monthlyRequests,
      monthlyTokens,
      warningThreshold,
      enabled,
    } = req.body;

    const workspace = await verifyWorkspaceOwner(
      workspaceId,
      req.user._id
    );

    if (!workspace) {
      return res.status(403).json({
        success: false,
        message: "Only workspace owners can update AI usage limits",
      });
    }

    const validateLimit = (value, fieldName) => {
      if (
        typeof value !== "number" ||
        !Number.isSafeInteger(value) ||
        value < 0
      ) {
        return `${fieldName} must be a non-negative whole number. Use 0 for unlimited.`;
      }

      return null;
    };

    if (monthlyRequests !== undefined) {
      const validationError = validateLimit(
        monthlyRequests,
        "Monthly requests"
      );

      if (validationError) {
        return res.status(400).json({
          success: false,
          message: validationError,
        });
      }
    }

    if (monthlyTokens !== undefined) {
      const validationError = validateLimit(
        monthlyTokens,
        "Monthly tokens"
      );

      if (validationError) {
        return res.status(400).json({
          success: false,
          message: validationError,
        });
      }
    }

    if (
      warningThreshold !== undefined &&
      (
        typeof warningThreshold !== "number" ||
        !Number.isInteger(warningThreshold) ||
        warningThreshold < 1 ||
        warningThreshold > 100
      )
    ) {
      return res.status(400).json({
        success: false,
        message: "Warning threshold must be between 1 and 100",
      });
    }

    if (
      enabled !== undefined &&
      typeof enabled !== "boolean"
    ) {
      return res.status(400).json({
        success: false,
        message: "Enabled must be a boolean value",
      });
    }

    const currentLimits = workspace.usageLimits?.toObject
      ? workspace.usageLimits.toObject()
      : workspace.usageLimits || {};

    workspace.usageLimits = {
      monthlyRequests:
        monthlyRequests ?? currentLimits.monthlyRequests ?? 1000,
      monthlyTokens:
        monthlyTokens ?? currentLimits.monthlyTokens ?? 100000,
      warningThreshold:
        warningThreshold ?? currentLimits.warningThreshold ?? 80,
      enabled:
        enabled ?? currentLimits.enabled ?? true,
    };

    await workspace.save();
    await createAuditLog({
  workspaceId: workspace._id,
  actorId: req.user._id,
  action: "AI_USAGE_LIMITS_UPDATED",
  resource: "Workspace",
  resourceId: workspace._id,
  description: "Workspace AI usage limits were updated",
  metadata: {
    usageLimits: workspace.usageLimits,
  },
  req,
});

    return res.status(200).json({
      success: true,
      message: "AI usage limits updated successfully",
      usageLimits: workspace.usageLimits,
    });
  } catch (error) {
    console.error("AI Usage Limits Update Error:", error.message);

    return res.status(500).json({
      success: false,
      message: "Failed to update AI usage limits",
    });
  }
};

// EXPORT WORKSPACE DATA
const exportWorkspaceData = async (req, res) => {
  try {
    const { workspaceId } = req.params;

    if (!isValidId(workspaceId)) {
      return res.status(400).json({
        success: false,
        message: "Invalid Workspace ID",
      });
    }

    // Only the workspace Owner can export data
    const workspace = await verifyWorkspaceOwner(
      workspaceId,
      req.user._id
    );

    if (!workspace) {
      return res.status(403).json({
        success: false,
        message: "Only workspace owners can export workspace data",
      });
    }

    const [
      members,
      knowledgeItems,
      knowledgeChunks,
      conversations,
      messages,
      leads,
      chatbotConfigs,
      aiUsage,
    ] = await Promise.all([
      WorkspaceMember.find({ workspaceId: workspace._id })
        .populate("userId", "fullName email")
        .select("-__v")
        .lean(),

      KnowledgeItem.find({ workspaceId: workspace._id })
        .select("-__v")
        .lean(),

      KnowledgeChunk.find({ workspaceId: workspace._id })
        .select("-embedding -__v")
        .lean(),

      Conversation.find({ workspaceId: workspace._id })
        .select("-__v")
        .lean(),

      Message.find({ workspaceId: workspace._id })
        .select("-__v")
        .lean(),

      Lead.find({ workspaceId: workspace._id })
        .select("-__v")
        .lean(),

      ChatbotConfig.find({ workspaceId: workspace._id })
        .select("-__v")
        .lean(),

      AIUsage.find({ workspaceId: workspace._id })
        .select("-__v")
        .lean(),
    ]);

    const exportData = {
      exportInfo: {
        application: "VIRELEO Assist",
        workspaceId: workspace._id,
        workspaceName: workspace.name,
        exportedAt: new Date().toISOString(),
        exportedBy: req.user._id,
        formatVersion: "1.0",
      },

      workspace: workspace.toObject(),

      members,
      knowledgeBase: {
        items: knowledgeItems,
        chunks: knowledgeChunks,
      },

      conversations,
      messages,
      leads,
      chatbotConfigs,
      aiUsage,

      summary: {
        members: members.length,
        knowledgeItems: knowledgeItems.length,
        knowledgeChunks: knowledgeChunks.length,
        conversations: conversations.length,
        messages: messages.length,
        leads: leads.length,
        chatbotConfigs: chatbotConfigs.length,
        aiUsageRecords: aiUsage.length,
      },
    };

    const safeName = workspace.name
      .replace(/[^a-z0-9-_]/gi, "_")
      .slice(0, 60);

    const filename = `${safeName}_workspace_export_${Date.now()}.json`;

    res.setHeader(
      "Content-Type",
      "application/json; charset=utf-8"
    );

    res.setHeader(
      "Content-Disposition",
      `attachment; filename="${filename}"`
    );

    res.setHeader("Cache-Control", "no-store");

    return res.status(200).send(
      JSON.stringify(exportData, null, 2)
    );
  } catch (error) {
    console.error("Workspace Export Error:", error.message);

    return res.status(500).json({
      success: false,
      message: "Failed to export workspace data",
    });
  }
};

// DELETE WORKSPACE AND ASSOCIATED DATA
const deleteWorkspace = async (req, res) => {
  const { workspaceId } = req.params;

  if (!isValidId(workspaceId)) {
    return res.status(400).json({
      success: false,
      message: "Invalid Workspace ID",
    });
  }

  let session;

  try {
    const workspace = await verifyWorkspaceOwner(
      workspaceId,
      req.user._id
    );

    if (!workspace) {
      return res.status(403).json({
        success: false,
        message: "Only workspace owners can delete this workspace",
      });
    }

    session = await mongoose.startSession();

    await session.withTransaction(async () => {
      await Message.deleteMany({ workspaceId }, { session });
      await Conversation.deleteMany({ workspaceId }, { session });

      await KnowledgeChunk.deleteMany({ workspaceId }, { session });
      await KnowledgeItem.deleteMany({ workspaceId }, { session });

      await Lead.deleteMany({ workspaceId }, { session });
      await ChatbotConfig.deleteMany({ workspaceId }, { session });

      await AIUsage.deleteMany({ workspaceId }, { session });

      await WorkspaceMember.deleteMany({ workspaceId }, { session });
      await Workspace.deleteOne({ _id: workspaceId }, { session });
    });

    return res.status(200).json({
      success: true,
      message: "Workspace and its associated data deleted successfully",
    });
  } catch (error) {
    console.error("Workspace Deletion Error:", error.message);

    return res.status(500).json({
      success: false,
      message: "Failed to delete workspace and its associated data",
    });
  } finally {
    if (session) {
      await session.endSession();
    }
  }
};

module.exports = {
  createWorkspace,
  getMyWorkspaces,
  updateWorkspace,
  updateAIUsageLimits,
  exportWorkspaceData,
  deleteWorkspace,
};