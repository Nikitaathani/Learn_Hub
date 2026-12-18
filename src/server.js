const app = require('./app');
const config = require('./config/env');
const { runMigrations } = require('./db/migrations');

// Ensure database tables exist before listening
runMigrations();

const server = app.listen(config.port, () => {
  console.log(`LearnHub server running at ${config.siteUrl} on port ${config.port}`);
  console.log(`Environment: ${config.nodeEnv}`);
});

// Configure HTTP timeouts for large file uploads (up to 500 MB)
server.requestTimeout = 30 * 60 * 1000; // 30 minutes
server.keepAliveTimeout = 65000; // 65 seconds
server.headersTimeout = 66000; // 66 seconds (strictly higher than keepAliveTimeout)

function gracefulShutdown(signal) {
  console.log(`Received ${signal}. Shutting down server gracefully...`);
  server.close(() => {
    console.log('HTTP server closed.');
    process.exit(0);
  });
}

process.on('SIGTERM', () => gracefulShutdown('SIGTERM'));
process.on('SIGINT', () => gracefulShutdown('SIGINT'));
