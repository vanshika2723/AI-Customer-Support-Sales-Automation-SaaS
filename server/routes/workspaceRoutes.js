
const express = require("express");

const {
  createWorkspace,
  getMyWorkspaces,
  updateWorkspace,
  updateAIUsageLimits,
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

// Update AI usage limits (Workspace Owner only)
router.put(
  "/:workspaceId/usage-limits",
  protect,
  updateAIUsageLimits
);

// Delete workspace
router.delete("/:workspaceId", protect, deleteWorkspace);

module.exports = router;
