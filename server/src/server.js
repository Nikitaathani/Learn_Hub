const app = require('./app');
const config = require('./config/env');
const { runMigrations } = require('./db/migrate');

// Bind to every interface so the platform proxy / container network can reach
// the app. Some PaaS platforms inject HOST; never default to localhost-only.
const host = process.env.HOST || '0.0.0.0';

const SEMESTERS = ['sem1', 'sem2', 'sem3', 'sem4', 'sem5', 'sem6', 'sem7', 'sem8'];

let server;

/**
 * One-off data import, only run when RUN_IMPORT=1 is set in the environment.
 * Seeds the subject catalog + admin, then imports the bundled notes and quizzes.
 * Every step is idempotent (notes dedupe on content_hash, quizzes on
 * subject+title), so running it again never creates duplicates. It runs AFTER
 * the server is listening, so a slow or failing import never delays startup or
 * the platform health check. Errors are caught by the caller.
 */
async function runStartupImport() {
  const { seed } = require('./db/seed');
  const { importNotes } = require('./db/import-notes');
  const { importSemester } = require('./db/import-quizzes');

  console.log('[import] RUN_IMPORT=1 — seeding subjects/admin, then importing notes and quizzes...');
  await seed();

  const notes = await importNotes({});
  console.log(`[import] notes succeeded: ${notes.imported}, failed: ${notes.failed.length}, already present: ${notes.skippedDuplicate}.`);
  for (const failure of notes.failed) {
    console.warn(`[import]   note failed: ${failure.file} — ${failure.reason}`);
  }

  let quizInserted = 0;
  let quizSkipped = 0;
  const quizFailed = [];
  for (const sem of SEMESTERS) {
    try {
      const result = await importSemester(sem);
      quizInserted += result.insertedQuizzes;
      quizSkipped += result.skippedQuizzes;
      console.log(`[import] ${sem}: ${result.insertedQuizzes} succeeded, ${result.skippedQuizzes} already present.`);
    } catch (err) {
      quizFailed.push(sem);
      console.warn(`[import] ${sem} failed: ${err.message}`);
    }
  }
  console.log(`[import] quizzes succeeded: ${quizInserted}, failed semesters: ${quizFailed.length}${quizFailed.length ? ' (' + quizFailed.join(', ') + ')' : ''}, already present: ${quizSkipped}.`);
  console.log('[import] Startup import finished.');
}

async function start() {
  // Refuse to boot a production deployment with a missing, too-short or
  // placeholder session secret / admin password. Never prints the values.
  config.assertSecureProductionConfig();

  // Create any missing tables before accepting traffic. schema.sql only ever
  // runs CREATE TABLE IF NOT EXISTS (no DROP / TRUNCATE / ALTER), so this never
  // removes or overwrites existing rows and is safe to run on every restart.
  await runMigrations();

  server = app.listen(config.port, host, () => {
    console.log(`LearnHub API server listening on ${host}:${config.port} (${config.siteUrl})`);
    console.log(`Environment: ${config.nodeEnv}`);
    console.log(
      '[storage] S3 env present -> endpoint:%s region:%s bucket:%s keyId:%s secret:%s',
      Boolean(process.env.S3_ENDPOINT),
      Boolean(process.env.S3_REGION),
      Boolean(process.env.S3_BUCKET),
      Boolean(process.env.S3_ACCESS_KEY_ID),
      Boolean(process.env.S3_SECRET_ACCESS_KEY)
    );
    console.log(
      config.s3
        ? `[storage] Object storage enabled: bucket "${config.s3.bucket}" at ${config.s3.endpoint} (region ${config.s3.region}).`
        : '[storage] Object storage NOT configured — uploads go to local disk and are lost on redeploy.'
    );

    // Optional one-off import. Started only AFTER the server is listening so the
    // platform health check can never time out waiting for it; run in the
    // background and never let a failure take the server down.
    if (process.env.RUN_IMPORT === '1') {
      runStartupImport().catch((err) => {
        console.error('[import] Startup import failed. The server keeps running:', err.message);
      });
    }
  });

  // Configure HTTP timeouts for large file uploads (up to MAX_FILE_SIZE_MB)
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
