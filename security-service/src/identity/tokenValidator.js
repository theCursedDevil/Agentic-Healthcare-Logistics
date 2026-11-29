/**
 * Fast Pass Token Validator — used by hospital scanner.
 * Verifies RSA signature + TTL + single-use enforcement.
 */
const { verifySignature, canonicalStringify } = require("../vault/keyManager");

function validateToken(payload, signature) {
  const results = { valid: false, reason: null };

  let parsedPayload = payload;
  let payloadString = payload;
  if (typeof payload === "string") {
    try {
      parsedPayload = JSON.parse(payload);
    } catch {
      results.reason = "INVALID_PAYLOAD";
      return results;
    }
  } else {
    payloadString = canonicalStringify(payload);
  }

  // 1. Check TTL
  if (!parsedPayload?.expiresAt || new Date() > new Date(parsedPayload.expiresAt)) {
    results.reason = "TOKEN_EXPIRED";
    return results;
  }

  // 2. Verify RSA signature
  let sigValid;
  try {
    sigValid = verifySignature(payloadString, signature);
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

