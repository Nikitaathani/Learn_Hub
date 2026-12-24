const app = require('./app');
const config = require('./config/env');
const { runMigrations } = require('./db/migrate');

// Bind to every interface so the platform proxy / container network can reach
// the app. Some PaaS platforms inject HOST; never default to localhost-only.
const host = process.env.HOST || '0.0.0.0';

let server;

async function start() {
  // Create any missing tables before accepting traffic. schema.sql only ever
  // runs CREATE TABLE IF NOT EXISTS (no DROP / TRUNCATE / ALTER), so this never
  // removes or overwrites existing rows and is safe to run on every restart.
  await runMigrations();

  server = app.listen(config.port, host, () => {
    console.log(`LearnHub API server listening on ${host}:${config.port} (${config.siteUrl})`);
    console.log(`Environment: ${config.nodeEnv}`);
  });

  // Configure HTTP timeouts for large file uploads (up to 500 MB)
  server.requestTimeout = 30 * 60 * 1000; // 30 minutes
  server.keepAliveTimeout = 65000; // 65 seconds
  server.headersTimeout = 66000; // 66 seconds (strictly higher than keepAliveTimeout)
}

function gracefulShutdown(signal) {
  console.log(`Received ${signal}. Shutting down server gracefully...`);
  server.close(() => {
    console.log('HTTP server closed.');
    process.exit(0);
  });
}

process.on('SIGTERM', () => gracefulShutdown('SIGTERM'));
process.on('SIGINT', () => gracefulShutdown('SIGINT'));

start().catch((err) => {
  console.error('Failed to start LearnHub server:', err.message);
  process.exit(1);
});
