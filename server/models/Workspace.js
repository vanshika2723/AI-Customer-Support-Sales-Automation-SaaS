
const mongoose = require("mongoose");

const workspaceSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, "Business name is required"],
      trim: true,
      maxlength: 100,
    },

    industry: {
      type: String,
      required: [true, "Industry is required"],
      trim: true,
      maxlength: 100,
    },

    websiteUrl: {
      type: String,
      trim: true,
      default: "",
      maxlength: 2048,
    },

    timezone: {
      type: String,
      trim: true,
      default: "Asia/Kolkata",
      maxlength: 100,
    },

    supportEmail: {
      type: String,
      trim: true,
      lowercase: true,
      default: "",
      maxlength: 254,
    },

    ownerId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },

    // Monthly AI usage limits (0 = unlimited)
    usageLimits: {
      monthlyRequests: {
        type: Number,
        min: 0,
        default: 1000,
      },

      monthlyTokens: {
        type: Number,
        min: 0,
        default: 100000,
      },

      warningThreshold: {
        type: Number,
        min: 1,
        max: 100,
        default: 80,
      },

      enabled: {
        type: Boolean,
        default: true,
      },
    },

    // Atomic monthly AI usage reservation counters
    aiUsageCounter: {
      monthKey: {
        type: String,
        default: "",
      },

      requests: {
        type: Number,
        min: 0,
        default: 0,
      },

      reservedTokens: {
        type: Number,
        min: 0,
        default: 0,
      },
    },
  },
  {
    timestamps: true,
  }
);

const Workspace = mongoose.model("Workspace", workspaceSchema);

module.exports = Workspace;
