/**
 * Aadhaar / ABHA Identity Adapter
 * Production: integrate with UIDAI Aadhaar Verification API
 * https://developer.uidai.gov.in/
 */
const crypto = require("crypto");

async function verifyAadhaar(aadhaarNumber, otp = null) {
  // SIMULATED — always returns verified in development
  // Production: POST to UIDAI API with OTP-based eKYC
  if (!aadhaarNumber || aadhaarNumber.length !== 12) {
    return { verified: false, error: "Invalid Aadhaar number format" };
  }
  return {
    verified:     true,
    aadhaarLast4: aadhaarNumber.slice(-4),
    abhaId:       `ABHA-${crypto.randomBytes(4).toString("hex").toUpperCase()}`,
    nameMatch:    true,
    verifiedAt:   new Date().toISOString(),
  };
}

async function generateABHAId(patientData) {
  // ABHA — Ayushman Bharat Health Account
  return `ABHA-${Date.now().toString(36).toUpperCase()}`;
}

module.exports = { verifyAadhaar, generateABHAId };
