const crypto = require('crypto');
const rateLimit = require('express-rate-limit');
const winston = require('winston');

/* ── Winston Logger ─────────────────────────────────────────────────── */
const logger = winston.createLogger({
  level: process.env.LOG_LEVEL || 'info',
  format: winston.format.combine(
    winston.format.timestamp(),
    winston.format.errors({ stack: true }),
    winston.format.json()
  ),
  transports: [
    new winston.transports.Console({
      format: winston.format.combine(
        winston.format.colorize(),
        winston.format.printf(({ level, message, timestamp, ...meta }) => {
          const metaStr = Object.keys(meta).length ? JSON.stringify(meta) : '';
          return `${timestamp} [${level}] ${message} ${metaStr}`;
        })
      ),
    }),
    // In production, add file transport:
    // new winston.transports.File({ filename: 'logs/error.log', level: 'error' }),
  ],
});

/* ── Request Logger Middleware ─────────────────────────────────────── */
const requestLogger = (req, res, next) => {
  const start = Date.now();
  const requestId = req.get('X-Request-ID') || crypto.randomUUID();
  req.requestId = requestId;
  res.setHeader('X-Request-ID', requestId);

  res.on('finish', () => {
    const duration = Date.now() - start;
    const logFn = res.statusCode >= 400 ? 'warn' : 'info';
    logger[logFn](`${req.method} ${req.originalUrl}`, {
      requestId,
      status: res.statusCode,
      duration: `${duration}ms`,
      ip: req.ip,
      userAgent: req.get('User-Agent')?.slice(0, 80),
    });
  });
  next();
};

const internalHeaders = (req) => ({
  ...(req?.requestId && { 'X-Request-ID': req.requestId }),
  ...(process.env.INTERNAL_API_SECRET && { 'X-Internal-Secret': process.env.INTERNAL_API_SECRET }),
});

/* ── Rate Limiters ─────────────────────────────────────────────────── */
const generalLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 200,
  standardHeaders: true,
  legacyHeaders: false,
  message: { message: 'Too many requests. Please slow down.' },
});

const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 10, // strict: 10 login attempts per 15 min
  standardHeaders: true,
  legacyHeaders: false,
  message: { message: 'Too many login attempts. Please try again in 15 minutes.' },
});

const agentLimiter = rateLimit({
  windowMs: 60 * 1000, // 1 minute
  max: 30,
  message: { message: 'Agent request limit reached. Please wait.' },
});

/* ── Global Error Handler ──────────────────────────────────────────── */
const errorHandler = (err, req, res, next) => {
  logger.error(err.message, { stack: err.stack, path: req.originalUrl });

  // Mongoose validation error
  if (err.name === 'ValidationError') {
    const messages = Object.values(err.errors).map(e => e.message);
    return res.status(400).json({ message: messages[0] });
  }

  // Invalid ObjectId
  if (err.name === 'CastError') {
    return res.status(400).json({ message: 'Invalid ID format' });
  }

  // Mongoose duplicate key
  if (err.code === 11000) {
    const field = Object.keys(err.keyValue)[0];
    return res.status(409).json({ message: `${field} already exists` });
  }

  // JWT error
  if (err.name === 'JsonWebTokenError') {
    return res.status(401).json({ message: 'Invalid token' });
  }

  // Default
  const status = err.status || 500;
  const isProd = process.env.NODE_ENV === 'production';
  res.status(status).json({
    message: isProd && status >= 500 ? 'Internal server error' : (err.message || 'Internal server error'),
    ...(process.env.NODE_ENV === 'development' && { stack: err.stack }),
  });
};

/* ── 404 Handler ────────────────────────────────────────────────────── */
const notFound = (req, res) => {
  res.status(404).json({ message: `Route ${req.originalUrl} not found` });
};

module.exports = {
  logger,
  requestLogger,
  internalHeaders,
  generalLimiter,
  authLimiter,
  agentLimiter,
  errorHandler,
  notFound,
};
