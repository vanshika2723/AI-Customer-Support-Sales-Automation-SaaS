
const express = require("express");

const {
  createWorkspace,
  getMyWorkspaces,
  updateWorkspace,
  deleteWorkspace,
} = require("../controllers/workspaceController");

const { protect } = require("../middleware/authMiddleware");

const router = express.Router();

// Create workspace
router.post("/", protect, createWorkspace);

// Get my workspaces
router.get("/", protect, getMyWorkspaces);

// Update workspace
router.put("/:workspaceId", protect, updateWorkspace);

// Delete workspace
router.delete("/:workspaceId", protect, deleteWorkspace);

module.exports = router;
