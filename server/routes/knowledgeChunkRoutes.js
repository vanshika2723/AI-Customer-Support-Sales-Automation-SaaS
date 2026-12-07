
const express = require("express");

const {
  createKnowledgeChunks,
  getKnowledgeChunks,
} = require("../controllers/knowledgeChunkController");

const { protect } = require("../middleware/authMiddleware");

const router = express.Router();

router.post("/", protect, createKnowledgeChunks);

router.get("/:knowledgeItemId", protect, getKnowledgeChunks);

module.exports = router;
