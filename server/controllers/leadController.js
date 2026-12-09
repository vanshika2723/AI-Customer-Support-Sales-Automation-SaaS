
const mongoose = require("mongoose");

const Lead = require("../models/Lead");
const Conversation = require("../models/Conversation");
const Message = require("../models/Message");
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
const MAX_NOTES_LENGTH = 2000;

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

// CHECK ACTIVE WORKSPACE MEMBERSHIP
const checkWorkspaceAccess = async (workspaceId, userId) => {
  return WorkspaceMember.findOne({
    workspaceId,
    userId,
    status: "Active",
  });
};

// CHECK OWNER ROLE
const checkWorkspaceOwner = async (workspaceId, userId) => {
  return WorkspaceMember.findOne({
    workspaceId,
    userId,
    role: "Owner",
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

// GET WORKSPACE LEADS WITH SEARCH AND FILTERS
const getLeads = async (req, res) => {
  try {
    const { workspaceId } = req.params;
    const { search, status, source, assignedTo } = req.query;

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

    const filter = { workspaceId };

    if (status && status !== "All") {
      if (!ALLOWED_STATUSES.includes(status)) {
        return res.status(400).json({
          success: false,
          message: "Invalid lead status",
        });
      }

      filter.status = status;
    }

    if (source && source !== "All") {
      if (!ALLOWED_SOURCES.includes(source)) {
        return res.status(400).json({
          success: false,
          message: "Invalid lead source",
        });
      }

      filter.source = source;
    }

    if (assignedTo === "unassigned") {
      filter.assignedTo = null;
    } else if (assignedTo) {
      if (!isValidId(assignedTo)) {
        return res.status(400).json({
          success: false,
          message: "Invalid assignee ID",
        });
      }

      filter.assignedTo = assignedTo;
    }

    if (search && search.trim()) {
      const safeSearch = search.trim().slice(0, 100);

      const escapedSearch = safeSearch.replace(
        /[.*+?^${}()|[\]\\]/g,
        "\\$&"
      );

      filter.$or = [
        { name: { $regex: escapedSearch, $options: "i" } },
        { email: { $regex: escapedSearch, $options: "i" } },
        { company: { $regex: escapedSearch, $options: "i" } },
        { phone: { $regex: escapedSearch, $options: "i" } },
      ];
    }

    const leads = await Lead.find(filter)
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

// GET LEAD CONVERSATIONS AND MESSAGE HISTORY
const getLeadConversations = async (req, res) => {
  try {
    const { leadId } = req.params;

    if (!isValidId(leadId)) {
      return res.status(400).json({
        success: false,
        message: "Invalid Lead ID",
      });
    }

    const lead = await Lead.findById(leadId).lean();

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

    const conversations = await Conversation.find({
      workspaceId: lead.workspaceId,
      leadId: lead._id,
    })
      .sort({ lastMessageAt: -1, createdAt: -1 })
      .lean();

    const conversationsWithMessages = await Promise.all(
      conversations.map(async (conversation) => {
        const messages = await Message.find({
          conversationId: conversation._id,
          isInternal: { $ne: true },
          senderType: { $nin: ["internal"] },
        })
          .sort({ createdAt: 1 })
          .lean();

        return {
          ...conversation,
          messages,
        };
      })
    );

    return res.status(200).json({
      success: true,
      lead: {
        _id: lead._id,
        name: lead.name,
        email: lead.email,
        phone: lead.phone,
      },
      count: conversationsWithMessages.length,
      conversations: conversationsWithMessages,
    });
  } catch (error) {
    console.error("Get Lead Conversations Error:", error.message);

    return res.status(500).json({
      success: false,
      message: "Unable to fetch lead conversations",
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

    // Only Owners can assign or unassign leads
    if (assignedTo !== undefined && membership.role !== "Owner") {
      return res.status(403).json({
        success: false,
        message: "Only workspace owners can assign leads",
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
          role: "Support Agent",
        });

        if (!assigneeMembership) {
          return res.status(400).json({
            success: false,
            message: "Assignee must be an active Support Agent in this workspace",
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

    // Only Owners can delete leads
    if (membership.role !== "Owner") {
      return res.status(403).json({
        success: false,
        message: "Only workspace owners can delete leads",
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

// EXPORT WORKSPACE LEADS AS CSV
const exportLeadsCSV = async (req, res) => {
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

    // Only Owners can export leads
    if (membership.role !== "Owner") {
      return res.status(403).json({
        success: false,
        message: "Only workspace owners can export leads",
      });
    }

    const leads = await Lead.find({ workspaceId })
      .populate("assignedTo", "fullName email")
      .sort({ createdAt: -1 })
      .lean();

    const escapeCSV = (value) => {
      let text = String(value ?? "");

      // Prevent CSV formula injection
      if (/^[\s]*[=+\-@]/.test(text)) {
        text = `'${text}`;
      }

      return `"${text.replace(/"/g, '""')}"`;
    };

    const headers = [
      "Name",
      "Email",
      "Phone",
      "Company",
      "Source",
      "Status",
      "Notes",
      "Assigned To",
      "Created At",
    ];

    const rows = leads.map((lead) => [
      lead.name,
      lead.email,
      lead.phone,
      lead.company,
      lead.source,
      lead.status,
      lead.notes,
      lead.assignedTo?.fullName || "Unassigned",
      lead.createdAt
        ? new Date(lead.createdAt).toISOString()
        : "",
    ]);

    const csv = [
      headers.map(escapeCSV).join(","),
      ...rows.map((row) => row.map(escapeCSV).join(",")),
    ].join("\r\n");

    res.setHeader("Content-Type", "text/csv; charset=utf-8");
    res.setHeader(
      "Content-Disposition",
      'attachment; filename="vireleo-leads.csv"'
    );

    return res.status(200).send("\uFEFF" + csv);
  } catch (error) {
    console.error("Export Leads CSV Error:", error.message);

    return res.status(500).json({
      success: false,
      message: "Unable to export leads",
    });
  }
};

module.exports = {
  createLead,
  getLeads,
  getLeadConversations,
  updateLead,
  deleteLead,
  exportLeadsCSV,
};
