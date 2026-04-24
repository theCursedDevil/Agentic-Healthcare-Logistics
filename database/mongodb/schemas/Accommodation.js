/**
 * Accommodation Schema
 * Verified Dharamshalas, NGO shelters, and guest houses near hospitals.
 */
const mongoose = require('mongoose');

const accommodationSchema = new mongoose.Schema({
  name: { type: String, required: true, trim: true },
  type: {
    type: String,
    enum: ['Dharamshala', 'Guest House', 'NGO Shelter', 'Lodge', 'Hospital Hostel'],
    required: true,
  },

  // Hospital proximity (multiple hospitals can be nearby)
  nearby_hospitals: [{ type: String, trim: true }],

  // Contact
  address:      { type: String, trim: true },
  phone:        { type: String, trim: true },
  phone2:       { type: String, trim: true },
  contact_name: { type: String, trim: true },
  email:        { type: String, trim: true },
  website:      { type: String, trim: true },

  // Pricing
  price_per_night: { type: Number, default: 0, min: 0 },
  price_notes:     { type: String },   // e.g. "Free for BPL patients"

  // Location
  lat:         { type: Number },
  lng:         { type: Number },
  distance_km: { type: Number },       // from nearest hospital

  // Quality
  rating:   { type: Number, min: 0, max: 5, default: 0 },
  verified: { type: Boolean, default: false },
  verified_by:   { type: String },     // name of verifying org
  verified_date: { type: Date },

  // Capacity
  capacity_beds:  { type: Number, default: 0 },
  available_beds: { type: Number, default: 0 },
  male_beds:      { type: Number, default: 0 },
  female_beds:    { type: Number, default: 0 },

  // Amenities
  amenities: [{ type: String }],
  // e.g. ["Free meals", "AC", "Wi-Fi", "Wheelchair access", "Lockers", "Hot water"]

  // Admin
  ngo_registered: { type: Boolean, default: false },
  ngo_reg_number: { type: String },
  trust_name:     { type: String },
  active:         { type: Boolean, default: true },
}, {
  timestamps: true,
});

// Full-text index for AI service queries
accommodationSchema.index({ nearby_hospitals: 'text', name: 'text', type: 'text' });

// Geo index for map queries
accommodationSchema.index({ lat: 1, lng: 1 });

module.exports = mongoose.model('Accommodation', accommodationSchema);
