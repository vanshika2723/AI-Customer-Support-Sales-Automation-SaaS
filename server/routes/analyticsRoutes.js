
const express = require("express");
const router = express.Router();

const { protect } = require("../middleware/authMiddleware");

const {
  getDashboardAnalytics,
} = require("../controllers/analyticsController");

// Dashboard Analytics
router.get("/:workspaceId", protect, getDashboardAnalytics);

module.exports = router;
