const path = require('path');
const dotenv = require('dotenv');

// Load environment variables from the project root .env file.
dotenv.config({ path: path.resolve(__dirname, '../../../.env') });

// TLS for the database connection. Managed MySQL-compatible services (TiDB
// Cloud, PlanetScale, Aiven, ...) require an encrypted connection: set
// DB_SSL=true there. A local MySQL normally has no TLS, so leave DB_SSL unset
// for local development and nothing changes.
const dbSslEnabled = /^(1|true|yes|on)$/i.test((process.env.DB_SSL || '').trim());
const dbSsl = dbSslEnabled ? { minVersion: 'TLSv1.2', rejectUnauthorized: true } : undefined;

// Managed hosts (EthioDeploy, Render, Railway, Aiven, PlanetScale, TiDB, ...)
// expose a single connection string. When DATABASE_URL is set it takes
// precedence over the individual DB_* variables; otherwise the DB_* variables
// are used, which is what local development needs.
function parseDatabaseUrl(raw) {
  const url = new URL(raw);
  const sslFlag = (
    url.searchParams.get('ssl') ||
    url.searchParams.get('ssl-mode') ||
    url.searchParams.get('sslmode') ||
    ''
  ).toLowerCase();
  const wantsSsl = /^(1|true|yes|on|require|required|verify_ca|verify_identity)$/.test(sslFlag);
  return {
    host: url.hostname,
    port: url.port ? parseInt(url.port, 10) : 3306,
    user: decodeURIComponent(url.username || ''),
    password: decodeURIComponent(url.password || ''),
    database: decodeURIComponent((url.pathname || '').replace(/^\/+/, '')) || 'learnhub',
    ssl: wantsSsl ? { minVersion: 'TLSv1.2', rejectUnauthorized: true } : undefined
  };
}

const databaseUrl = (process.env.DATABASE_URL || '').trim();
let dbFromUrl = null;
if (databaseUrl) {
  try {
    dbFromUrl = parseDatabaseUrl(databaseUrl);
  } catch (err) {
    throw new Error(`Invalid DATABASE_URL: ${err.message}`);
  }
}

// Optional S3-compatible object storage (Backblaze B2, Cloudflare R2, ...).
// When the endpoint, bucket and credentials are all present, uploaded files are
// stored in the bucket instead of the local uploads/ folder so they survive
// container restarts. Left unset (the local default) the app keeps using disk.
const s3Endpoint = (process.env.S3_ENDPOINT || '').trim();
const s3Bucket = (process.env.S3_BUCKET || '').trim();
const s3AccessKeyId = (process.env.S3_ACCESS_KEY_ID || '').trim();
const s3SecretAccessKey = (process.env.S3_SECRET_ACCESS_KEY || '').trim();
const s3Enabled = Boolean(s3Endpoint && s3Bucket && s3AccessKeyId && s3SecretAccessKey);

const config = {
  port: parseInt(process.env.PORT, 10) || 3000,
  nodeEnv: process.env.NODE_ENV || 'development',
  sessionSecret: process.env.SESSION_SECRET || 'change-me',
  siteUrl: (process.env.SITE_URL || 'http://localhost:3000').replace(/\/+$/, ''),
  adminEmail: process.env.ADMIN_EMAIL || 'admin@learnhub.edu',
  adminPassword: process.env.ADMIN_PASSWORD || 'change-me',
  maxFileSizeMb: parseInt(process.env.MAX_FILE_SIZE_MB, 10) || 50,

  // MySQL connection pool configuration. DATABASE_URL (managed host) wins;
  // otherwise the DB_HOST / DB_PORT / DB_USER / DB_PASSWORD / DB_NAME block is
  // used, which is what local development and docker-compose rely on.
  db: dbFromUrl
    ? { ...dbFromUrl, ssl: dbFromUrl.ssl || dbSsl }
    : {
        host: process.env.DB_HOST || 'localhost',
        port: parseInt(process.env.DB_PORT, 10) || 3306,
        user: process.env.DB_USER || '',
        password: process.env.DB_PASSWORD || '',
        database: process.env.DB_NAME || 'learnhub',
        ssl: dbSsl
      },

  // Private upload directory (outside any public/static root)
  uploadDir: path.resolve(__dirname, '../../uploads'),

  // S3-compatible object storage, enabled only when fully configured. Null means
  // files stay on the local disk (development / default).
  s3: s3Enabled
    ? {
        endpoint: s3Endpoint,
        region: (process.env.S3_REGION || 'auto').trim(),
        bucket: s3Bucket,
        accessKeyId: s3AccessKeyId,
        secretAccessKey: s3SecretAccessKey,
        forcePathStyle: /^(1|true|yes|on)$/i.test((process.env.S3_FORCE_PATH_STYLE || '').trim())
      }
    : null,

  // Static React build served in production
  clientDistDir: path.resolve(__dirname, '../../../client/dist'),

  // Institution context values
  institutionName: process.env.INSTITUTION_NAME || 'KLE Technological University',
  departmentName: process.env.DEPARTMENT_NAME || 'School of Computer Science and Engineering',
  departmentShort: process.env.DEPARTMENT_SHORT || 'SoCSE',
  institutionCity: process.env.INSTITUTION_CITY || 'Hubballi, Karnataka',
  contactEmail: process.env.CONTACT_EMAIL || 'contact@learnhub.edu',
  allowedEmailDomain: (process.env.ALLOWED_EMAIL_DOMAIN || 'kletech.ac.in').trim().replace(/^@/, '').toLowerCase(),
  adminRegistrationCode: (process.env.ADMIN_REGISTRATION_CODE || '').trim()
};

// ---------------------------------------------------------------------------
// Production configuration guard.
//
// In production the app refuses to start with a missing, too-short (< 12
// characters) or placeholder/default session secret or admin password. Only the
// variable NAME is ever reported; the value itself is never printed.
// ---------------------------------------------------------------------------
const KNOWN_PLACEHOLDER_SECRETS = new Set([
  'change-me',
  'changeme',
  'change_me',
  'replace_with_a_long_random_secret',
  'dev_session_secret_change_in_production',
  'adminsecurepass2026!',
  'your_secret_admin_registration_code_here',
  'password',
  'secret'
]);

function secretProblem(value) {
  const v = (value || '').trim();
  if (!v) return 'missing';
  if (v.length < 12) return 'shorter than 12 characters';
  if (KNOWN_PLACEHOLDER_SECRETS.has(v.toLowerCase())) return 'a known placeholder or default value';
  return null;
}

/**
 * Throws when a production deployment would run with unsafe secrets. Returns
 * silently in every other environment. The offending value is never included in
 * the error message.
 */
function assertSecureProductionConfig() {
  if (config.nodeEnv !== 'production') return;
  const problems = [];
  const adminProblem = secretProblem(config.adminPassword);
  if (adminProblem) problems.push(`ADMIN_PASSWORD is ${adminProblem}`);
  const sessionProblem = secretProblem(config.sessionSecret);
  if (sessionProblem) problems.push(`SESSION_SECRET is ${sessionProblem}`);
  if (problems.length > 0) {
    throw new Error(
      `Refusing to start in production with insecure configuration: ${problems.join('; ')}. ` +
        'Set strong, unique values of at least 12 characters in the environment (values are never logged).'
    );
  }
}

config.assertSecureProductionConfig = assertSecureProductionConfig;

module.exports = config;
