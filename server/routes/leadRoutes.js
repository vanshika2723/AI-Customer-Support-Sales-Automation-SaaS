
const express = require("express");

const {
  createLead,
  getLeads,
  updateLead,
  deleteLead,
} = require("../controllers/leadController");

const { protect } = require("../middleware/authMiddleware");

const router = express.Router();

router.post("/", protect, createLead);

router.get("/:workspaceId", protect, getLeads);

router.put("/:leadId", protect, updateLead);

router.delete("/:leadId", protect, deleteLead);

module.exports = router;
