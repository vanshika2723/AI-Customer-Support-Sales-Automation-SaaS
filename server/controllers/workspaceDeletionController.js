
const mongoose = require("mongoose");

const Workspace = require("../models/Workspace");
const WorkspaceMember = require("../models/WorkspaceMember");
const WorkspaceDeletionRequest = require("../models/WorkspaceDeletionRequest");
const createAuditLog = require("../utils/createAuditLog");

const isValidId = (id) =>
  typeof id === "string" &&
  /^[a-fA-F0-9]{24}$/.test(id) &&
  mongoose.Types.ObjectId.isValid(id);

// Verify workspace owner
const verifyWorkspaceOwner = async (workspaceId, userId) => {
  const workspace = await Workspace.findById(workspaceId);

  if (
    !workspace ||
    workspace.ownerId.toString() !== userId.toString()
  ) {
    return null;
  }

  const membership = await WorkspaceMember.findOne({
    workspaceId,
    userId,
    role: "Owner",
    status: "Active",
  });

  return membership ? workspace : null;
};

// CREATE DELETION REQUEST
const createDeletionRequest = async (req, res) => {
  try {
    const { workspaceId } = req.params;
    const { reason } = req.body;

    if (!isValidId(workspaceId)) {
      return res.status(400).json({
        success: false,
        message: "Invalid Workspace ID",
      });
    }

    if (!reason || !reason.trim()) {
      return res.status(400).json({
        success: false,
        message: "Please provide a reason for deletion.",
      });
    }

    if (reason.trim().length > 1000) {
      return res.status(400).json({
        success: false,
        message: "Reason cannot exceed 1000 characters.",
      });
    }

    const workspace = await verifyWorkspaceOwner(
      workspaceId,
      req.user._id
    );

    if (!workspace) {
      return res.status(403).json({
        success: false,
        message: "Only the workspace owner can request deletion.",
      });
    }

    const existingRequest = await WorkspaceDeletionRequest.findOne({
      workspaceId,
      status: "Pending",
    });

    if (existingRequest) {
      return res.status(409).json({
        success: false,
        message: "A pending deletion request already exists.",
      });
    }

    const request = await WorkspaceDeletionRequest.create({
      workspaceId,
      requestedBy: req.user._id,
      reason: reason.trim(),
    });

    // Audit log: deletion request created
    await createAuditLog({
      workspaceId,
      actorId: req.user._id,
      action: "WORKSPACE_DELETION_REQUESTED",
      resource: "WorkspaceDeletionRequest",
      resourceId: request._id,
      description: `A deletion request was submitted for workspace "${workspace.name}"`,
      metadata: {
        status: request.status,
      },
      req,
    });

    return res.status(201).json({
      success: true,
      message: "Workspace deletion request submitted successfully.",
      request,
    });
  } catch (error) {
    console.error("Create Deletion Request Error:", error.message);

    return res.status(500).json({
      success: false,
      message: "Failed to submit deletion request.",
    });
  }
};

// GET WORKSPACE DELETION REQUESTS
const getDeletionRequests = async (req, res) => {
  try {
    const { workspaceId } = req.params;

    if (!isValidId(workspaceId)) {
      return res.status(400).json({
        success: false,
        message: "Invalid Workspace ID",
      });
    }

    const workspace = await verifyWorkspaceOwner(
      workspaceId,
      req.user._id
    );

    if (!workspace) {
      return res.status(403).json({
        success: false,
        message: "Only the workspace owner can view deletion requests.",
      });
    }

    const requests = await WorkspaceDeletionRequest.find({
      workspaceId,
    })
      .populate("requestedBy", "fullName email")
      .populate("reviewedBy", "fullName email")
      .sort({ createdAt: -1 })
      .lean();

    return res.status(200).json({
      success: true,
      requests,
    });
  } catch (error) {
    console.error("Get Deletion Requests Error:", error.message);

    return res.status(500).json({
      success: false,
      message: "Failed to fetch deletion requests.",
    });
  }
};

// CANCEL PENDING DELETION REQUEST
const cancelDeletionRequest = async (req, res) => {
  try {
    const { workspaceId, requestId } = req.params;

    if (!isValidId(workspaceId) || !isValidId(requestId)) {
      return res.status(400).json({
        success: false,
        message: "Invalid Workspace or Request ID.",
      });
    }

    const workspace = await verifyWorkspaceOwner(
      workspaceId,
      req.user._id
    );

    if (!workspace) {
      return res.status(403).json({
        success: false,
        message: "Only the workspace owner can cancel this request.",
      });
    }

    const request = await WorkspaceDeletionRequest.findOne({
      _id: requestId,
      workspaceId,
      requestedBy: req.user._id,
      status: "Pending",
    });

    if (!request) {
      return res.status(404).json({
        success: false,
        message: "Pending deletion request not found.",
      });
    }

    request.status = "Cancelled";
    await request.save();

    // Audit log: deletion request cancelled
    await createAuditLog({
      workspaceId,
      actorId: req.user._id,
      action: "WORKSPACE_DELETION_REQUEST_CANCELLED",
      resource: "WorkspaceDeletionRequest",
      resourceId: request._id,
      description: `A deletion request for workspace "${workspace.name}" was cancelled`,
      metadata: {
        status: request.status,
      },
      req,
    });

    return res.status(200).json({
      success: true,
      message: "Deletion request cancelled successfully.",
      request,
    });
  } catch (error) {
    console.error("Cancel Deletion Request Error:", error.message);

    return res.status(500).json({
      success: false,
      message: "Failed to cancel deletion request.",
    });
  }
};

module.exports = {
  createDeletionRequest,
  getDeletionRequests,
  cancelDeletionRequest,
};
