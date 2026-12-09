const createAuditLog = require("../utils/createAuditLog");
const mongoose = require("mongoose");
const { extractWebsiteText } = require("../utils/websiteTextExtractor");
const KnowledgeItem = require("../models/KnowledgeItem");
const KnowledgeChunk = require("../models/KnowledgeChunk");
const WorkspaceMember = require("../models/WorkspaceMember");
const { generateEmbedding } = require("../utils/gemini");
const { extractTextFromFile } = require("../utils/fileTextExtractor");

const ALLOWED_SOURCE_TYPES = ["faq", "article", "file", "website"];
const MAX_TITLE_LENGTH = 200;
const MAX_CONTENT_LENGTH = 100000;

const isValidId = (id) => mongoose.Types.ObjectId.isValid(id);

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

    if (chunk) chunks.push(chunk);

    if (end >= words.length) break;

    start = end - overlap;
  }

  return chunks;
};

// Create or refresh knowledge chunks

// Create or refresh knowledge chunks with Gemini embeddings
const syncKnowledgeChunks = async (knowledge) => {
  const filter = {
    knowledgeItemId: knowledge._id,
    workspaceId: knowledge.workspaceId,
  };

  // Inactive knowledge should not be available for AI retrieval
  if (!knowledge.active) {
    await KnowledgeChunk.deleteMany(filter);
    return;
  }

  const chunks = splitIntoChunks(knowledge.content);

  if (!chunks.length) {
    await KnowledgeChunk.deleteMany(filter);
    return;
  }

  const chunkDocuments = [];

  // Generate embeddings before replacing existing chunks.
  // This preserves old chunks if Gemini embedding generation fails.
  for (let index = 0; index < chunks.length; index++) {
    const chunkText = chunks[index];

    const embedding = await generateEmbedding(
      chunkText,
      "RETRIEVAL_DOCUMENT",
      knowledge.title
    );

    chunkDocuments.push({
      workspaceId: knowledge.workspaceId,
      knowledgeItemId: knowledge._id,
      chunkText,
      embedding,
      metadata: {
        sourceTitle: knowledge.title,
        sourceType: knowledge.sourceType,
        chunkIndex: index,
      },
    });
  }

  // Replace old chunks only after all embeddings are generated
  await KnowledgeChunk.deleteMany(filter);

  await KnowledgeChunk.insertMany(chunkDocuments);

  console.log(
    `Knowledge embeddings generated: ${chunkDocuments.length} chunks`
  );
};


// Shared knowledge creation helper
const createKnowledgeRecord = async ({
  workspaceId,
  title,
  content,
  sourceType,
}) => {
  const knowledge = await KnowledgeItem.create({
    workspaceId,
    title,
    content,
    sourceType,
  });

  try {
    await syncKnowledgeChunks(knowledge);
    return knowledge;
  } catch (error) {
    await KnowledgeChunk.deleteMany({
      knowledgeItemId: knowledge._id,
      workspaceId,
    });

    await KnowledgeItem.findByIdAndDelete(knowledge._id);

    throw error;
  }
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

    const knowledge = await createKnowledgeRecord({
      workspaceId,
      title: title.trim(),
      content: content.trim(),
      sourceType: selectedSourceType,
    });
await createAuditLog({
  workspaceId,
  actorId: req.user._id,
  action: "KNOWLEDGE_CREATED",
  resource: "KnowledgeItem",
  resourceId: knowledge._id,
  description: `Knowledge item "${knowledge.title}" was created`,
  metadata: {
    sourceType: knowledge.sourceType,
  },
  req,
});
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

// UPLOAD PDF / TXT KNOWLEDGE
const uploadKnowledge = async (req, res) => {
  try {
    const { workspaceId, title } = req.body;

    if (!req.file) {
      return res.status(400).json({
        success: false,
        message: "Please select a PDF or TXT file",
      });
    }

    if (!workspaceId || !isValidId(workspaceId)) {
      return res.status(400).json({
        success: false,
        message: "A valid Workspace ID is required",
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

    const extractedContent = await extractTextFromFile(req.file);

    const originalTitle = req.file.originalname
      .replace(/\.[^/.]+$/, "")
      .trim();

    const knowledgeTitle =
      typeof title === "string" && title.trim()
        ? title.trim()
        : originalTitle;

    if (
      !knowledgeTitle ||
      knowledgeTitle.length > MAX_TITLE_LENGTH
    ) {
      return res.status(400).json({
        success: false,
        message: `Title must contain 1-${MAX_TITLE_LENGTH} characters`,
      });
    }

    if (extractedContent.length > MAX_CONTENT_LENGTH) {
      return res.status(400).json({
        success: false,
        message: `Extracted content cannot exceed ${MAX_CONTENT_LENGTH} characters`,
      });
    }

    const knowledge = await createKnowledgeRecord({
      workspaceId,
      title: knowledgeTitle,
      content: extractedContent,
      sourceType: "file",
    });
await createAuditLog({
  workspaceId,
  actorId: req.user._id,
  action: "KNOWLEDGE_FILE_UPLOADED",
  resource: "KnowledgeItem",
  resourceId: knowledge._id,
  description: `Knowledge file "${knowledge.title}" was uploaded`,
  metadata: {
    sourceType: "file",
    fileType: req.file.mimetype,
  },
  req,
});
    return res.status(201).json({
      success: true,
      message: "File uploaded and knowledge chunks created successfully",
      knowledge,
    });
  } catch (error) {
    console.error("Upload Knowledge Error:", error.message);

    if (
      error.message.includes("No readable text") ||
      error.message.includes("Only PDF and TXT") ||
      error.message.includes("exceeds the 100,000")
    ) {
      return res.status(400).json({
        success: false,
        message: error.message,
      });
    }

    return res.status(500).json({
      success: false,
      message: "Failed to upload knowledge file",
    });
  }
};

// IMPORT WEBSITE KNOWLEDGE
const importWebsiteKnowledge = async (req, res) => {
  try {
    const { workspaceId, websiteUrl, title } = req.body;

    if (!workspaceId || !isValidId(workspaceId)) {
      return res.status(400).json({
        success: false,
        message: "A valid Workspace ID is required",
      });
    }

    if (typeof websiteUrl !== "string" || !websiteUrl.trim()) {
      return res.status(400).json({
        success: false,
        message: "Website URL is required",
      });
    }

    if (
      title !== undefined &&
      (typeof title !== "string" ||
        !title.trim() ||
        title.trim().length > MAX_TITLE_LENGTH)
    ) {
      return res.status(400).json({
        success: false,
        message: `Title must contain 1-${MAX_TITLE_LENGTH} characters`,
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

    const extracted = await extractWebsiteText(websiteUrl.trim());

    const knowledgeTitle = title?.trim() || extracted.title;

    const knowledge = await createKnowledgeRecord({
      workspaceId,
      title: knowledgeTitle.slice(0, MAX_TITLE_LENGTH),
      content: extracted.content,
      sourceType: "website",
    });
    await createAuditLog({
  workspaceId,
  actorId: req.user._id,
  action: "KNOWLEDGE_WEBSITE_IMPORTED",
  resource: "KnowledgeItem",
  resourceId: knowledge._id,
  description: `Website content "${knowledge.title}" was imported`,
  metadata: {
    sourceType: "website",
    sourceUrl: extracted.url,
  },
  req,
});

    return res.status(201).json({
      success: true,
      message: "Website imported and AI knowledge chunks created successfully",
      knowledge,
      sourceUrl: extracted.url,
    });
  } catch (error) {
    console.error("Website Import Error:", error.message);

    return res.status(400).json({
      success: false,
      message: error.message || "Failed to import website",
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
    await createAuditLog({
  workspaceId: knowledge.workspaceId,
  actorId: req.user._id,
  action: "KNOWLEDGE_UPDATED",
  resource: "KnowledgeItem",
  resourceId: knowledge._id,
  description: `Knowledge item "${knowledge.title}" was updated`,
  metadata: {
    active: knowledge.active,
    sourceType: knowledge.sourceType,
  },
  req,
});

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

    await createAuditLog({
  workspaceId: knowledge.workspaceId,
  actorId: req.user._id,
  action: "KNOWLEDGE_DELETED",
  resource: "KnowledgeItem",
  resourceId: knowledge._id,
  description: `Knowledge item "${knowledge.title}" was deleted`,
  metadata: {
    sourceType: knowledge.sourceType,
  },
  req,
});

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
  uploadKnowledge,
  importWebsiteKnowledge,
  getKnowledge,
  updateKnowledge,
  deleteKnowledge,
};