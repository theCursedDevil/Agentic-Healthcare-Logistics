/**
 * Validates required environment variables at startup.
 * Throws if any required var is missing.
 */
const REQUIRED = ["MONGO_URI", "JWT_SECRET"];
const DEFAULTS = {
  NODE_ENV:        "development",
  PORT:            "5000",
  JWT_EXPIRES_IN:  "7d",
  CLIENT_URL:      "http://localhost:3000",
  AI_SERVICE_URL:  "http://localhost:8000",
  LOG_LEVEL:       "info",
};

function validateEnv() {
  const missing = REQUIRED.filter((key) => !process.env[key]);
  if (missing.length > 0) {
    throw new Error(`Missing required env vars: ${missing.join(", ")}\nCopy .env.example to .env and fill in values.`);
  }

  // Apply defaults for optional vars
  for (const [key, val] of Object.entries(DEFAULTS)) {
    if (!process.env[key]) process.env[key] = val;
  }

  // Warn about insecure JWT secret
  if (process.env.JWT_SECRET && process.env.JWT_SECRET.length < 32) {
    console.warn("⚠  JWT_SECRET is too short — use at least 32 characters in production");
  }
}

const config = () => ({
  nodeEnv:      process.env.NODE_ENV,
  port:         parseInt(process.env.PORT, 10),
  mongoUri:     process.env.MONGO_URI,
  jwtSecret:    process.env.JWT_SECRET,
  jwtExpiresIn: process.env.JWT_EXPIRES_IN,
  clientUrl:    process.env.CLIENT_URL,
  aiServiceUrl: process.env.AI_SERVICE_URL,
  logLevel:     process.env.LOG_LEVEL,
  isProd:       process.env.NODE_ENV === "production",
  isDev:        process.env.NODE_ENV === "development",
});

module.exports = { validateEnv, config };
