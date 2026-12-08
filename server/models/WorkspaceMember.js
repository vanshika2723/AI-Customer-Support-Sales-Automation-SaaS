
const mongoose = require("mongoose");

const workspaceMemberSchema = new mongoose.Schema(
  {
    workspaceId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Workspace",
      required: true,
    },

    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },

    role: {
      type: String,
      enum: ["Owner", "Support Agent"],
      default: "Support Agent",
      required: true,
    },

    status: {
      type: String,
      enum: ["Active", "Pending"],
      default: "Pending",
    },

    invitedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      default: null,
    },
  },
  {
    timestamps: true,
  }
);

// One membership per user in a workspace
workspaceMemberSchema.index(
  { workspaceId: 1, userId: 1 },
  { unique: true }
);

// Find workspace members efficiently
workspaceMemberSchema.index({
  workspaceId: 1,
  status: 1,
});

const WorkspaceMember = mongoose.model(
  "WorkspaceMember",
  workspaceMemberSchema
);

module.exports = WorkspaceMember;
