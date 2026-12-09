const mongoose = require("mongoose");

const auditLogSchema = new mongoose.Schema(
  {
    workspaceId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Workspace",
      required: true,
      index: true,
    },

    actorId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      default: null,
    },

    action: {
      type: String,
      required: true,
      trim: true,
      maxlength: 100,
    },

    resource: {
      type: String,
      required: true,
      trim: true,
      maxlength: 100,
    },

    resourceId: {
      type: mongoose.Schema.Types.ObjectId,
      default: null,
    },

    description: {
      type: String,
      required: true,
      trim: true,
      maxlength: 500,
    },

    metadata: {
      type: mongoose.Schema.Types.Mixed,
      default: {},
    },

    ipAddress: {
      type: String,
      default: "",
      maxlength: 100,
    },
  },
  { timestamps: true }
);

auditLogSchema.index({
  workspaceId: 1,
  createdAt: -1,
});

auditLogSchema.index({
  workspaceId: 1,
  action: 1,
  createdAt: -1,
});

module.exports = mongoose.model("AuditLog", auditLogSchema);