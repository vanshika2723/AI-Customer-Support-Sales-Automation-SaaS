
const mongoose = require("mongoose");

const KnowledgeItem = require("../models/KnowledgeItem");
const KnowledgeChunk = require("../models/KnowledgeChunk");
const WorkspaceMember = require("../models/WorkspaceMember");

const ALLOWED_SOURCE_TYPES = ["faq", "article", "file", "website"];
const MAX_TITLE_LENGTH = 200;
const MAX_CONTENT_LENGTH = 100000;

// Check MongoDB ObjectId
const isValidId = (id) => mongoose.Types.ObjectId.isValid(id);

// Check workspace access
const checkWorkspaceAccess = async (workspaceId, userId) => {
  return await WorkspaceMember.findOne({
    workspaceId,
    userId,
    status: "Active",
  });
};

// Split content into overlapping chunks
const splitIntoChunks = (content, chunkSize = 150, overlap = 25) => {
  const words = content.trim().split(/\s+/);
  const chunks = [];

  let start = 0;

  while (start < words.length) {
    const end = Math.min(start + chunkSize, words.length);
    const chunk = words.slice(start, end).join(" ").trim();

    if (chunk) {
      chunks.push(chunk);
    }

    if (end >= words.length) break;

    start = end - overlap;
  }

  return chunks;
};

// Create or refresh knowledge chunks
const syncKnowledgeChunks = async (knowledge) => {
  await KnowledgeChunk.deleteMany({
    knowledgeItemId: knowledge._id,
    workspaceId: knowledge.workspaceId,
  });

  if (!knowledge.active) return;

  const chunks = splitIntoChunks(knowledge.content);

  if (chunks.length === 0) return;

  const chunkDocuments = chunks.map((chunkText, index) => ({
    workspaceId: knowledge.workspaceId,
    knowledgeItemId: knowledge._id,
    chunkText,
    metadata: {
      sourceTitle: knowledge.title,
      sourceType: knowledge.sourceType,
      chunkIndex: index,
    },
  }));

  await KnowledgeChunk.insertMany(chunkDocuments);
};

// CREATE KNOWLEDGE
const createKnowledge = async (req, res) => {
  try {
    const { workspaceId, title, content, sourceType } = req.body;

    if (
      !workspaceId ||
      typeof title !== "string" ||
      typeof content !== "string" ||
      !title.trim() ||
      !content.trim()
    ) {
      return res.status(400).json({
        success: false,
        message: "Workspace, title and content are required",
      });
    }

    if (!isValidId(workspaceId)) {
      return res.status(400).json({
        success: false,
        message: "Invalid Workspace ID",
      });
    }

    if (title.trim().length > MAX_TITLE_LENGTH) {
      return res.status(400).json({
        success: false,
        message: `Title cannot exceed ${MAX_TITLE_LENGTH} characters`,
      });
    }

    if (content.trim().length > MAX_CONTENT_LENGTH) {
      return res.status(400).json({
        success: false,
        message: `Content cannot exceed ${MAX_CONTENT_LENGTH} characters`,
      });
    }

    const selectedSourceType = sourceType || "faq";

    if (!ALLOWED_SOURCE_TYPES.includes(selectedSourceType)) {
      return res.status(400).json({
        success: false,
        message: "Invalid source type",
      });
    }

    const membership = await checkWorkspaceAccess(
      workspaceId,
      req.user._id
    );

    if (!membership) {
      return res.status(403).json({
        success: false,
        message: "Workspace access denied",
      });
    }

    const knowledge = await KnowledgeItem.create({
      workspaceId,
      title: title.trim(),
      content: content.trim(),
      sourceType: selectedSourceType,
    });

    try {
      await syncKnowledgeChunks(knowledge);
    } catch (chunkError) {
      await KnowledgeChunk.deleteMany({
        knowledgeItemId: knowledge._id,
        workspaceId,
      });

      await KnowledgeItem.findByIdAndDelete(knowledge._id);

      throw chunkError;
    }

    return res.status(201).json({
      success: true,
      message: "Knowledge and AI chunks created successfully",
      knowledge,
    });
  } catch (error) {
    console.error("Create Knowledge Error:", error.message);

    return res.status(500).json({
      success: false,
      message: "Failed to create knowledge",
    });
  }
};

// GET WORKSPACE KNOWLEDGE
const getKnowledge = async (req, res) => {
  try {
    const { workspaceId } = req.params;

    if (!isValidId(workspaceId)) {
      return res.status(400).json({
        success: false,
        message: "Invalid Workspace ID",
      });
    }

    const membership = await checkWorkspaceAccess(
      workspaceId,
      req.user._id
    );

    if (!membership) {
      return res.status(403).json({
        success: false,
        message: "Workspace access denied",
      });
    }

    const knowledge = await KnowledgeItem.find({
      workspaceId,
    }).sort({ createdAt: -1 });

    return res.status(200).json({
      success: true,
      count: knowledge.length,
      knowledge,
    });
  } catch (error) {
    console.error("Get Knowledge Error:", error.message);

    return res.status(500).json({
      success: false,
      message: "Failed to fetch knowledge",
    });
  }
};

// UPDATE KNOWLEDGE
const updateKnowledge = async (req, res) => {
  try {
    const { id } = req.params;
    const { title, content, sourceType, active } = req.body;

    if (!isValidId(id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid Knowledge ID",
      });
    }

    const knowledge = await KnowledgeItem.findById(id);

    if (!knowledge) {
      return res.status(404).json({
        success: false,
        message: "Knowledge not found",
      });
    }

    const membership = await checkWorkspaceAccess(
      knowledge.workspaceId,
      req.user._id
    );

    if (!membership) {
      return res.status(403).json({
        success: false,
        message: "Workspace access denied",
      });
    }

    if (title !== undefined) {
      if (
        typeof title !== "string" ||
        !title.trim() ||
        title.trim().length > MAX_TITLE_LENGTH
      ) {
        return res.status(400).json({
          success: false,
          message: `Title must contain 1-${MAX_TITLE_LENGTH} characters`,
        });
      }

      knowledge.title = title.trim();
    }

    if (content !== undefined) {
      if (
        typeof content !== "string" ||
        !content.trim() ||
        content.trim().length > MAX_CONTENT_LENGTH
      ) {
        return res.status(400).json({
          success: false,
          message: `Content must contain 1-${MAX_CONTENT_LENGTH} characters`,
        });
      }

      knowledge.content = content.trim();
    }

    if (sourceType !== undefined) {
      if (!ALLOWED_SOURCE_TYPES.includes(sourceType)) {
        return res.status(400).json({
          success: false,
          message: "Invalid source type",
        });
      }

      knowledge.sourceType = sourceType;
    }

    if (active !== undefined) {
      if (typeof active !== "boolean") {
        return res.status(400).json({
          success: false,
          message: "Active must be true or false",
        });
      }

      knowledge.active = active;
    }

    await knowledge.save();

    await syncKnowledgeChunks(knowledge);

    return res.status(200).json({
      success: true,
      message: "Knowledge and AI chunks updated successfully",
      knowledge,
    });
  } catch (error) {
    console.error("Update Knowledge Error:", error.message);

    return res.status(500).json({
      success: false,
      message: "Failed to update knowledge",
    });
  }
};

// DELETE KNOWLEDGE
const deleteKnowledge = async (req, res) => {
  try {
    const { id } = req.params;

    if (!isValidId(id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid Knowledge ID",
      });
    }

    const knowledge = await KnowledgeItem.findById(id);

    if (!knowledge) {
      return res.status(404).json({
        success: false,
        message: "Knowledge not found",
      });
    }

    const membership = await checkWorkspaceAccess(
      knowledge.workspaceId,
      req.user._id
    );

    if (!membership) {
      return res.status(403).json({
        success: false,
        message: "Workspace access denied",
      });
    }

    await KnowledgeChunk.deleteMany({
      knowledgeItemId: knowledge._id,
      workspaceId: knowledge.workspaceId,
    });

    await KnowledgeItem.findByIdAndDelete(id);

    return res.status(200).json({
      success: true,
      message: "Knowledge and associated AI chunks deleted successfully",
    });
  } catch (error) {
    console.error("Delete Knowledge Error:", error.message);

    return res.status(500).json({
      success: false,
      message: "Failed to delete knowledge",
    });
  }
};

module.exports = {
  createKnowledge,
  getKnowledge,
  updateKnowledge,
  deleteKnowledge,
};
