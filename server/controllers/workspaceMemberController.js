
const mongoose = require("mongoose");
const createAuditLog = require("../utils/createAuditLog");
const WorkspaceMember = require("../models/WorkspaceMember");
const Workspace = require("../models/Workspace");
const User = require("../models/User");
const Conversation = require("../models/Conversation");
const Lead = require("../models/Lead");

// INVITE TEAM MEMBER
const inviteMember = async (req, res) => {
  try {
    const { workspaceId, email, role } = req.body;

    if (!workspaceId || !email?.trim()) {
      return res.status(400).json({
        success: false,
        message: "Workspace ID and email are required",
      });
    }

    if (!mongoose.isValidObjectId(workspaceId)) {
      return res.status(400).json({
        success: false,
        message: "Invalid workspace ID",
      });
    }

    const normalizedEmail = email.trim().toLowerCase();
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

    if (!emailRegex.test(normalizedEmail)) {
      return res.status(400).json({
        success: false,
        message: "Please enter a valid email address",
      });
    }

    const memberRole = role || "Support Agent";

    if (memberRole !== "Support Agent") {
      return res.status(400).json({
        success: false,
        message: "Only Support Agent role can be assigned through invitations",
      });
    }

    const ownerMembership = await WorkspaceMember.findOne({
      workspaceId,
      userId: req.user._id,
      role: "Owner",
      status: "Active",
    });

    if (!ownerMembership) {
      return res.status(403).json({
        success: false,
        message: "Only workspace owners can invite members",
      });
    }

    const workspace = await Workspace.findById(workspaceId);

    if (!workspace) {
      return res.status(404).json({
        success: false,
        message: "Workspace not found",
      });
    }

    const user = await User.findOne({
      email: normalizedEmail,
    });

    if (!user) {
      return res.status(404).json({
        success: false,
        message: "User not found. Ask them to register first.",
      });
    }

    if (user._id.toString() === req.user._id.toString()) {
      return res.status(400).json({
        success: false,
        message: "You are already the workspace owner",
      });
    }

    const existingMember = await WorkspaceMember.findOne({
      workspaceId,
      userId: user._id,
    });

    if (existingMember) {
      return res.status(409).json({
        success: false,
        message:
          existingMember.status === "Pending"
            ? "An invitation is already pending for this user"
            : "This user is already a workspace member",
      });
    }

    const member = await WorkspaceMember.create({
      workspaceId,
      userId: user._id,
      role: memberRole,
      status: "Pending",
      invitedBy: req.user._id,
    });
await createAuditLog({
  workspaceId,
  actorId: req.user._id,
  action: "TEAM_MEMBER_INVITED",
  resource: "WorkspaceMember",
  resourceId: member._id,
  description: `A team invitation was sent to ${normalizedEmail}`,
  metadata: {
    invitedEmail: normalizedEmail,
    role: memberRole,
  },
  req,
});
    return res.status(201).json({
      success: true,
      message: "Team member invited successfully",
      member,
    });
  } catch (error) {
    if (error.code === 11000) {
      return res.status(409).json({
        success: false,
        message: "This user already has a membership or invitation",
      });
    }

    console.error("Member Invitation Error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to invite team member",
    });
  }
};

// GET WORKSPACE MEMBERS
const getWorkspaceMembers = async (req, res) => {
  try {
    const { workspaceId } = req.params;

    if (!mongoose.isValidObjectId(workspaceId)) {
      return res.status(400).json({
        success: false,
        message: "Invalid workspace ID",
      });
    }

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

    const members = await WorkspaceMember.find({
      workspaceId,
    })
      .populate("userId", "fullName email")
      .populate("invitedBy", "fullName email")
      .sort({ createdAt: -1 });

    return res.status(200).json({
      success: true,
      count: members.length,
      members,
    });
  } catch (error) {
    console.error("Member Fetch Error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to fetch workspace members",
    });
  }
};

// ACCEPT TEAM INVITATION
const acceptInvitation = async (req, res) => {
  try {
    const { workspaceId } = req.params;

    if (!mongoose.isValidObjectId(workspaceId)) {
      return res.status(400).json({
        success: false,
        message: "Invalid workspace ID",
      });
    }

    const workspace = await Workspace.findById(workspaceId);

    if (!workspace) {
      return res.status(404).json({
        success: false,
        message: "Workspace not found",
      });
    }

    const invitation = await WorkspaceMember.findOne({
      workspaceId,
      userId: req.user._id,
      status: "Pending",
      role: "Support Agent",
    });

    if (!invitation) {
      return res.status(404).json({
        success: false,
        message: "No pending invitation found",
      });
    }

    invitation.status = "Active";
    await invitation.save();
    await createAuditLog({
  workspaceId,
  actorId: req.user._id,
  action: "TEAM_INVITATION_ACCEPTED",
  resource: "WorkspaceMember",
  resourceId: invitation._id,
  description: "A team member accepted their workspace invitation",
  metadata: {
    role: invitation.role,
  },
  req,
});

    return res.status(200).json({
      success: true,
      message: "Workspace invitation accepted successfully",
      member: invitation,
    });
  } catch (error) {
    console.error("Accept Invitation Error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to accept invitation",
    });
  }
};

// REMOVE TEAM MEMBER
const removeMember = async (req, res) => {
  try {
    const { workspaceId, memberId } = req.params;

    if (
      !mongoose.isValidObjectId(workspaceId) ||
      !mongoose.isValidObjectId(memberId)
    ) {
      return res.status(400).json({
        success: false,
        message: "Invalid workspace or member ID",
      });
    }

    const ownerMembership = await WorkspaceMember.findOne({
      workspaceId,
      userId: req.user._id,
      role: "Owner",
      status: "Active",
    });

    if (!ownerMembership) {
      return res.status(403).json({
        success: false,
        message: "Only workspace owners can remove members",
      });
    }

    const member = await WorkspaceMember.findOne({
      _id: memberId,
      workspaceId,
      role: "Support Agent",
    });

    if (!member) {
      return res.status(404).json({
        success: false,
        message: "Team member not found",
      });
    }

    // Remove the agent from existing conversation assignments.
    await Conversation.updateMany(
      {
        workspaceId,
        assignedTo: member.userId,
      },
      {
        $set: { assignedTo: null },
      }
    );

    // Remove the agent from existing lead assignments.
    await Lead.updateMany(
      {
        workspaceId,
        assignedTo: member.userId,
      },
      {
        $set: { assignedTo: null },
      }
    );

    // Delete the membership only after assignment cleanup.
    await WorkspaceMember.deleteOne({
      _id: member._id,
    });
await createAuditLog({
  workspaceId,
  actorId: req.user._id,
  action: "TEAM_MEMBER_REMOVED",
  resource: "WorkspaceMember",
  resourceId: member._id,
  description: "A team member was removed from the workspace",
  metadata: {
    removedUserId: member.userId,
    role: member.role,
  },
  req,
});
    return res.status(200).json({
      success: true,
      message:
        "Team member removed successfully. Their assigned leads and conversations are now unassigned.",
    });
  } catch (error) {
    console.error("Remove Member Error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to remove team member",
    });
  }
};

// GET MY PENDING INVITATIONS
const getMyInvitations = async (req, res) => {
  try {
    const invitations = await WorkspaceMember.find({
      userId: req.user._id,
      status: "Pending",
      role: "Support Agent",
    })
      .populate("workspaceId", "name industry")
      .populate("invitedBy", "fullName email")
      .sort({ createdAt: -1 });

    return res.status(200).json({
      success: true,
      count: invitations.length,
      invitations,
    });
  } catch (error) {
    console.error("Fetch Invitations Error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to fetch pending invitations",
    });
  }
};

module.exports = {
  inviteMember,
  getWorkspaceMembers,
  acceptInvitation,
  removeMember,
  getMyInvitations,
};
