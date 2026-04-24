/**
 * Fast Pass Token Issuer
 * Generates cryptographically signed single-use QR tokens.
 */
const { v4: uuidv4 } = require("uuid");
const { signPayload } = require("../vault/keyManager");

/**
 * Issue a new Fast Pass token.
 * @param {Object} params - patient, hospital, itinerary details
 * @returns {{ token, payload, signature, expiresAt }}
 */
function issueToken({ patientId, patientName, hospitalName, itineraryId, appointmentDate, appointmentTime, ttlDays = 3 }) {
  const token     = `HC-${uuidv4().replace(/-/g, "").toUpperCase().slice(0, 20)}`;
  const issuedAt  = new Date();
  const expiresAt = new Date(issuedAt.getTime() + ttlDays * 24 * 60 * 60 * 1000);

  const payload = {
    token, patientId, patientName, hospitalName,
    itineraryId, appointmentDate, appointmentTime,
    issuedAt:  issuedAt.toISOString(),
    expiresAt: expiresAt.toISOString(),
  };

  const signature = signPayload(JSON.stringify(payload));

  return { token, payload, signature, expiresAt, issuedAt };
}

module.exports = { issueToken };
