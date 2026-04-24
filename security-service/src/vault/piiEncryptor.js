/**
 * PII Encryptor — AES-256-GCM field-level encryption
 * Used to encrypt Aadhaar numbers, phone numbers, and medical notes
 * before storing in MongoDB.
 */
const crypto = require("crypto");

const ALGORITHM  = "aes-256-gcm";
const IV_LENGTH  = 16;
const TAG_LENGTH = 16;
const KEY_LENGTH = 32;

function deriveKey(secret) {
  return crypto.createHash("sha256").update(secret).digest();
}

/**
 * Encrypt plaintext → { iv, ciphertext, tag } (all hex strings)
 */
function encrypt(plaintext, secret = process.env.PII_ENCRYPTION_KEY) {
  if (!plaintext) return null;
  const key = deriveKey(secret || "default-insecure-key-change-in-prod");
  const iv  = crypto.randomBytes(IV_LENGTH);
  const cipher = crypto.createCipheriv(ALGORITHM, key, iv);
  const encrypted = Buffer.concat([cipher.update(String(plaintext), "utf8"), cipher.final()]);
  const tag = cipher.getAuthTag();
  return {
    iv:         iv.toString("hex"),
    ciphertext: encrypted.toString("hex"),
    tag:        tag.toString("hex"),
    v:          1, // version for future key rotation
  };
}

/**
 * Decrypt { iv, ciphertext, tag } → plaintext string
 */
function decrypt(encryptedObj, secret = process.env.PII_ENCRYPTION_KEY) {
  if (!encryptedObj) return null;
  const key = deriveKey(secret || "default-insecure-key-change-in-prod");
  const iv         = Buffer.from(encryptedObj.iv, "hex");
  const ciphertext = Buffer.from(encryptedObj.ciphertext, "hex");
  const tag        = Buffer.from(encryptedObj.tag, "hex");
  const decipher   = crypto.createDecipheriv(ALGORITHM, key, iv);
  decipher.setAuthTag(tag);
  return Buffer.concat([decipher.update(ciphertext), decipher.final()]).toString("utf8");
}

/**
 * Hash PII for lookup without decrypting (e.g. Aadhaar deduplication)
 */
function hashForLookup(plaintext, salt = process.env.PII_HASH_SALT) {
  return crypto.createHmac("sha256", salt || "default-salt")
    .update(String(plaintext))
    .digest("hex");
}

module.exports = { encrypt, decrypt, hashForLookup };
