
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

// CREATE KNOWLEDGE
const createKnowledge = async (req, res) => {
  try {
    const { workspaceId, title, content, sourceType } = req.body;

    if (!workspaceId || !title?.trim() || !content?.trim()) {
      return res.status(400).json({
        success: false,
        message: "Workspace, title and content are required",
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
      sourceType: sourceType || "faq",
    });

    return res.status(201).json({
      success: true,
      message: "Knowledge created successfully",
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
      if (!title.trim()) {
        return res.status(400).json({
          success: false,
          message: "Title cannot be empty",
        });
      }
      knowledge.title = title.trim();
    }

    if (content !== undefined) {
      if (!content.trim()) {
        return res.status(400).json({
          success: false,
          message: "Content cannot be empty",
        });
      }
      knowledge.content = content.trim();
    }

    if (sourceType !== undefined) {
      if (!["faq", "article", "file", "website"].includes(sourceType)) {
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

    return res.status(200).json({
      success: true,
      message: "Knowledge updated successfully",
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

    await KnowledgeItem.findByIdAndDelete(id);

    return res.status(200).json({
      success: true,
      message: "Knowledge deleted successfully",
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
