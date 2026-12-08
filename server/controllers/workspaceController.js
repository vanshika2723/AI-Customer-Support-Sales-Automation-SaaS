
const mongoose = require("mongoose");

const Workspace = require("../models/Workspace");
const WorkspaceMember = require("../models/WorkspaceMember");

const isValidId = (id) => mongoose.Types.ObjectId.isValid(id);

const isValidUrl = (value) => {
  try {
    const url = new URL(value);
    return ["http:", "https:"].includes(url.protocol);
  } catch {
    return false;
  }
};

const isValidEmail = (email) => {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
};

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

    if (
      typeof name !== "string" ||
      typeof industry !== "string" ||
      !name.trim() ||
      !industry.trim()
    ) {
      return res.status(400).json({
        success: false,
        message: "Business name and industry are required",
      });
    }

    if (name.trim().length > 100 || industry.trim().length > 100) {
      return res.status(400).json({
        success: false,
        message: "Name and industry cannot exceed 100 characters",
      });
    }

    if (websiteUrl && typeof websiteUrl !== "string") {
      return res.status(400).json({
        success: false,
        message: "Website URL must be a string",
      });
    }

    if (websiteUrl?.trim() && !isValidUrl(websiteUrl.trim())) {
      return res.status(400).json({
        success: false,
        message: "Please enter a valid HTTP or HTTPS website URL",
      });
    }

    if (supportEmail && typeof supportEmail !== "string") {
      return res.status(400).json({
        success: false,
        message: "Support email must be a string",
      });
    }

    const normalizedEmail = supportEmail?.trim().toLowerCase() || "";

    if (
      normalizedEmail &&
      (!isValidEmail(normalizedEmail) || normalizedEmail.length > 254)
    ) {
      return res.status(400).json({
        success: false,
        message: "Please enter a valid support email",
      });
    }

    if (
      timezone !== undefined &&
      (typeof timezone !== "string" || timezone.trim().length > 100)
    ) {
      return res.status(400).json({
        success: false,
        message: "Invalid timezone",
      });
    }

    workspace = await Workspace.create({
      name: name.trim(),
      industry: industry.trim(),
      websiteUrl: websiteUrl?.trim() || "",
      timezone: timezone?.trim() || "Asia/Kolkata",
      supportEmail: normalizedEmail,
      ownerId: req.user._id,
    });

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

// UPDATE WORKSPACE
const updateWorkspace = async (req, res) => {
  try {
    const { workspaceId } = req.params;
    const { name, industry, websiteUrl, timezone, supportEmail } = req.body;

    if (!isValidId(workspaceId)) {
      return res.status(400).json({
        success: false,
        message: "Invalid Workspace ID",
      });
    }

    if (
      typeof name !== "string" ||
      typeof industry !== "string" ||
      !name.trim() ||
      !industry.trim()
    ) {
      return res.status(400).json({
        success: false,
        message: "Workspace name and industry are required",
      });
    }

    if (name.trim().length > 100 || industry.trim().length > 100) {
      return res.status(400).json({
        success: false,
        message: "Name and industry cannot exceed 100 characters",
      });
    }

    if (websiteUrl && typeof websiteUrl !== "string") {
      return res.status(400).json({
        success: false,
        message: "Website URL must be a string",
      });
    }

    if (websiteUrl?.trim() && !isValidUrl(websiteUrl.trim())) {
      return res.status(400).json({
        success: false,
        message: "Please enter a valid HTTP or HTTPS website URL",
      });
    }

    if (supportEmail && typeof supportEmail !== "string") {
      return res.status(400).json({
        success: false,
        message: "Support email must be a string",
      });
    }

    const normalizedEmail = supportEmail?.trim().toLowerCase() || "";

    if (
      normalizedEmail &&
      (!isValidEmail(normalizedEmail) || normalizedEmail.length > 254)
    ) {
      return res.status(400).json({
        success: false,
        message: "Please enter a valid support email",
      });
    }

    if (
      timezone !== undefined &&
      (typeof timezone !== "string" || timezone.trim().length > 100)
    ) {
      return res.status(400).json({
        success: false,
        message: "Invalid timezone",
      });
    }

    const membership = await WorkspaceMember.findOne({
      workspaceId,
      userId: req.user._id,
      status: "Active",
      role: "Owner",
    });

    if (!membership) {
      return res.status(403).json({
        success: false,
        message: "Only workspace owners can update this workspace",
      });
    }

    const workspace = await Workspace.findByIdAndUpdate(
      workspaceId,
      {
        name: name.trim(),
        industry: industry.trim(),
        websiteUrl: websiteUrl?.trim() || "",
        timezone: timezone?.trim() || "Asia/Kolkata",
        supportEmail: normalizedEmail,
      },
      { new: true, runValidators: true }
    );

    if (!workspace) {
      return res.status(404).json({
        success: false,
        message: "Workspace not found",
      });
    }

    return res.status(200).json({
      success: true,
      message: "Workspace updated successfully",
      workspace,
    });
  } catch (error) {
    console.error("Workspace Update Error:", error.message);

    return res.status(500).json({
      success: false,
      message: "Failed to update workspace",
    });
  }
};

// DELETE WORKSPACE
const deleteWorkspace = async (req, res) => {
  try {
    const { workspaceId } = req.params;

    if (!isValidId(workspaceId)) {
      return res.status(400).json({
        success: false,
        message: "Invalid Workspace ID",
      });
    }

    const membership = await WorkspaceMember.findOne({
      workspaceId,
      userId: req.user._id,
      status: "Active",
      role: "Owner",
    });

    if (!membership) {
      return res.status(403).json({
        success: false,
        message: "Only workspace owners can delete this workspace",
      });
    }

    const workspace = await Workspace.findById(workspaceId);

    if (!workspace) {
      return res.status(404).json({
        success: false,
        message: "Workspace not found",
      });
    }

    await WorkspaceMember.deleteMany({ workspaceId });
    await Workspace.findByIdAndDelete(workspaceId);

    return res.status(200).json({
      success: true,
      message: "Workspace deleted successfully",
    });
  } catch (error) {
    console.error("Workspace Delete Error:", error.message);

    return res.status(500).json({
      success: false,
      message: "Failed to delete workspace",
    });
  }
};

module.exports = {
  createWorkspace,
  getMyWorkspaces,
  updateWorkspace,
  deleteWorkspace,
};
