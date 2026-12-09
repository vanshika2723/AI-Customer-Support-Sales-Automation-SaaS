const mongoose = require("mongoose");

const AuditLog = require("../models/AuditLog");
const Workspace = require("../models/Workspace");
const WorkspaceMember = require("../models/WorkspaceMember");

const isValidId = (id) => mongoose.Types.ObjectId.isValid(id);

// VERIFY ACTIVE WORKSPACE MEMBER
const verifyWorkspaceMember = async (workspaceId, userId) => {
  const workspace = await Workspace.findById(workspaceId);

  if (!workspace) return null;

  const membership = await WorkspaceMember.findOne({
    workspaceId,
    userId,
    status: "Active",
  });

  return membership ? { workspace, membership } : null;
};

// GET WORKSPACE AUDIT LOGS
const getAuditLogs = async (req, res) => {
  try {
    const { workspaceId } = req.params;
    const {
      page = 1,
      limit = 20,
      action,
      startDate,
      endDate,
    } = req.query;

    if (!isValidId(workspaceId)) {
      return res.status(400).json({
        success: false,
        message: "Invalid Workspace ID.",
      });
    }

    const access = await verifyWorkspaceMember(
      workspaceId,
      req.user._id
    );

    if (!access) {
      return res.status(403).json({
        success: false,
        message: "You do not have access to these audit logs.",
      });
    }

    const currentPage = Math.max(1, Number(page) || 1);
    const pageSize = Math.min(100, Math.max(1, Number(limit) || 20));

    const filter = {
      workspaceId,
    };

    if (action) {
      filter.action = action;
    }

    if (startDate || endDate) {
      filter.createdAt = {};

      if (startDate) {
        const start = new Date(startDate);

        if (Number.isNaN(start.getTime())) {
          return res.status(400).json({
            success: false,
            message: "Invalid start date.",
          });
        }

        filter.createdAt.$gte = start;
      }

      if (endDate) {
        const end = new Date(endDate);

        if (Number.isNaN(end.getTime())) {
          return res.status(400).json({
            success: false,
            message: "Invalid end date.",
          });
        }

        filter.createdAt.$lte = end;
      }
    }

    const [logs, total] = await Promise.all([
      AuditLog.find(filter)
        .populate("actorId", "fullName email")
        .sort({ createdAt: -1 })
        .skip((currentPage - 1) * pageSize)
        .limit(pageSize)
        .lean(),

      AuditLog.countDocuments(filter),
    ]);

    return res.status(200).json({
      success: true,
      logs,
      pagination: {
        total,
        page: currentPage,
        limit: pageSize,
        totalPages: Math.ceil(total / pageSize),
      },
    });
  } catch (error) {
    console.error("Get Audit Logs Error:", error.message);

    return res.status(500).json({
      success: false,
      message: "Failed to fetch audit logs.",
    });
  }
};

module.exports = {
  getAuditLogs,
};