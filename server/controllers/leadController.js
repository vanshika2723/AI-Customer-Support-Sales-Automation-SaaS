
const mongoose = require("mongoose");

const Lead = require("../models/Lead");
const WorkspaceMember = require("../models/WorkspaceMember");

const ALLOWED_SOURCES = ["chatbot", "website", "manual", "other"];

const ALLOWED_STATUSES = [
  "New",
  "Contacted",
  "Qualified",
  "Converted",
  "Lost",
];

const MAX_NAME_LENGTH = 100;
const MAX_EMAIL_LENGTH = 254;
const MAX_PHONE_LENGTH = 20;
const MAX_COMPANY_LENGTH = 150;
const MAX_NOTES_LENGTH = 5000;

const isValidId = (id) =>
  typeof id === "string" &&
  /^[a-fA-F0-9]{24}$/.test(id) &&
  mongoose.Types.ObjectId.isValid(id);

const isValidEmail = (email) =>
  typeof email === "string" &&
  email.length <= MAX_EMAIL_LENGTH &&
  /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);

const validateOptionalString = (value, maxLength) => {
  return (
    value === undefined ||
    value === null ||
    (typeof value === "string" && value.length <= maxLength)
  );
};

const validatePhone = (phone) => {
  if (phone === undefined || phone === null || phone === "") {
    return true;
  }

  return (
    typeof phone === "string" &&
    phone.length <= MAX_PHONE_LENGTH &&
    /^[+0-9\s()-]{7,20}$/.test(phone)
  );
};

// Check workspace access
const checkWorkspaceAccess = async (workspaceId, userId) => {
  return await WorkspaceMember.findOne({
    workspaceId,
    userId,
    status: "Active",
  });
};

// CREATE LEAD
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

    if (
      !workspaceId ||
      typeof name !== "string" ||
      typeof email !== "string" ||
      !name.trim() ||
      !email.trim()
    ) {
      return res.status(400).json({
        success: false,
        message: "Workspace, name and email are required",
      });
    }

    if (!isValidId(workspaceId)) {
      return res.status(400).json({
        success: false,
        message: "Invalid Workspace ID",
      });
    }

    if (name.trim().length > MAX_NAME_LENGTH) {
      return res.status(400).json({
        success: false,
        message: `Name cannot exceed ${MAX_NAME_LENGTH} characters`,
      });
    }

    if (!isValidEmail(email.trim())) {
      return res.status(400).json({
        success: false,
        message: "Please enter a valid email address",
      });
    }

    if (!validatePhone(phone)) {
      return res.status(400).json({
        success: false,
        message: "Please enter a valid phone number",
      });
    }

    if (!validateOptionalString(company, MAX_COMPANY_LENGTH)) {
      return res.status(400).json({
        success: false,
        message: `Company cannot exceed ${MAX_COMPANY_LENGTH} characters`,
      });
    }

    if (!validateOptionalString(notes, MAX_NOTES_LENGTH)) {
      return res.status(400).json({
        success: false,
        message: `Notes cannot exceed ${MAX_NOTES_LENGTH} characters`,
      });
    }

    const selectedSource = source || "manual";

    if (!ALLOWED_SOURCES.includes(selectedSource)) {
      return res.status(400).json({
        success: false,
        message: "Invalid lead source",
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

    const lead = await Lead.create({
      workspaceId,
      name: name.trim(),
      email: email.trim().toLowerCase(),
      phone: typeof phone === "string" ? phone.trim() : "",
      company: typeof company === "string" ? company.trim() : "",
      source: selectedSource,
      notes: typeof notes === "string" ? notes.trim() : "",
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

// GET WORKSPACE LEADS
const getLeads = async (req, res) => {
  try {
    const { workspaceId } = req.params;

    if (!isValidId(workspaceId)) {
      return res.status(400).json({
        success: false,
        message: "Invalid Workspace ID",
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

// UPDATE LEAD
const updateLead = async (req, res) => {
  try {
    const { leadId } = req.params;

    if (!isValidId(leadId)) {
      return res.status(400).json({
        success: false,
        message: "Invalid Lead ID",
      });
    }

    const {
      name,
      email,
      phone,
      company,
      status,
      notes,
      assignedTo,
    } = req.body;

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
      if (
        typeof name !== "string" ||
        !name.trim() ||
        name.trim().length > MAX_NAME_LENGTH
      ) {
        return res.status(400).json({
          success: false,
          message: `Name must contain 1-${MAX_NAME_LENGTH} characters`,
        });
      }

      lead.name = name.trim();
    }

    if (email !== undefined) {
      if (!isValidEmail(typeof email === "string" ? email.trim() : email)) {
        return res.status(400).json({
          success: false,
          message: "Please enter a valid email address",
        });
      }

      lead.email = email.trim().toLowerCase();
    }

    if (phone !== undefined) {
      if (!validatePhone(phone)) {
        return res.status(400).json({
          success: false,
          message: "Please enter a valid phone number",
        });
      }

      lead.phone = phone ? phone.trim() : "";
    }

    if (company !== undefined) {
      if (!validateOptionalString(company, MAX_COMPANY_LENGTH)) {
        return res.status(400).json({
          success: false,
          message: `Company cannot exceed ${MAX_COMPANY_LENGTH} characters`,
        });
      }

      lead.company = company ? company.trim() : "";
    }

    if (notes !== undefined) {
      if (!validateOptionalString(notes, MAX_NOTES_LENGTH)) {
        return res.status(400).json({
          success: false,
          message: `Notes cannot exceed ${MAX_NOTES_LENGTH} characters`,
        });
      }

      lead.notes = notes ? notes.trim() : "";
    }

    if (status !== undefined) {
      if (!ALLOWED_STATUSES.includes(status)) {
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
        if (!isValidId(assignedTo)) {
          return res.status(400).json({
            success: false,
            message: "Invalid assignee ID",
          });
        }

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

// DELETE LEAD
const deleteLead = async (req, res) => {
  try {
    const { leadId } = req.params;

    if (!isValidId(leadId)) {
      return res.status(400).json({
        success: false,
        message: "Invalid Lead ID",
      });
    }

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
