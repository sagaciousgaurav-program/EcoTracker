const rateLimit = require('express-rate-limit');
const { env } = require('../config/env');

const handler = (_req, res) => res.status(429).json({
  success: false,
  error: { code: 'TOO_MANY_REQUESTS', message: 'Too many attempts. Please try again in a few minutes.' },
});

/** Strict limiter for login/register to slow down brute-force attacks. */
const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: env.isTest ? 1000 : 20,
  standardHeaders: 'draft-7',
  legacyHeaders: false,
  handler,
});

/** Generous general limiter for the whole API. */
const apiLimiter = rateLimit({
  windowMs: 60 * 1000,
  limit: env.isTest ? 10000 : 300,
  standardHeaders: 'draft-7',
  legacyHeaders: false,
  handler,
});

module.exports = { authLimiter, apiLimiter };
