process.env.NODE_ENV    = "test";
process.env.MONGO_URI   = process.env.MONGO_URI || "mongodb://localhost:27017/healthcare_test";
process.env.JWT_SECRET  = "test-secret-key-32-chars-minimum!!";
process.env.JWT_EXPIRES_IN = "1d";
process.env.CLIENT_URL  = "http://localhost:3000";
process.env.AI_SERVICE_URL = "http://localhost:8000";
process.env.LOG_LEVEL   = "error";
