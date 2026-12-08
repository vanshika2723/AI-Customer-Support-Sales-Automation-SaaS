
const express = require("express");

const {
  inviteMember,
  getWorkspaceMembers,
  acceptInvitation,
    removeMember,
    getMyInvitations,
} = require("../controllers/workspaceMemberController");

const { protect } = require("../middleware/authMiddleware");

const router = express.Router();

// Invite team member (Owner only)
router.post("/invite", protect, inviteMember);

// Get workspace members
router.get("/:workspaceId", protect, getWorkspaceMembers);

// Accept workspace invitation
router.patch("/:workspaceId/accept", protect, acceptInvitation);
// Remove team member (Owner only)
router.delete("/:workspaceId/:memberId", protect, removeMember);
// Get logged-in user's pending invitations
router.get("/invitations/me", protect, getMyInvitations);

module.exports = router;
