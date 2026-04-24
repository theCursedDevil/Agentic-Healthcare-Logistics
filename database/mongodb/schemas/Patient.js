/**
 * Patient Schema
 * Extended profile linked to a User account.
 * Stores medical history, location, and language preference.
 */
const mongoose = require('mongoose');

const patientSchema = new mongoose.Schema({
  userId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true,
    unique: true,
    index: true,
  },

  // Identity (PII — encrypted at rest by security-service)
  aadhaarLast4:  { type: String, maxlength: 4 },
  abhaId:        { type: String, trim: true },   // Ayushman Bharat Health Account

  // Medical
  bloodGroup: {
    type: String,
    enum: ['A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-'],
  },
  allergies:          [{ type: String, trim: true }],
  chronicConditions:  [{ type: String, trim: true }],
  currentMedications: [{ type: String, trim: true }],
  disabilities:       [{ type: String, trim: true }],

  // Location
  village:  { type: String, trim: true },
  taluka:   { type: String, trim: true },
  district: { type: String, trim: true },
  state:    { type: String, default: 'Maharashtra', trim: true },
  pincode:  { type: String, match: /^[0-9]{6}$/ },

  // Contact
  emergencyContact: {
    name:     { type: String, trim: true },
    phone:    { type: String, trim: true },
    relation: { type: String, trim: true },
  },

  // Preferences
  language: {
    type: String,
    enum: ['en-IN', 'hi-IN', 'mr-IN', 'ta-IN', 'te-IN', 'gu-IN'],
    default: 'hi-IN',
  },
  accessibilityNeeds: [{ type: String }],  // e.g. wheelchair, stretcher

  // Stats (denormalised for dashboard speed)
  totalJourneys:    { type: Number, default: 0 },
  completedJourneys:{ type: Number, default: 0 },
  totalSpentINR:    { type: Number, default: 0 },
}, {
  timestamps: true,
});

// Full-text search on village + district
patientSchema.index({ village: 'text', district: 'text', state: 'text' });

module.exports = mongoose.model('Patient', patientSchema);
