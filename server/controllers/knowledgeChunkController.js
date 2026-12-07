
const KnowledgeChunk = require("../models/KnowledgeChunk");
const KnowledgeItem = require("../models/KnowledgeItem");
const WorkspaceMember = require("../models/WorkspaceMember");

// Check workspace access
const checkWorkspaceAccess = async (workspaceId, userId) => {
  return await WorkspaceMember.findOne({
    workspaceId,
    userId,
    status: "Active",
  });
};

// Create chunks for a knowledge item
const createKnowledgeChunks = async (req, res) => {
  try {
    const { knowledgeItemId, chunks } = req.body;

    if (!knowledgeItemId || !Array.isArray(chunks) || chunks.length === 0) {
      return res.status(400).json({
        success: false,
        message: "Knowledge item ID and chunks are required",
      });
    }

    const knowledgeItem = await KnowledgeItem.findById(knowledgeItemId);

    if (!knowledgeItem) {
      return res.status(404).json({
        success: false,
        message: "Knowledge item not found",
      });
    }

    const membership = await checkWorkspaceAccess(
      knowledgeItem.workspaceId,
      req.user._id
    );

    if (!membership) {
      return res.status(403).json({
        success: false,
        message: "You do not have access to this workspace",
      });
    }

    const validChunks = chunks
      .filter((chunk) => typeof chunk === "string" && chunk.trim())
      .map((chunk, index) => ({
        workspaceId: knowledgeItem.workspaceId,
        knowledgeItemId: knowledgeItem._id,
        chunkText: chunk.trim(),
        metadata: {
          sourceTitle: knowledgeItem.title,
          sourceType: knowledgeItem.sourceType,
          chunkIndex: index,
        },
      }));

    if (validChunks.length === 0) {
      return res.status(400).json({
        success: false,
        message: "Please provide valid chunk text",
      });
    }

    await KnowledgeChunk.deleteMany({
      knowledgeItemId: knowledgeItem._id,
      workspaceId: knowledgeItem.workspaceId,
    });

    const createdChunks = await KnowledgeChunk.insertMany(validChunks);

    res.status(201).json({
      success: true,
      message: "Knowledge chunks created successfully",
      count: createdChunks.length,
      chunks: createdChunks,
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};

// Get chunks by knowledge item
const getKnowledgeChunks = async (req, res) => {
  try {
    const { knowledgeItemId } = req.params;

    const knowledgeItem = await KnowledgeItem.findById(knowledgeItemId);

    if (!knowledgeItem) {
      return res.status(404).json({
        success: false,
        message: "Knowledge item not found",
      });
    }

    const membership = await checkWorkspaceAccess(
      knowledgeItem.workspaceId,
      req.user._id
    );

    if (!membership) {
      return res.status(403).json({
        success: false,
        message: "You do not have access to this workspace",
      });
    }

    const chunks = await KnowledgeChunk.find({
      knowledgeItemId,
      workspaceId: knowledgeItem.workspaceId,
    }).sort({ "metadata.chunkIndex": 1 });

    res.status(200).json({
      success: true,
      count: chunks.length,
      chunks,
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};

module.exports = {
  createKnowledgeChunks,
  getKnowledgeChunks,
};
