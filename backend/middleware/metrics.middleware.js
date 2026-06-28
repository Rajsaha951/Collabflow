/**
 * Metrics middleware using prom-client.
 * Gracefully degrades if prom-client is not installed
 * so the server never crashes on startup due to a missing optional dependency.
 */

let client;
try {
  client = (await import('prom-client')).default;
} catch {
  client = null;
}

const noop = () => {};
const noopTimer = () => noop;

let register, httpRequestDuration, httpRequestTotal, activeSocketsGauge, aiRequestTotal, aiRequestDuration;

if (client) {
  register = new client.Registry();
  client.collectDefaultMetrics({ register });

  httpRequestDuration = new client.Histogram({
    name: 'http_request_duration_seconds',
    help: 'Duration of HTTP requests in seconds',
    labelNames: ['method', 'route', 'status_code'],
    buckets: [0.005, 0.01, 0.025, 0.05, 0.1, 0.25, 0.5, 1, 2.5],
    registers: [register],
  });

  httpRequestTotal = new client.Counter({
    name: 'http_requests_total',
    help: 'Total number of HTTP requests',
    labelNames: ['method', 'route', 'status_code'],
    registers: [register],
  });

  activeSocketsGauge = new client.Gauge({
    name: 'active_socket_connections',
    help: 'Number of active Socket.IO connections',
    registers: [register],
  });

  aiRequestTotal = new client.Counter({
    name: 'ai_requests_total',
    help: 'Total AI API calls by type',
    labelNames: ['type', 'status'],
    registers: [register],
  });

  aiRequestDuration = new client.Histogram({
    name: 'ai_request_duration_seconds',
    help: 'Duration of AI API calls in seconds',
    labelNames: ['type'],
    buckets: [0.1, 0.25, 0.5, 1, 2, 5, 10],
    registers: [register],
  });
} else {
  // Graceful no-op stubs when prom-client is absent
  activeSocketsGauge = { inc: noop, dec: noop, set: noop };
  aiRequestTotal     = { inc: noop };
  aiRequestDuration  = { startTimer: noopTimer, observe: noop };
}

export { httpRequestDuration, httpRequestTotal, activeSocketsGauge, aiRequestTotal, aiRequestDuration };

export const metricsMiddleware = (req, res, next) => {
  if (!client) return next();
  const start = Date.now();
  res.on('finish', () => {
    const duration = (Date.now() - start) / 1000;
    const route    = req.route?.path || req.path || 'unknown';
    const labels   = { method: req.method, route, status_code: res.statusCode };
    httpRequestDuration.observe(labels, duration);
    httpRequestTotal.inc(labels);
  });
  next();
};

export const metricsHandler = async (req, res) => {
  if (!client || !register) {
    return res.json({ status: 'metrics unavailable — install prom-client' });
  }
  res.set('Content-Type', register.contentType);
  res.end(await register.metrics());
};
