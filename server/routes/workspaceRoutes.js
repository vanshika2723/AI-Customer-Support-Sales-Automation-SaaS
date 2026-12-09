
const express = require("express");

const {
  createWorkspace,
  getMyWorkspaces,
  updateWorkspace,
  updateAIUsageLimits,
  deleteWorkspace,
  exportWorkspaceData
} = require("../controllers/workspaceController");
const {
  createDeletionRequest,
  getDeletionRequests,
  cancelDeletionRequest,
} = require("../controllers/workspaceDeletionController");
const {
  getAuditLogs,
} = require("../controllers/auditLogController");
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
// Export workspace data (Workspace Owner only)
router.get("/:workspaceId/export", protect, exportWorkspaceData);
// Delete workspace
router.delete("/:workspaceId", protect, deleteWorkspace);
// WORKSPACE DELETION REQUEST ROUTES
router.post(
  "/:workspaceId/deletion-requests",
  protect,
  createDeletionRequest
);

router.get(
  "/:workspaceId/deletion-requests",
  protect,
  getDeletionRequests
);

router.patch(
  "/:workspaceId/deletion-requests/:requestId/cancel",
  protect,
  cancelDeletionRequest
);
// WORKSPACE AUDIT LOG ROUTE
router.get(
  "/:workspaceId/audit-logs",
  protect,
  getAuditLogs
);
module.exports = router;
