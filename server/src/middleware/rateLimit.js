const { rateLimit } = require('express-rate-limit');

/**
 * Registration rate limit: 25 requests per 15 minutes per IP (same as the original app).
 */
const registerLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 25,
  standardHeaders: true,
  legacyHeaders: false,
  handler: (req, res) => {
    res.status(429).json({
      error: {
        code: 'RATE_LIMITED',
        message: 'Too many registration requests from this network. Please wait 15 minutes before trying again.'
      }
    });
  }
});

module.exports = { registerLimiter };
