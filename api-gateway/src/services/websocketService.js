const WebSocket = require('ws');
const jwt = require('jsonwebtoken');
const { logger } = require('../middleware/utils');

let wss = null;
const clients = new Map(); // userId → Set<ws>

/**
 * Initialize WebSocket server on the same HTTP server
 */
function initWebSocket(server) {
  wss = new WebSocket.Server({ server, path: '/ws' });

  wss.on('connection', (ws, req) => {
    // Authenticate via token in query string
    const url = new URL(req.url, 'http://localhost');
    const token = url.searchParams.get('token');

    let userId = null;
    try {
      const decoded = jwt.verify(token, process.env.JWT_SECRET);
      userId = decoded.id;
    } catch {
      ws.close(1008, 'Invalid token');
      return;
    }

    // Register client
    if (!clients.has(userId)) clients.set(userId, new Set());
    clients.get(userId).add(ws);
    logger.info(`WebSocket connected: ${userId}`);

    // Welcome message
    ws.send(JSON.stringify({
      type: 'CONNECTED',
      message: 'Real-time agent feed active',
      timestamp: new Date().toISOString(),
    }));

    ws.on('message', (raw) => {
      try {
        const msg = JSON.parse(raw.toString());
        handleClientMessage(userId, msg);
      } catch {
        // ignore malformed
      }
    });

    ws.on('close', () => {
      clients.get(userId)?.delete(ws);
      if (clients.get(userId)?.size === 0) clients.delete(userId);
      logger.info(`WebSocket disconnected: ${userId}`);
    });

    ws.on('error', (err) => {
      logger.error('WebSocket error', { userId, error: err.message });
    });
  });

  // Heartbeat: ping every 30s
  const heartbeat = setInterval(() => {
    wss.clients.forEach(ws => {
      if (ws.readyState === WebSocket.OPEN) ws.ping();
    });
  }, 30000);
  heartbeat.unref();

  logger.info('WebSocket server initialized');
  return wss;
}

function handleClientMessage(userId, msg) {
  // Clients can subscribe to specific events in the future
  logger.info(`WS message from ${userId}:`, msg);
}

/**
 * Broadcast agent status update to a specific user
 */
function broadcastToUser(userId, payload) {
  const userClients = clients.get(userId.toString());
  if (!userClients) return;
  const data = JSON.stringify(payload);
  userClients.forEach(ws => {
    if (ws.readyState === WebSocket.OPEN) {
      ws.send(data);
    }
  });
}

/**
 * Broadcast to ALL connected clients (admin use)
 */
function broadcastAll(payload) {
  if (!wss) return;
  const data = JSON.stringify(payload);
  wss.clients.forEach(ws => {
    if (ws.readyState === WebSocket.OPEN) ws.send(data);
  });
}

/**
 * Emit an agent status event to a user
 */
function emitAgentStatus(userId, agent, status, message) {
  broadcastToUser(userId, {
    type: 'AGENT_STATUS',
    agent,
    status,
    message,
    timestamp: new Date().toISOString(),
  });
}

module.exports = { initWebSocket, broadcastToUser, broadcastAll, emitAgentStatus };
