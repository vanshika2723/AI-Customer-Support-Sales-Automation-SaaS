
const mongoose = require("mongoose");

const conversationSchema = new mongoose.Schema(
  {
    workspaceId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Workspace",
      required: true,
      index: true,
    },

    customerName: {
      type: String,
      trim: true,
      maxlength: 100,
      default: "Guest",
    },

    customerEmail: {
      type: String,
      trim: true,
      lowercase: true,
      default: "",
    },

    status: {
      type: String,
      enum: ["Open", "Pending", "Resolved", "Closed"],
      default: "Open",
      index: true,
    },

    assignedTo: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      default: null,
    },

    source: {
      type: String,
      enum: ["website", "dashboard", "other"],
      default: "website",
    },

    lastMessage: {
      type: String,
      trim: true,
      default: "",
    },

    lastMessageAt: {
      type: Date,
      default: Date.now,
    },
  },
  { timestamps: true }
);

// Workspace conversation filtering and recent activity sorting
conversationSchema.index({
  workspaceId: 1,
  status: 1,
  lastMessageAt: -1,
});

// Assigned agent conversation filtering
conversationSchema.index({
  workspaceId: 1,
  assignedTo: 1,
  lastMessageAt: -1,
});

// Workspace conversation history sorting
conversationSchema.index({
  workspaceId: 1,
  createdAt: -1,
});

const Conversation = mongoose.model(
  "Conversation",
  conversationSchema
);

module.exports = Conversation;
