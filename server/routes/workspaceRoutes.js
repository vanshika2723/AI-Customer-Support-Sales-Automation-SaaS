
const express = require("express");

const {
  createWorkspace,
  getMyWorkspaces,
} = require("../controllers/workspaceController");

const { protect } = require("../middleware/authMiddleware");

const router = express.Router();

// All workspace routes require authentication
router.post("/", protect, createWorkspace);
router.get("/", protect, getMyWorkspaces);

module.exports = router;
