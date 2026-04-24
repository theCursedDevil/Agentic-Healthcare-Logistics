/**
 * Audit Logger — writes immutable events to MongoDB AuditLog collection.
 * All security events (logins, token issuances, scans) flow through here.
 */
const mongoose = require("mongoose");

const auditSchema = new mongoose.Schema({
  userId:     { type: String },
  action:     { type: String, required: true },
  resource:   { type: String },
  resourceId: { type: String },
  ipAddress:  { type: String },
  userAgent:  { type: String },
  metadata:   { type: mongoose.Schema.Types.Mixed },
  severity:   { type: String, enum: ["info","warn","error"], default: "info" },
  createdAt:  { type: Date, default: Date.now, immutable: true },
}, { timestamps: false });

// Block updates — audit log is write-once
auditSchema.pre(["updateOne","findOneAndUpdate","updateMany"], function() {
  throw new Error("AuditLog is immutable — updates are not allowed");
});

const AuditLog = mongoose.models.AuditLog || mongoose.model("AuditLog", auditSchema);

async function log({ userId, action, resource, resourceId, ipAddress, userAgent, metadata, severity = "info" }) {
  try {
    await AuditLog.create({ userId, action, resource, resourceId, ipAddress, userAgent, metadata, severity });
  } catch (err) {
    console.error("[AuditLogger] Failed to write audit log:", err.message);
  }
}

module.exports = { log, AuditLog };
