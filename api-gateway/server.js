require('dotenv').config();
const express = require('express');
const http = require('http');
const mongoose = require('mongoose');
const cors = require('cors');
const helmet = require('helmet');

const authRoutes       = require('./src/routes/authRoutes');
const itineraryRoutes  = require('./src/routes/itineraryRoutes');
const agentRoutes      = require('./src/routes/agentRoutes');
const fastPassRoutes   = require('./src/routes/fastPassRoutes');

const { validateEnv } = require('./src/config/env');
const { connectDB, disconnectDB } = require('./src/config/db');
const { authMiddleware } = require('./src/middleware/authMiddleware');
const { requestLogger, generalLimiter, authLimiter, agentLimiter, errorHandler, notFound, logger } = require('./src/middleware/utils');
const { initWebSocket } = require('./src/services/websocketService');

validateEnv();

/* ── App setup ─────────────────────────────────────────────────────── */
const app = express();
const server = http.createServer(app);
app.set('trust proxy', 1);

/* ── Security headers ── */
app.use(helmet({
  crossOriginResourcePolicy: { policy: 'cross-origin' },
}));

/* ── CORS ── */
app.use(cors({
  origin: process.env.CLIENT_URL || 'http://localhost:3000',
  credentials: true,
  methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization'],
}));

/* ── Body parsing ── */
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true }));

/* ── Logging & rate limiting ── */
app.use(requestLogger);
app.use(generalLimiter);

/* ── Health check (public) ── */
app.get('/health', (req, res) => {
  res.json({
    status: 'ok',
    service: 'agentic-healthcare-api-gateway',
    timestamp: new Date().toISOString(),
    uptime: process.uptime(),
    mongoStatus: mongoose.connection.readyState === 1 ? 'connected' : 'disconnected',
  });
});

/* ── Routes ── */
app.use('/api/auth',        authLimiter, authRoutes);
app.use('/api/itineraries', itineraryRoutes);
app.use('/api/fastpass',    fastPassRoutes);
app.use('/api/agents',      agentLimiter, agentRoutes);
app.get('/api/patients/stats', agentLimiter, authMiddleware, agentRoutes.getPatientStats);
app.post('/api/voice/transcribe', agentLimiter, authMiddleware, agentRoutes.proxyVoiceTranscribe);

/* ── 404 + Error handlers ── */
app.use(notFound);
app.use(errorHandler);

/* ── Start server ───────────────────────────────────────────────────── */
const PORT = process.env.PORT || 5000;

const start = async () => {
  await connectDB();

  // Init WebSocket
  initWebSocket(server);

  server.listen(PORT, () => {
    logger.info(`API Gateway running on port ${PORT}`);
    logger.info(`Environment: ${process.env.NODE_ENV || 'development'}`);
  });
};

if (require.main === module) {
  start();
}

/* ── Graceful shutdown ── */
process.on('SIGTERM', async () => {
  logger.info('SIGTERM received — shutting down gracefully');
  server.close(async () => {
    await disconnectDB();
    logger.info('Server closed');
    process.exit(0);
  });
});

process.on('unhandledRejection', (reason) => {
  logger.error('Unhandled rejection:', reason);
});

module.exports = app; // for testing
