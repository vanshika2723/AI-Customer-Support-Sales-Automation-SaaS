
const mongoose = require("mongoose");

const chatbotConfigSchema = new mongoose.Schema(
  {
    workspaceId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Workspace",
      required: true,
      unique: true,
      index: true,
    },

    botName: {
      type: String,
      default: "VIRELEO Assistant",
      trim: true,
      maxlength: 60,
    },

    welcomeMessage: {
      type: String,
      default: "Hi! How can I help you today?",
      maxlength: 500,
    },

    primaryColor: {
      type: String,
      default: "#7C3AED",
    },

    position: {
      type: String,
      enum: ["bottom-right", "bottom-left"],
      default: "bottom-right",
    },

    isEnabled: {
      type: Boolean,
      default: true,
    },

    placeholder: {
      type: String,
      default: "Type your message...",
      maxlength: 100,
    },

    offlineMessage: {
      type: String,
      default: "We are currently unavailable. Please leave a message.",
      maxlength: 500,
    },
  },
  { timestamps: true }
);

module.exports = mongoose.model("ChatbotConfig", chatbotConfigSchema);
