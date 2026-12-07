
const express = require("express");

const {
  createKnowledge,
  getKnowledge,
  updateKnowledge,
  deleteKnowledge,
} = require("../controllers/knowledgeController");

const { protect } = require("../middleware/authMiddleware");

const router = express.Router();

router.post("/", protect, createKnowledge);

router.get("/:workspaceId", protect, getKnowledge);

router.put("/:id", protect, updateKnowledge);

router.delete("/:id", protect, deleteKnowledge);

module.exports = router;
