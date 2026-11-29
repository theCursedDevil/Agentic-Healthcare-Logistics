const mongoose = require('mongoose');

/* ── Itinerary ─────────────────────────────────────────────────────── */
const itinerarySchema = new mongoose.Schema({
  userId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true,
    index: true,
  },
  fromVillage: { type: String, required: true, trim: true },
  toHospital:  { type: String, required: true, trim: true },
  hospitalName: { type: String, trim: true },
  appointmentDate: { type: Date, required: true },
  appointmentTime: { type: String },
  doctor:      { type: String, trim: true },
  department:  { type: String, trim: true },
  patientsCount: { type: Number, default: 1, min: 1, max: 20 },
  specialNeeds: { type: String, trim: true },

  transport: {
    name:       { type: String },
    type:       { type: String, enum: ['train', 'bus', 'auto', 'combo'] },
    fare:       { type: Number },
    departure:  { type: String },
    duration:   { type: String },
    verified:   { type: Boolean, default: false },
  },

  accommodation: {
    name:       { type: String },
    type:       { type: String },
    distance:   { type: String },
    pricePerNight: { type: Number, default: 0 },
    verified:   { type: Boolean, default: false },
  },

  totalCost:   { type: Number, default: 0 },

  status: {
    type: String,
    enum: ['pending', 'active', 'completed', 'cancelled'],
    default: 'pending',
  },

  fastPassId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'FastPass',
  },

  agentLogs: [{
    agent:     { type: String },
    message:   { type: String },
    timestamp: { type: Date, default: Date.now },
  }],
}, {
  timestamps: true,
});

itinerarySchema.index({ userId: 1, appointmentDate: -1 });

/* ── FastPass ──────────────────────────────────────────────────────── */
const fastPassSchema = new mongoose.Schema({
  userId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true,
    index: true,
  },
  itineraryId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Itinerary',
    required: true,
  },
  token: {
    type: String,
    required: true,
    unique: true,
  },
  signature: {
    type: String, // RSA-2048 signature of payload
  },
  signedPayloadJson: {
    type: String, // Canonical JSON string signed by security-service
  },
  hospitalName: { type: String },
  patientName:  { type: String },
  appointmentDate: { type: Date },
  appointmentTime: { type: String },
  doctor:       { type: String },
  department:   { type: String },

  status: {
    type: String,
    enum: ['valid', 'used', 'expired', 'revoked'],
    default: 'valid',
  },
  expiresAt: {
    type: Date,
    required: true,
    index: { expireAfterSeconds: 0 }, // MongoDB TTL auto-delete
  },
  usedAt: { type: Date },
  usedByScannerId: { type: String },
}, {
  timestamps: true,
});

/* ── AuditLog ──────────────────────────────────────────────────────── */
const auditLogSchema = new mongoose.Schema({
  userId:    { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  action:    { type: String, required: true },
  resource:  { type: String },
  resourceId:{ type: String },
  ipAddress: { type: String },
  userAgent: { type: String },
  metadata:  { type: mongoose.Schema.Types.Mixed },
  severity:  { type: String, enum: ['info', 'warn', 'error'], default: 'info' },
}, {
  timestamps: true,
});

// immutable audit log – no updates
auditLogSchema.pre(['updateOne', 'findOneAndUpdate', 'updateMany'], function() {
  throw new Error('AuditLog is immutable');
});

const Itinerary = mongoose.model('Itinerary', itinerarySchema);
const FastPass  = mongoose.model('FastPass', fastPassSchema);
const AuditLog  = mongoose.model('AuditLog', auditLogSchema);

module.exports = { Itinerary, FastPass, AuditLog };
