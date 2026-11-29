require("dotenv").config();
const express  = require("express");
const mongoose = require("mongoose");
const cors     = require("cors");
const helmet   = require("helmet");
const { getPublicKeyPem }  = require("./src/vault/keyManager");
const { signPayload }      = require("./src/vault/keyManager");
const { encrypt, decrypt } = require("./src/vault/piiEncryptor");
const { verifyAadhaar }    = require("./src/identity/aadhaarAdapter");
const { issueToken }       = require("./src/identity/tokenIssuer");
const { validateToken }    = require("./src/identity/tokenValidator");
const { log }              = require("./src/audit/auditLogger");

const app  = express();
const PORT = process.env.SECURITY_PORT || 4000;

app.use(helmet());
app.use(cors({ origin: process.env.CLIENT_URL || "http://localhost:5000" }));
app.use(express.json());

app.use((req, res, next) => {
  const reqId = req.get("X-Request-ID");
  if (reqId) res.setHeader("X-Request-ID", reqId);
  const publicPaths = ["/health", "/public-key"];
  const secret = process.env.INTERNAL_API_SECRET;
  if (secret && !publicPaths.includes(req.path)) {
    if (req.get("X-Internal-Secret") !== secret) {
      return res.status(403).json({ error: "Forbidden: invalid internal secret" });
    }
  }
  next();
});

// ── Connect MongoDB & Start ───────────────────────────────────────
async function start() {
  try {
    await mongoose.connect(process.env.MONGO_URI || "mongodb://localhost:27017/healthcare");
    console.log("[SecurityService] MongoDB connected");
    app.listen(PORT, () => console.log(`[SecurityService] Running on port ${PORT}`));
  } catch (e) {
    console.error(e.message);
    process.exit(1);
  }
}

// ── Routes ──────────────────────────────────────────────────────
app.get("/health", (_, res) => res.json({ status: "ok", service: "security-service" }));

// Return public key for hospital scanners
app.get("/public-key", (_, res) => {
  res.json({ publicKeyPem: getPublicKeyPem() });
});

// Aadhaar identity verification
app.post("/verify/aadhaar", async (req, res) => {
  try {
    const { aadhaarNumber, patientId } = req.body || {};
    if (!aadhaarNumber) {
      return res.status(400).json({ error: "aadhaarNumber is required" });
    }
    const result = await verifyAadhaar(aadhaarNumber);
    await log({
      userId: patientId,
      action: "AADHAAR_VERIFIED",
      severity: result.verified ? "info" : "warn",
      ipAddress: req.ip,
      metadata: { aadhaarLast4: result.aadhaarLast4 },
    });
    res.json(result);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Issue a Fast Pass token
app.post("/token/issue", async (req, res) => {
  try {
    const { patientId, hospitalName, itineraryId } = req.body || {};
    if (!patientId || !hospitalName || !itineraryId) {
      return res.status(400).json({ error: "patientId, hospitalName, and itineraryId are required" });
    }
    const tokenData = issueToken(req.body);
    await log({
      userId: patientId,
      action: "FASTPASS_ISSUED",
      resource: "FastPass",
      resourceId: tokenData.token,
      ipAddress: req.ip,
      severity: "info",
    });
    res.json(tokenData);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Validate / scan a Fast Pass token
app.post("/token/validate", async (req, res) => {
  try {
    const { payload, signature } = req.body || {};
    if (!payload || !signature) {
      return res.status(400).json({ valid: false, reason: "MISSING_PAYLOAD_OR_SIGNATURE" });
    }
    const result = validateToken(payload, signature);
    await log({
      action: "FASTPASS_SCANNED",
      resource: "FastPass",
      resourceId: payload?.token,
      ipAddress: req.ip,
      severity: result.valid ? "info" : "warn",
      metadata: { valid: result.valid, reason: result.reason },
    });
    res.json(result);
  } catch (err) {
    res.status(500).json({ valid: false, reason: err.message });
  }
});

// Sign arbitrary payload
app.post("/sign", async (req, res) => {
  try {
    const { payload } = req.body || {};
    if (!payload) {
      return res.status(400).json({ error: "payload is required" });
    }
    const signature = signPayload(typeof payload === "string" ? payload : JSON.stringify(payload));
    res.json({ signature });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Encrypt PII field
app.post("/vault/encrypt", async (req, res) => {
  try {
    const { value, patientId } = req.body || {};
    if (!value) {
      return res.status(400).json({ error: "value is required" });
    }
    const encrypted = encrypt(value);
    await log({ userId: patientId, action: "PII_ACCESSED", resource: "Vault", ipAddress: req.ip, severity: "info" });
    res.json({ encrypted });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Decrypt PII field
app.post("/vault/decrypt", async (req, res) => {
  try {
    const { encrypted, patientId } = req.body || {};
    if (!encrypted || !encrypted.ciphertext) {
      return res.status(400).json({ error: "encrypted object is required" });
    }
    const value = decrypt(encrypted);
    await log({ userId: patientId, action: "PII_ACCESSED", resource: "Vault", ipAddress: req.ip, severity: "info" });
    res.json({ value });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

if (require.main === module) {
  start();
}
module.exports = app;
