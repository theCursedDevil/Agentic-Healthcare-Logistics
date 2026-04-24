require("dotenv").config();
const express  = require("express");
const mongoose = require("mongoose");
const cors     = require("cors");
const helmet   = require("helmet");
const { getPublicKeyPem }  = require("./src/vault/keyManager");
const { signPayload, verifySignature } = require("./src/vault/keyManager");
const { verifyAadhaar }   = require("./src/identity/aadhaarAdapter");
const { issueToken }       = require("./src/identity/tokenIssuer");
const { validateToken }    = require("./src/identity/tokenValidator");
const { log }              = require("./src/audit/auditLogger");

const app  = express();
const PORT = process.env.SECURITY_PORT || 4000;

app.use(helmet());
app.use(cors({ origin: process.env.CLIENT_URL || "http://localhost:5000" }));
app.use(express.json());

// ── Connect MongoDB ─────────────────────────────────────────────
mongoose.connect(process.env.MONGO_URI || "mongodb://localhost:27017/healthcare")
  .then(() => console.log("[SecurityService] MongoDB connected"))
  .catch((e) => { console.error(e.message); process.exit(1); });

// ── Routes ──────────────────────────────────────────────────────
app.get("/health", (_, res) => res.json({ status: "ok", service: "security-service" }));

// Return public key for hospital scanners
app.get("/public-key", (_, res) => {
  res.json({ publicKeyPem: getPublicKeyPem() });
});

// Aadhaar identity verification
app.post("/verify/aadhaar", async (req, res) => {
  const { aadhaarNumber, patientId } = req.body;
  const result = await verifyAadhaar(aadhaarNumber);
  await log({ userId: patientId, action: "AADHAAR_VERIFIED", severity: result.verified ? "info" : "warn",
               ipAddress: req.ip, metadata: { aadhaarLast4: result.aadhaarLast4 } });
  res.json(result);
});

// Issue a Fast Pass token
app.post("/token/issue", async (req, res) => {
  try {
    const tokenData = issueToken(req.body);
    await log({ userId: req.body.patientId, action: "FASTPASS_ISSUED",
                resource: "FastPass", resourceId: tokenData.token,
                ipAddress: req.ip, severity: "info" });
    res.json(tokenData);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Validate / scan a Fast Pass token
app.post("/token/validate", async (req, res) => {
  const { payload, signature } = req.body;
  const result = validateToken(payload, signature);
  await log({ action: "FASTPASS_SCANNED", resource: "FastPass",
               resourceId: payload?.token, ipAddress: req.ip,
               severity: result.valid ? "info" : "warn",
               metadata: { valid: result.valid, reason: result.reason } });
  res.json(result);
});

// Sign arbitrary payload
app.post("/sign", async (req, res) => {
  try {
    const { payload } = req.body;
    const signature = signPayload(typeof payload === "string" ? payload : JSON.stringify(payload));
    res.json({ signature });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.listen(PORT, () => console.log(`[SecurityService] Running on port ${PORT}`));
module.exports = app;
