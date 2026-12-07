
const mongoose = require("mongoose");

const workspaceSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, "Business name is required"],
      trim: true,
      maxlength: 150,
    },

    industry: {
      type: String,
      required: [true, "Industry is required"],
      trim: true,
    },

    websiteUrl: {
      type: String,
      trim: true,
      default: "",
    },

    timezone: {
      type: String,
      default: "Asia/Kolkata",
    },

    supportEmail: {
      type: String,
      trim: true,
      lowercase: true,
      default: "",
    },

    ownerId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
  },
  {
    timestamps: true,
  }
);

const Workspace = mongoose.model("Workspace", workspaceSchema);

module.exports = Workspace;
