const { decrypt } = require("./piiEncryptor");

/**
 * Decrypts a MongoDB document's PII fields in-place.
 * Fields listed in PII_FIELDS will be decrypted if they are objects
 * with { iv, ciphertext, tag }.
 */
const PII_FIELDS = ["aadhaar", "phone", "email", "medicalNotes", "address"];

function decryptDocument(doc) {
  if (!doc) return doc;
  const result = { ...doc };
  for (const field of PII_FIELDS) {
    if (result[field] && typeof result[field] === "object" && result[field].ciphertext) {
      try {
        result[field] = decrypt(result[field]);
      } catch {
        result[field] = "[DECRYPTION FAILED]";
      }
    }
  }
  return result;
}

function decryptDocuments(docs) {
  return (docs || []).map(decryptDocument);
}

module.exports = { decryptDocument, decryptDocuments, PII_FIELDS };
