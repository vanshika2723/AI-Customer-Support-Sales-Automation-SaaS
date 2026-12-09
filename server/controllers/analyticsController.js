
const mongoose = require("mongoose");

const Conversation = require("../models/Conversation");
const Message = require("../models/Message");
const Lead = require("../models/Lead");
const KnowledgeItem = require("../models/KnowledgeItem");
const WorkspaceMember = require("../models/WorkspaceMember");
const AIUsage = require("../models/AIUsage");

const { getAIUsageStatus } = require("../utils/gemini");

const isValidId = (id) => mongoose.Types.ObjectId.isValid(id);

// Convert an India calendar date to its exact UTC boundary.
// India is UTC +05:30.
const indiaDateToUTC = (dateString) => {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(dateString);

  if (!match) {
    throw new Error("Invalid date. Use YYYY-MM-DD format.");
  }

  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);

  const date = new Date(Date.UTC(year, month - 1, day));

  if (
    date.getUTCFullYear() !== year ||
    date.getUTCMonth() !== month - 1 ||
    date.getUTCDate() !== day
  ) {
    throw new Error("Invalid calendar date.");
  }

  // India midnight = previous day 18:30 UTC.
  return new Date(date.getTime() - 330 * 60 * 1000);
};

// Build date filter using Asia/Kolkata calendar boundaries.
const buildDateFilter = (startDate, endDate) => {
  const filter = {};

  if (startDate) {
    filter.$gte = indiaDateToUTC(startDate);
  }

  if (endDate) {
    const end = indiaDateToUTC(endDate);

    // Exclusive end boundary: midnight after the selected end date.
    end.setUTCDate(end.getUTCDate() + 1);

    filter.$lt = end;
  }

  if (filter.$gte && filter.$lt && filter.$gte >= filter.$lt) {
    throw new Error("startDate must be before or equal to endDate.");
  }

  return filter;
};

// Build monthly AI usage history for the previous 6 months.
const getAIUsageHistory = async (workspaceObjectId) => {
  const now = new Date();

  const sixMonthsAgo = new Date(
    Date.UTC(now.getUTCFullYear(), now.getUTCMonth() - 5, 1)
  );

  const nextMonthStart = new Date(
    Date.UTC(now.getUTCFullYear(), now.getUTCMonth() + 1, 1)
  );

  const history = await AIUsage.aggregate([
    {
      $match: {
        workspaceId: workspaceObjectId,
        requestType: "chat",
        createdAt: {
          $gte: sixMonthsAgo,
          $lt: nextMonthStart,
        },
      },
    },
    {
      $group: {
        _id: {
          year: { $year: "$createdAt" },
          month: { $month: "$createdAt" },
        },
        requests: { $sum: 1 },
        successfulRequests: {
          $sum: {
            $cond: [{ $eq: ["$status", "Success"] }, 1, 0],
          },
        },
        failedRequests: {
          $sum: {
            $cond: [{ $eq: ["$status", "Failed"] }, 1, 0],
          },
        },
        inputTokens: { $sum: "$inputTokens" },
        outputTokens: { $sum: "$outputTokens" },
        totalTokens: { $sum: "$totalTokens" },
      },
    },
    {
      $sort: {
        "_id.year": 1,
        "_id.month": 1,
      },
    },
  ]);

  const historyMap = new Map(
    history.map((item) => [
      `${item._id.year}-${item._id.month}`,
      item,
    ])
  );

  const result = [];

  for (let i = 0; i < 6; i++) {
    const monthDate = new Date(
      Date.UTC(
        sixMonthsAgo.getUTCFullYear(),
        sixMonthsAgo.getUTCMonth() + i,
        1
      )
    );

    const year = monthDate.getUTCFullYear();
    const month = monthDate.getUTCMonth() + 1;

    const item = historyMap.get(`${year}-${month}`);

    result.push({
      month: monthDate.toLocaleString("en-US", {
        month: "short",
        timeZone: "UTC",
      }),
      year,
      requests: item?.requests || 0,
      successfulRequests: item?.successfulRequests || 0,
      failedRequests: item?.failedRequests || 0,
      inputTokens: item?.inputTokens || 0,
      outputTokens: item?.outputTokens || 0,
      totalTokens: item?.totalTokens || 0,
    });
  }

  return result;
};

const getDashboardAnalytics = async (req, res) => {
  try {
    const { workspaceId } = req.params;
    const { startDate, endDate } = req.query;

    if (!workspaceId || !isValidId(workspaceId)) {
      return res.status(400).json({
        success: false,
        message: "Valid Workspace ID is required",
      });
    }

    const workspaceObjectId = new mongoose.Types.ObjectId(workspaceId);

    const membership = await WorkspaceMember.findOne({
      workspaceId: workspaceObjectId,
      userId: req.user._id,
      status: "Active",
    });

    if (!membership) {
      return res.status(403).json({
        success: false,
        message: "You do not have access to this workspace",
      });
    }

    let dateFilter;

    try {
      dateFilter = buildDateFilter(startDate, endDate);
    } catch (error) {
      return res.status(400).json({
        success: false,
        message: error.message,
      });
    }

    const conversationFilter = {
      workspaceId: workspaceObjectId,
    };

    const leadFilter = {
      workspaceId: workspaceObjectId,
    };

    const messageFilter = {
      workspaceId: workspaceObjectId,
    };

    const knowledgeFilter = {
      workspaceId: workspaceObjectId,
      active: true,
    };

    const usageFilter = {
      workspaceId: workspaceObjectId,
      requestType: "chat",
    };

    if (Object.keys(dateFilter).length > 0) {
      conversationFilter.createdAt = dateFilter;
      leadFilter.createdAt = dateFilter;
      messageFilter.createdAt = dateFilter;
      knowledgeFilter.createdAt = dateFilter;
      usageFilter.createdAt = dateFilter;
    }

    const [
      totalConversations,
      openConversations,
      resolvedConversations,
      totalLeads,
      newLeads,
      contactedLeads,
      qualifiedLeads,
      convertedLeads,
      lostLeads,
      totalMessages,
      totalKnowledgeItems,
      totalAIResponses,
      fallbackResponses,
      usageSummary,
      failedAIRequests,
      monthlyAIUsage,
      aiUsageHistory,
    ] = await Promise.all([
      Conversation.countDocuments(conversationFilter),

      Conversation.countDocuments({
        ...conversationFilter,
        status: "Open",
      }),

      Conversation.countDocuments({
        ...conversationFilter,
        status: "Resolved",
      }),

      Lead.countDocuments(leadFilter),

      Lead.countDocuments({
        ...leadFilter,
        status: "New",
      }),

      Lead.countDocuments({
        ...leadFilter,
        status: "Contacted",
      }),

      Lead.countDocuments({
        ...leadFilter,
        status: "Qualified",
      }),

      Lead.countDocuments({
        ...leadFilter,
        status: "Converted",
      }),

      Lead.countDocuments({
        ...leadFilter,
        status: "Lost",
      }),

      Message.countDocuments(messageFilter),

      KnowledgeItem.countDocuments(knowledgeFilter),

      Message.countDocuments({
        ...messageFilter,
        senderType: "ai",
      }),

      Message.countDocuments({
        ...messageFilter,
        senderType: "ai",
        isFallback: true,
      }),

      AIUsage.aggregate([
        {
          $match: usageFilter,
        },
        {
          $group: {
            _id: null,
            totalRequests: { $sum: 1 },
            successfulRequests: {
              $sum: {
                $cond: [{ $eq: ["$status", "Success"] }, 1, 0],
              },
            },
            totalInputTokens: { $sum: "$inputTokens" },
            totalOutputTokens: { $sum: "$outputTokens" },
            totalTokens: { $sum: "$totalTokens" },
          },
        },
      ]),

      AIUsage.countDocuments({
        ...usageFilter,
        status: "Failed",
      }),

      getAIUsageStatus(workspaceId),

      getAIUsageHistory(workspaceObjectId),
    ]);

    const conversionRate =
      totalLeads > 0
        ? Number(((convertedLeads / totalLeads) * 100).toFixed(2))
        : 0;

    const fallbackRate =
      totalAIResponses > 0
        ? Number(
            ((fallbackResponses / totalAIResponses) * 100).toFixed(2)
          )
        : 0;

    const usage = usageSummary[0] || {
      totalRequests: 0,
      successfulRequests: 0,
      failedRequests: 0,
      totalInputTokens: 0,
      totalOutputTokens: 0,
      totalTokens: 0,
    };

    return res.status(200).json({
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
          contacted: contactedLeads,
          qualified: qualifiedLeads,
          converted: convertedLeads,
          lost: lostLeads,
          conversionRate,

          conversionSummary: {
            totalLeads,
            convertedLeads,
            conversionRate,
          },
        },

        aiUsage: {
          totalRequests: usage.totalRequests,
          successfulRequests: usage.successfulRequests,
          failedRequests: failedAIRequests,
          totalInputTokens: usage.totalInputTokens,
          totalOutputTokens: usage.totalOutputTokens,
          totalTokens: usage.totalTokens,
        },

        monthlyAIUsage,
        aiUsageHistory,

        fallback: {
          totalAIResponses,
          fallbackResponses,
          fallbackRate,
        },

        totalMessages,
        totalKnowledgeItems,

        dateRange: {
          startDate: startDate || null,
          endDate: endDate || null,
          timezone: "Asia/Kolkata",
        },
      },
    });
  } catch (error) {
    console.error("Dashboard Analytics Error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to fetch dashboard analytics",
    });
  }
};

module.exports = {
  getDashboardAnalytics,
};
