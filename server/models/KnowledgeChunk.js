
const mongoose = require("mongoose");

const knowledgeChunkSchema = new mongoose.Schema(
  {
    workspaceId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Workspace",
      required: true,
      index: true,
    },

    knowledgeItemId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "KnowledgeItem",
      required: true,
      index: true,
    },

    chunkText: {
      type: String,
      required: [true, "Chunk text is required"],
      trim: true,
    },

    // Reserved for AI embedding-based retrieval.
    embedding: {
      type: [Number],
      default: [],
    },

    metadata: {
      sourceTitle: {
        type: String,
        trim: true,
        default: "",
      },
      sourceType: {
        type: String,
        enum: ["faq", "article", "file", "website"],
        default: "faq",
      },
      chunkIndex: {
        type: Number,
        default: 0,
        min: 0,
      },
    },
  },
  { timestamps: true }
);

// Workspace and knowledge item lookup
knowledgeChunkSchema.index({
  workspaceId: 1,
  knowledgeItemId: 1,
});

// Retrieve chunks in their original order
knowledgeChunkSchema.index({
  workspaceId: 1,
  knowledgeItemId: 1,
  "metadata.chunkIndex": 1,
});

// Workspace-wise chunk retrieval
knowledgeChunkSchema.index({
  workspaceId: 1,
  createdAt: -1,
});

const KnowledgeChunk = mongoose.model(
  "KnowledgeChunk",
  knowledgeChunkSchema
);

module.exports = KnowledgeChunk;
