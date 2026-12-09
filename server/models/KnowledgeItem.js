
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
  maxlength: 100000,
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

// Workspace-wise active knowledge retrieval
knowledgeItemSchema.index({
  workspaceId: 1,
  active: 1,
  updatedAt: -1,
});

// Workspace-wise source type filtering
knowledgeItemSchema.index({
  workspaceId: 1,
  sourceType: 1,
  active: 1,
});

// Workspace knowledge listing by creation date
knowledgeItemSchema.index({
  workspaceId: 1,
  createdAt: -1,
});

const KnowledgeItem = mongoose.model(
  "KnowledgeItem",
  knowledgeItemSchema
);

module.exports = KnowledgeItem;
