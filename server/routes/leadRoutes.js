
const express = require("express");

const {
  createLead,
  getLeads,
  getLeadConversations,
  updateLead,
  deleteLead,
  exportLeadsCSV,
} = require("../controllers/leadController");

const { protect } = require("../middleware/authMiddleware");

const router = express.Router();

router.post("/", protect, createLead);

// CSV export
router.get("/:workspaceId/export", protect, exportLeadsCSV);

// Lead conversation history
router.get("/:leadId/conversations", protect, getLeadConversations);

// Workspace leads
router.get("/:workspaceId", protect, getLeads);

// Update and delete lead
router.put("/:leadId", protect, updateLead);
router.delete("/:leadId", protect, deleteLead);

module.exports = router;
