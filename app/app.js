const express = require('express');
const promClient = require('prom-client'); // Prometheus library
const { createLogger, transports, format } = require('winston'); // Logging library

const app = express();

// ─── METRICS SETUP ───────────────────────────────
// Prometheus ke liye counter banao
const requestCounter = new promClient.Counter({
  name: 'http_requests_total',
  help: 'Total HTTP requests aaye',
  labelNames: ['method', 'route', 'status']
});

const responseTime = new promClient.Histogram({
  name: 'http_response_time_seconds',
  help: 'Response time kitni thi',
  buckets: [0.1, 0.5, 1, 2, 5]
});

// Default Node.js metrics bhi collect karo (CPU, memory)
promClient.collectDefaultMetrics();

// ─── LOGS SETUP ──────────────────────────────────
// Winston se structured logs banao (Loki inhe padhega)
const logger = createLogger({
  format: format.combine(format.timestamp(), format.json()),
  transports: [new transports.Console()]
});

// ─── ROUTES ──────────────────────────────────────
app.get('/', (req, res) => {
  const end = responseTime.startTimer();
  logger.info({ message: 'Homepage hit', user: req.ip });
  requestCounter.inc({ method: 'GET', route: '/', status: 200 });
  end();
  res.send('Hello from Observability Project!');
});

app.get('/error', (req, res) => {
  logger.error({ message: 'Intentional error triggered!', route: '/error' });
  requestCounter.inc({ method: 'GET', route: '/error', status: 500 });
  res.status(500).send('Yeh error deliberately daala hai demo ke liye!');
});

// Prometheus yahan se metrics padhega
app.get('/metrics', async (req, res) => {
  res.set('Content-Type', promClient.register.contentType);
  res.send(await promClient.register.metrics());
});

app.listen(3000, () => logger.info({ message: 'App chal rahi hai port 3000 pe' }));