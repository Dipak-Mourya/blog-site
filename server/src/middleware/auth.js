const ApiError = require('../utils/ApiError');
const tokenService = require('../services/tokenService');
const User = require('../models/User');

// Checks the Bearer access token and puts the user on req.user
async function authenticate(req, res, next) {
  try {
    const header = req.headers.authorization || '';
    const [scheme, token] = header.split(' ');
    if (scheme !== 'Bearer' || !token) {
      throw ApiError.unauthorized();
    }

    const payload = tokenService.verifyAccessToken(token);

    // Look the user up so a deactivated or deleted account stops working right away
    const user = await User.findById(payload.sub).select('name role isActive').lean();
    if (!user || !user.isActive) {
      throw ApiError.unauthorized('Account is not available');
    }

    req.user = { id: String(user._id), name: user.name, role: user.role };
    next();
  } catch (err) {
    next(err);
  }
}

const requireRole =
  (...roles) =>
  (req, res, next) => {
    if (!req.user) return next(ApiError.unauthorized());
    if (!roles.includes(req.user.role)) return next(ApiError.forbidden());
    return next();
  };

module.exports = { authenticate, requireRole };
