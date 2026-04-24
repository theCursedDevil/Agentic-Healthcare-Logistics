/**
 * Hospital Schema
 * Government and public hospital metadata.
 * Sourced from NHA (National Health Authority) registry.
 */
const mongoose = require('mongoose');

const hospitalSchema = new mongoose.Schema({
  name:          { type: String, required: true, trim: true },
  official_name: { type: String, trim: true },
  type: {
    type: String,
    enum: ['Government / AIIMS', 'Government / Municipal', 'Government / Specialist',
           'Government / District', 'Private', 'Trust'],
    default: 'Government / District',
  },

  // Contact
  address:   { type: String },
  phone:     { type: String },
  emergency: { type: String },
  email:     { type: String },
  website:   { type: String },

  // OPD Info
  opd_timings:   { type: String },
  opd_token_from:{ type: String },   // e.g. "07:30 AM"
  departments:   [{ type: String }],

  // Transport
  nearest_station: { type: String },
  nearest_bus:     { type: String },
  auto_available:  { type: Boolean, default: true },

  // Facilities
  beds:             { type: Number },
  icu_beds:         { type: Number },
  has_dharamshala:  { type: Boolean, default: false },
  has_canteen:      { type: Boolean, default: false },
  has_pharmacy:     { type: Boolean, default: false },
  has_blood_bank:   { type: Boolean, default: false },
  wheelchair_access:{ type: Boolean, default: true },

  // Location
  city:   { type: String },
  state:  { type: String, default: 'Maharashtra' },
  pincode:{ type: String },
  lat:    { type: Number },
  lng:    { type: Number },

  active: { type: Boolean, default: true },
}, {
  timestamps: true,
});

hospitalSchema.index({ name: 'text', departments: 'text', city: 'text' });
hospitalSchema.index({ lat: 1, lng: 1 });

module.exports = mongoose.model('Hospital', hospitalSchema);
