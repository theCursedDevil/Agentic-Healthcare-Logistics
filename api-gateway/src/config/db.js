const mongoose = require("mongoose");
const { logger } = require("../middleware/utils");

let isConnected = false;

const connectDB = async () => {
  if (isConnected) return;

  const opts = {
    serverSelectionTimeoutMS: 5000,
    socketTimeoutMS: 45000,
    maxPoolSize: 10,
  };

  try {
    const conn = await mongoose.connect(process.env.MONGO_URI, opts);
    isConnected = true;
    logger.info(`MongoDB connected: ${conn.connection.host}:${conn.connection.port}/${conn.connection.name}`);

    mongoose.connection.on("disconnected", () => {
      logger.warn("MongoDB disconnected — will retry automatically");
      isConnected = false;
    });

    mongoose.connection.on("reconnected", () => {
      logger.info("MongoDB reconnected");
      isConnected = true;
    });

    mongoose.connection.on("error", (err) => {
      logger.error("MongoDB connection error:", err.message);
      isConnected = false;
    });

  } catch (err) {
    logger.error("MongoDB initial connection failed:", err.message);
    process.exit(1);
  }
};

const disconnectDB = async () => {
  if (isConnected) {
    await mongoose.connection.close();
    isConnected = false;
    logger.info("MongoDB disconnected gracefully");
  }
};

const getDBStatus = () => ({
  state: mongoose.connection.readyState,
  status: ["disconnected","connected","connecting","disconnecting"][mongoose.connection.readyState] ?? "unknown",
  host: mongoose.connection.host,
  name: mongoose.connection.name,
});

module.exports = { connectDB, disconnectDB, getDBStatus };
