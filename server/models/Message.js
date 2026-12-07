
const mongoose = require("mongoose");

const messageSchema = new mongoose.Schema(
  {
    conversationId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Conversation",
      required: true,
      index: true,
    },

    workspaceId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Workspace",
      required: true,
      index: true,
    },

    senderType: {
      type: String,
      enum: ["customer", "ai", "agent", "system"],
      required: true,
    },

    senderId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      default: null,
    },

    message: {
      type: String,
      required: [true, "Message cannot be empty"],
      trim: true,
      maxlength: 5000,
    },

    sources: [
      {
        title: {
          type: String,
          trim: true,
        },
        type: {
          type: String,
          enum: ["faq", "article", "file", "website"],
        },
      },
    ],

    isRead: {
      type: Boolean,
      default: false,
    },
  },
  { timestamps: true }
);

messageSchema.index({
  workspaceId: 1,
  conversationId: 1,
  createdAt: 1,
});

const Message = mongoose.model("Message", messageSchema);

module.exports = Message;
