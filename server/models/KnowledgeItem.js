
const mongoose = require("mongoose");

const knowledgeItemSchema = new mongoose.Schema(
  {
    workspaceId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Workspace",
      required: true,
      index: true,
    },

    title: {
      type: String,
      required: [true, "Knowledge title is required"],
      trim: true,
      maxlength: 200,
    },

    content: {
      type: String,
      required: [true, "Knowledge content is required"],
      trim: true,
    },

    sourceType: {
      type: String,
      enum: ["faq", "article", "file", "website"],
      default: "faq",
    },

    active: {
      type: Boolean,
      default: true,
    },
  },
  {
    timestamps: true,
  }
);

const KnowledgeItem = mongoose.model(
  "KnowledgeItem",
  knowledgeItemSchema
);

module.exports = KnowledgeItem;
