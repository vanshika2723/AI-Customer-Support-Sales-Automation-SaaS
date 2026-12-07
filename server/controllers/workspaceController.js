
const Workspace = require("../models/Workspace");
const WorkspaceMember = require("../models/WorkspaceMember");

// CREATE WORKSPACE
const createWorkspace = async (req, res) => {
  let workspace;

  try {
    const {
      name,
      industry,
      websiteUrl,
      timezone,
      supportEmail,
    } = req.body;

    if (!name || !industry) {
      return res.status(400).json({
        success: false,
        message: "Business name and industry are required",
      });
    }

    if (websiteUrl) {
      try {
        new URL(websiteUrl);
      } catch {
        return res.status(400).json({
          success: false,
          message: "Please enter a valid website URL",
        });
      }
    }

    workspace = await Workspace.create({
      name: name.trim(),
      industry: industry.trim(),
      websiteUrl: websiteUrl?.trim() || "",
      timezone: timezone || "Asia/Kolkata",
      supportEmail: supportEmail?.trim().toLowerCase() || "",
      ownerId: req.user._id,
    });

    // Automatically assign creator as Owner
    await WorkspaceMember.create({
      workspaceId: workspace._id,
      userId: req.user._id,
      role: "Owner",
      status: "Active",
    });

    return res.status(201).json({
      success: true,
      message: "Workspace created successfully",
      workspace,
    });
  } catch (error) {
    // Roll back workspace if membership creation fails
    if (workspace?._id) {
      await Workspace.findByIdAndDelete(workspace._id).catch(() => {});
    }

    console.error("Workspace Creation Error:", error.message);

    return res.status(500).json({
      success: false,
      message: "Failed to create workspace",
    });
  }
};

// GET MY WORKSPACES
const getMyWorkspaces = async (req, res) => {
  try {
    const memberships = await WorkspaceMember.find({
      userId: req.user._id,
      status: "Active",
    }).populate("workspaceId");

    const workspaces = memberships
      .filter((member) => member.workspaceId)
      .map((member) => ({
        ...member.workspaceId.toObject(),
        role: member.role,
      }));

    return res.status(200).json({
      success: true,
      count: workspaces.length,
      workspaces,
    });
  } catch (error) {
    console.error("Workspace Fetch Error:", error.message);

    return res.status(500).json({
      success: false,
      message: "Failed to fetch workspaces",
    });
  }
};

module.exports = {
  createWorkspace,
  getMyWorkspaces,
};
