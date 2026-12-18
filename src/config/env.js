const path = require('path');
const dotenv = require('dotenv');

dotenv.config({ path: path.resolve(__dirname, '../../.env') });

const config = {
  port: parseInt(process.env.PORT, 10) || 3000,
  nodeEnv: process.env.NODE_ENV || 'development',
  sessionSecret: process.env.SESSION_SECRET || 'dev_session_secret_change_in_production',
  siteUrl: (process.env.SITE_URL || 'http://localhost:3000').replace(/\/+$/, ''),
  adminEmail: process.env.ADMIN_EMAIL || 'admin@learnhub.edu',
  adminPassword: process.env.ADMIN_PASSWORD || 'AdminSecurePass2026!',
  maxFileSizeMb: parseInt(process.env.MAX_FILE_SIZE_MB, 10) || 500,
  databasePath: path.resolve(__dirname, '../../database.sqlite'),
  uploadDir: path.resolve(__dirname, '../../uploads'),

  // Institution context values
  institutionName: process.env.INSTITUTION_NAME || 'KLE Technological University',
  departmentName: process.env.DEPARTMENT_NAME || 'School of Computer Science and Engineering',
  departmentShort: process.env.DEPARTMENT_SHORT || 'SoCSE',
  institutionCity: process.env.INSTITUTION_CITY || 'Hubballi, Karnataka',
  contactEmail: process.env.CONTACT_EMAIL || 'contact@learnhub.edu',
  allowedEmailDomain: (process.env.ALLOWED_EMAIL_DOMAIN || 'kletech.ac.in').trim().replace(/^@/, '').toLowerCase(),
  adminRegistrationCode: (process.env.ADMIN_REGISTRATION_CODE || '').trim()
};

module.exports = config;
