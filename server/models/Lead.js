
const mongoose = require("mongoose");

const leadSchema = new mongoose.Schema(
  {
    workspaceId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Workspace",
      required: true,
      index: true,
    },

    name: {
      type: String,
      required: [true, "Lead name is required"],
      trim: true,
      maxlength: 100,
    },

    email: {
      type: String,
      required: [true, "Lead email is required"],
      lowercase: true,
      trim: true,
    },

    phone: {
      type: String,
      trim: true,
      default: "",
    },

    company: {
      type: String,
      trim: true,
      default: "",
    },

    source: {
      type: String,
      enum: ["chatbot", "website", "manual", "other"],
      default: "chatbot",
    },

    status: {
      type: String,
      enum: ["New", "Contacted", "Qualified", "Converted", "Lost"],
      default: "New",
      index: true,
    },

    notes: {
      type: String,
      trim: true,
      maxlength: 2000,
      default: "",
    },

    assignedTo: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      default: null,
    },
  },
  { timestamps: true }
);

// Workspace-wise status filtering and recent leads
leadSchema.index({
  workspaceId: 1,
  status: 1,
  createdAt: -1,
});

// Assigned agent's leads
leadSchema.index({
  workspaceId: 1,
  assignedTo: 1,
  createdAt: -1,
});

// Workspace email lookup
leadSchema.index({
  workspaceId: 1,
  email: 1,
});

const Lead = mongoose.model("Lead", leadSchema);

module.exports = Lead;
