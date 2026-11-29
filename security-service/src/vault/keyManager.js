/**
 * Key Manager — loads and caches RSA key pairs.
 * In production: use AWS KMS, HashiCorp Vault, or Azure Key Vault.
 */
const crypto = require("crypto");
const fs     = require("fs");
const path   = require("path");

const KEYS_DIR = path.join(__dirname, "../../keys");
let _privateKey = null;
let _publicKey  = null;

function canonicalStringify(value) {
  if (value === null || typeof value !== "object") {
    return JSON.stringify(value);
  }
  if (Array.isArray(value)) {
    return `[${value.map(canonicalStringify).join(",")}]`;
  }
  const keys = Object.keys(value).sort();
  return `{${keys.map((k) => `${JSON.stringify(k)}:${canonicalStringify(value[k])}`).join(",")}}`;
}

function ensureKeysDir() {
  if (!fs.existsSync(KEYS_DIR)) fs.mkdirSync(KEYS_DIR, { recursive: true });
}

function generateAndSaveRSAKeys() {
  ensureKeysDir();
  const { privateKey, publicKey } = crypto.generateKeyPairSync("rsa", {
    modulusLength: 2048,
    publicKeyEncoding:  { type: "spki",  format: "pem" },
    privateKeyEncoding: { type: "pkcs8", format: "pem" },
  });
  fs.writeFileSync(path.join(KEYS_DIR, "private.pem"), privateKey, { mode: 0o600 });
  fs.writeFileSync(path.join(KEYS_DIR, "public.pem"),  publicKey);
  console.log("[KeyManager] RSA-2048 key pair generated and saved");
  return { privateKey, publicKey };
}

function loadKeys() {
  if (_privateKey && _publicKey) return { privateKey: _privateKey, publicKey: _publicKey };

  const privPath = path.join(KEYS_DIR, "private.pem");
  const pubPath  = path.join(KEYS_DIR, "public.pem");

  if (fs.existsSync(privPath) && fs.existsSync(pubPath)) {
    _privateKey = fs.readFileSync(privPath, "utf8");
    _publicKey  = fs.readFileSync(pubPath,  "utf8");
    console.log("[KeyManager] RSA keys loaded from disk");
  } else {
    const generated = generateAndSaveRSAKeys();
    _privateKey = generated.privateKey;
    _publicKey  = generated.publicKey;
  }
  return { privateKey: _privateKey, publicKey: _publicKey };
}

function signPayload(payload) {
  const { privateKey } = loadKeys();
  const sign = crypto.createSign("RSA-SHA256");
  sign.update(typeof payload === "string" ? payload : canonicalStringify(payload));
  return sign.sign(privateKey, "base64");
}

function verifySignature(payload, signatureBase64) {
  const { publicKey } = loadKeys();
  const verify = crypto.createVerify("RSA-SHA256");
  verify.update(typeof payload === "string" ? payload : canonicalStringify(payload));
  return verify.verify(publicKey, signatureBase64, "base64");
}

function getPublicKeyPem() {
  const { publicKey } = loadKeys();
  return publicKey;
}

module.exports = { loadKeys, signPayload, verifySignature, getPublicKeyPem, canonicalStringify };

