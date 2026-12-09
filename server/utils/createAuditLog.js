const AuditLog = require("../models/AuditLog");

const createAuditLog = async ({
  workspaceId,
  actorId,
  action,
  resource,
  resourceId = null,
  description,
  metadata = {},
  req,
}) => {
  try {
    await AuditLog.create({
      workspaceId,
      actorId: actorId || null,
      action,
      resource,
      resourceId,
      description,
      metadata,
      ipAddress: req?.ip || "",
    });
  } catch (error) {
    console.error("Audit Log Error:", error.message);
  }
};

module.exports = createAuditLog;