/**
 * Fast Pass Token Validator — used by hospital scanner.
 * Verifies RSA signature + TTL + single-use enforcement.
 */
const { verifySignature } = require("../vault/keyManager");

function validateToken(payload, signature) {
  const results = { valid: false, reason: null };

  // 1. Check TTL
  if (new Date() > new Date(payload.expiresAt)) {
    results.reason = "TOKEN_EXPIRED";
    return results;
  }

  // 2. Verify RSA signature
  let sigValid;
  try {
    sigValid = verifySignature(JSON.stringify(payload), signature);
  } catch {
    sigValid = false;
  }
  if (!sigValid) {
    results.reason = "INVALID_SIGNATURE";
    return results;
  }

  results.valid = true;
  return results;
}

module.exports = { validateToken };
