import 'express-async-errors';
import express from 'express';
import { createServer } from 'http';
import { Server } from 'socket.io';
import cors from 'cors';
import helmet from 'helmet';
import compression from 'compression';
import { config } from './config/index.js';
import { logger } from './config/logger.js';
import { connectDatabase } from './config/database.js';
import { errorHandler } from './middleware/error.middleware.js';
import { limiter } from './middleware/rateLimit.middleware.js';
import { metricsMiddleware, metricsHandler, activeSocketsGauge } from './middleware/metrics.middleware.js';
import { initSockets } from './sockets/index.js';
import authRoutes    from './routes/auth.routes.js';
import projectRoutes from './routes/project.routes.js';
import aiRoutes      from './routes/ai.routes.js';

const app = express();
const httpServer = createServer(app);
const io = new Server(httpServer, {
  cors: { origin: config.cors.origin, credentials: true },
  pingTimeout: 20000,
  pingInterval: 10000,
  transports: ['websocket', 'polling'],
});

// ── Middleware ──────────────────────────────────────────────────────────────
app.use(helmet());
app.use(compression());
app.use(cors({ origin: config.cors.origin, credentials: true }));
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true, limit: '10mb' }));
app.use(limiter);
app.use(metricsMiddleware);

// ── Health ──────────────────────────────────────────────────────────────────
app.get('/health', (req, res) => res.json({
  status: 'ok', uptime: process.uptime(), timestamp: new Date().toISOString(),
}));

// ── Metrics (Prometheus-compatible) ─────────────────────────────────────────
app.get('/metrics', metricsHandler);

// ── Routes ──────────────────────────────────────────────────────────────────
app.use('/api/auth',     authRoutes);
app.use('/api/projects', projectRoutes);
app.use('/api/ai',       aiRoutes);

// ── Sockets ──────────────────────────────────────────────────────────────────
const sockets = initSockets(io);

// Track active socket count in Prometheus gauge
io.on('connection', () => activeSocketsGauge.inc());
io.on('disconnect', () => activeSocketsGauge.dec());

app.get('/api/rooms/:projectId', (req, res) => {
  const info = sockets.getRoomInfo(req.params.projectId);
  if (!info) return res.status(404).json({ success: false, message: 'Room not active' });
  res.json({ success: true, data: info });
});

// ── Error handler ───────────────────────────────────────────────────────────
app.use(errorHandler);

// ── Start ───────────────────────────────────────────────────────────────────
async function start() {
  await connectDatabase();
  httpServer.listen(config.port, () =>
    logger.info(`🚀 CollabFlow API running on port ${config.port} [${config.env}]`)
  );
}

start();

process.on('SIGTERM', () => {
  logger.info('SIGTERM received — shutting down gracefully');
  httpServer.close(() => { logger.info('Server closed'); process.exit(0); });
});
process.on('uncaughtException',  (e) => { logger.error('Uncaught exception:', e);  process.exit(1); });
process.on('unhandledRejection', (e) => { logger.error('Unhandled rejection:', e); process.exit(1); });

export { app };
