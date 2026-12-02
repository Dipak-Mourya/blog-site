const rateLimit = require('express-rate-limit');
const config = require('../config');
const ApiError = require('../utils/ApiError');

function createAuthLimiter({
  max = config.rateLimit.authMax,
  windowMs = config.rateLimit.authWindowMs,
} = {}) {
  return rateLimit({
    windowMs,
    limit: max,
    standardHeaders: 'draft-7',
    legacyHeaders: false,
    handler: (req, res, next) =>
      next(new ApiError(429, 'Too many attempts, please try again later')),
  });
}

module.exports = { createAuthLimiter };
