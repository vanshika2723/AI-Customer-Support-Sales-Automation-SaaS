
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
      trim: true,
      maxlength: 500,
    },

    primaryColor: {
      type: String,
      default: "#7C3AED",
      match: /^#[0-9A-Fa-f]{6}$/,
    },

    // Chatbot avatar image URL
    avatarUrl: {
      type: String,
      default: "",
      trim: true,
      maxlength: 1000,
    },

    // Suggested questions displayed in chatbot
    suggestedQuestions: {
      type: [
        {
          type: String,
          trim: true,
          maxlength: 150,
        },
      ],
      default: [],
      validate: {
        validator: (questions) =>
          questions.length <= 5 &&
          questions.every((question) => question.length > 0),
        message: "Maximum 5 non-empty suggested questions are allowed.",
      },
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

    isConfigured: {
      type: Boolean,
      default: false,
    },
  },
  { timestamps: true }
);

module.exports = mongoose.model("ChatbotConfig", chatbotConfigSchema);
