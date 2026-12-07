
const Conversation = require("../models/Conversation");
const Message = require("../models/Message");
const Lead = require("../models/Lead");
const KnowledgeItem = require("../models/KnowledgeItem");
const WorkspaceMember = require("../models/WorkspaceMember");

const getDashboardAnalytics = async (req, res) => {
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

    const [
      totalConversations,
      openConversations,
      resolvedConversations,
      totalLeads,
      newLeads,
      qualifiedLeads,
      convertedLeads,
      totalMessages,
      totalKnowledgeItems,
    ] = await Promise.all([
      Conversation.countDocuments({ workspaceId }),
      Conversation.countDocuments({ workspaceId, status: "Open" }),
      Conversation.countDocuments({ workspaceId, status: "Resolved" }),
      Lead.countDocuments({ workspaceId }),
      Lead.countDocuments({ workspaceId, status: "New" }),
      Lead.countDocuments({ workspaceId, status: "Qualified" }),
      Lead.countDocuments({ workspaceId, status: "Converted" }),
      Message.countDocuments({ workspaceId }),
      KnowledgeItem.countDocuments({ workspaceId, active: true }),
    ]);

    res.status(200).json({
      success: true,
      analytics: {
        conversations: {
          total: totalConversations,
          open: openConversations,
          resolved: resolvedConversations,
        },
        leads: {
          total: totalLeads,
          new: newLeads,
          qualified: qualifiedLeads,
          converted: convertedLeads,
        },
        totalMessages,
        totalKnowledgeItems,
      },
    });
  } catch (error) {
    console.error("Dashboard Analytics Error:", error);

    res.status(500).json({
      success: false,
      message: "Failed to fetch dashboard analytics",
    });
  }
};

module.exports = { getDashboardAnalytics };
