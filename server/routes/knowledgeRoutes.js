
const express = require("express");

const {
  createKnowledge,
  uploadKnowledge,
  getKnowledge,
  updateKnowledge,
  deleteKnowledge,
  importWebsiteKnowledge,
} = require("../controllers/knowledgeController");

const { protect } = require("../middleware/authMiddleware");
const { uploadKnowledgeFile } = require("../middleware/uploadMiddleware");

const router = express.Router();

// Create knowledge manually
router.post("/", protect, createKnowledge);

// Upload PDF / TXT knowledge
router.post(
  "/upload",
  protect,
  (req, res, next) => {
    uploadKnowledgeFile(req, res, (err) => {
      if (err) {
        console.error("MULTER ERROR:", err);
        return next(err);
      }

      console.log("MULTER FILE:", req.file);
      console.log("MULTER BODY:", req.body);

      next();
    });
  },
  uploadKnowledge
);
// Get workspace knowledge
router.get("/:workspaceId", protect, getKnowledge);

// Update knowledge
router.put("/:id", protect, updateKnowledge);

// Delete knowledge
router.delete("/:id", protect, deleteKnowledge);
// Import knowledge from website URL
router.post("/import-website", protect, importWebsiteKnowledge);
module.exports = router;
