const path = require('path');
const fs = require('fs');
const express = require('express');
const helmet = require('helmet');
const session = require('express-session');
const config = require('./config/env');
const MysqlSessionStore = require('./db/sessionStore');
const { csrfProtection } = require('./middleware/csrf');
const { errorHandler, notFound } = require('./middleware/errorHandler');

const authRoutes = require('./routes/authRoutes');
const pageRoutes = require('./routes/pageRoutes');
const materialsRoutes = require('./routes/materialsRoutes');
const quizRoutes = require('./routes/quizRoutes');
const attemptRoutes = require('./routes/attemptRoutes');
const adminRoutes = require('./routes/adminRoutes');

const app = express();

if (config.nodeEnv === 'production') {
  app.set('trust proxy', 1);
}

// Security headers. CSP is tuned for the built React bundle (self-hosted assets).
app.use(
  helmet({
    contentSecurityPolicy: {
      directives: {
        defaultSrc: ["'self'"],
        scriptSrc: ["'self'"],
        styleSrc: ["'self'", "'unsafe-inline'"],
        imgSrc: ["'self'", 'data:'],
        connectSrc: ["'self'"],
        fontSrc: ["'self'"],
        objectSrc: ["'none'"],
        frameAncestors: ["'none'"],
        upgradeInsecureRequests: config.nodeEnv === 'production' ? [] : null
      }
    }
  })
);

// Body parsing (JSON + urlencoded). Multipart is handled by multer per-route.
app.use(express.json({ limit: '1mb' }));
app.use(express.urlencoded({ extended: false }));

// Session backed by MySQL.
const sessionStore = new MysqlSessionStore();
app.use(
  session({
    store: sessionStore,
    secret: config.sessionSecret,
    resave: false,
    saveUninitialized: false,
    name: 'learnhub_sid',
    cookie: {
      httpOnly: true,
      maxAge: 24 * 60 * 60 * 1000,
      sameSite: 'lax',
      secure: config.nodeEnv === 'production'
    }
  })
);

// CSRF protection for the JSON API.
app.use(csrfProtection);

// JSON API
app.use('/api/auth', authRoutes);
app.use('/api', pageRoutes);
app.use('/api/materials', materialsRoutes);
app.use('/api/quizzes', quizRoutes);
app.use('/api/attempts', attemptRoutes);
app.use('/api/admin', adminRoutes);

// API 404 (unmatched /api routes return JSON, never HTML)
app.use('/api', (req, res) => {
  res.status(404).json({ error: { code: 'NOT_FOUND', message: 'The requested API endpoint does not exist.' } });
});

// In production, serve the built React client and fall back to index.html for
// any non-API route so client-side routing works on refresh/deep links.
const clientDistDir = config.clientDistDir;
if (config.nodeEnv === 'production' && fs.existsSync(clientDistDir)) {
  app.use(express.static(clientDistDir));
  app.get('*splat', (req, res) => {
    res.sendFile(path.join(clientDistDir, 'index.html'));
  });
}

app.use(errorHandler);
app.use(notFound);

module.exports = app;
