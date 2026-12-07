
const Lead = require("../models/Lead");
const WorkspaceMember = require("../models/WorkspaceMember");

// Check workspace access
const checkWorkspaceAccess = async (workspaceId, userId) => {
  return await WorkspaceMember.findOne({
    workspaceId,
    userId,
    status: "Active",
  });
};

// Create Lead
const createLead = async (req, res) => {
  try {
    const {
      workspaceId,
      name,
      email,
      phone,
      company,
      source,
      notes,
    } = req.body;

    if (!workspaceId || !name?.trim() || !email?.trim()) {
      return res.status(400).json({
        success: false,
        message: "Workspace, name and email are required",
      });
    }

    const validEmail = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

    if (!validEmail.test(email.trim())) {
      return res.status(400).json({
        success: false,
        message: "Please enter a valid email address",
      });
    }

    const membership = await checkWorkspaceAccess(
      workspaceId,
      req.user._id
    );

    if (!membership) {
      return res.status(403).json({
        success: false,
        message: "You do not have access to this workspace",
      });
    }

    const allowedSources = [
      "chatbot",
      "website",
      "manual",
      "other",
    ];

    const lead = await Lead.create({
      workspaceId,
      name: name.trim(),
      email: email.trim().toLowerCase(),
      phone,
      company,
      source: allowedSources.includes(source) ? source : "manual",
      notes,
    });

    return res.status(201).json({
      success: true,
      message: "Lead created successfully",
      lead,
    });
  } catch (error) {
    console.error("Create Lead Error:", error.message);

    return res.status(500).json({
      success: false,
      message: "Unable to create lead",
    });
  }
};

// Get Workspace Leads
const getLeads = async (req, res) => {
  try {
    const { workspaceId } = req.params;

    const membership = await checkWorkspaceAccess(
      workspaceId,
      req.user._id
    );

    if (!membership) {
      return res.status(403).json({
        success: false,
        message: "You do not have access to this workspace",
      });
    }

    const leads = await Lead.find({ workspaceId })
      .populate("assignedTo", "fullName email")
      .sort({ createdAt: -1 });

    return res.status(200).json({
      success: true,
      count: leads.length,
      leads,
    });
  } catch (error) {
    console.error("Get Leads Error:", error.message);

    return res.status(500).json({
      success: false,
      message: "Unable to fetch leads",
    });
  }
};

// Update Lead
const updateLead = async (req, res) => {
  try {
    const { leadId } = req.params;
    const { name, email, phone, company, status, notes, assignedTo } =
      req.body;

    const lead = await Lead.findById(leadId);

    if (!lead) {
      return res.status(404).json({
        success: false,
        message: "Lead not found",
      });
    }

    const membership = await checkWorkspaceAccess(
      lead.workspaceId,
      req.user._id
    );

    if (!membership) {
      return res.status(403).json({
        success: false,
        message: "You do not have access to this lead",
      });
    }

    if (name !== undefined) {
      if (!name.trim()) {
        return res.status(400).json({
          success: false,
          message: "Name cannot be empty",
        });
      }
      lead.name = name.trim();
    }

    if (email !== undefined) {
      const validEmail = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

      if (!validEmail.test(email.trim())) {
        return res.status(400).json({
          success: false,
          message: "Please enter a valid email address",
        });
      }

      lead.email = email.trim().toLowerCase();
    }

    if (phone !== undefined) lead.phone = phone;
    if (company !== undefined) lead.company = company;
    if (notes !== undefined) lead.notes = notes;

    const allowedStatuses = [
      "New",
      "Contacted",
      "Qualified",
      "Converted",
      "Lost",
    ];

    if (status !== undefined) {
      if (!allowedStatuses.includes(status)) {
        return res.status(400).json({
          success: false,
          message: "Invalid lead status",
        });
      }
      lead.status = status;
    }

    if (assignedTo !== undefined) {
      if (assignedTo === null || assignedTo === "") {
        lead.assignedTo = null;
      } else {
        const assigneeMembership = await WorkspaceMember.findOne({
          workspaceId: lead.workspaceId,
          userId: assignedTo,
          status: "Active",
        });

        if (!assigneeMembership) {
          return res.status(400).json({
            success: false,
            message: "Assignee is not an active workspace member",
          });
        }

        lead.assignedTo = assignedTo;
      }
    }

    await lead.save();

    return res.status(200).json({
      success: true,
      message: "Lead updated successfully",
      lead,
    });
  } catch (error) {
    console.error("Update Lead Error:", error.message);

    return res.status(500).json({
      success: false,
      message: "Unable to update lead",
    });
  }
};

// Delete Lead
const deleteLead = async (req, res) => {
  try {
    const { leadId } = req.params;

    const lead = await Lead.findById(leadId);

    if (!lead) {
      return res.status(404).json({
        success: false,
        message: "Lead not found",
      });
    }

    const membership = await checkWorkspaceAccess(
      lead.workspaceId,
      req.user._id
    );

    if (!membership) {
      return res.status(403).json({
        success: false,
        message: "You do not have access to this lead",
      });
    }

    await lead.deleteOne();

    return res.status(200).json({
      success: true,
      message: "Lead deleted successfully",
    });
  } catch (error) {
    console.error("Delete Lead Error:", error.message);

    return res.status(500).json({
      success: false,
      message: "Unable to delete lead",
    });
  }
};

module.exports = {
  createLead,
  getLeads,
    updateLead,
    deleteLead,
    
};
