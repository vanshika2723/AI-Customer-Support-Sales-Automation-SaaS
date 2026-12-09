
const mongoose = require("mongoose");

const aiUsageSchema = new mongoose.Schema(
  {
    workspaceId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Workspace",
      required: true,
      index: true,
    },

    requestType: {
      type: String,
      enum: ["chat", "embedding"],
      default: "chat",
    },

    model: {
      type: String,
      trim: true,
      default: "",
    },

    inputTokens: {
      type: Number,
      min: 0,
      default: 0,
    },

    outputTokens: {
      type: Number,
      min: 0,
      default: 0,
    },

    totalTokens: {
      type: Number,
      min: 0,
      default: 0,
    },

    status: {
      type: String,
      enum: ["Success", "Failed"],
      default: "Success",
    },

    conversationId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Conversation",
      default: null,
    },

    errorMessage: {
      type: String,
      maxlength: 500,
      default: "",
    },
  },
  { timestamps: true }
);

aiUsageSchema.index({
  workspaceId: 1,
  createdAt: -1,
});

aiUsageSchema.index({
  workspaceId: 1,
  requestType: 1,
  createdAt: -1,
});

module.exports = mongoose.model("AIUsage", aiUsageSchema);
