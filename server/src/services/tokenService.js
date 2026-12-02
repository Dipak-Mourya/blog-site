const crypto = require('crypto');
const jwt = require('jsonwebtoken');
const config = require('../config');
const RefreshToken = require('../models/RefreshToken');
const ApiError = require('../utils/ApiError');

const DAY_MS = 24 * 60 * 60 * 1000;

function signAccessToken(user) {
  return jwt.sign({ sub: String(user._id), role: user.role }, config.jwt.accessSecret, {
    expiresIn: config.jwt.accessExpiresIn,
  });
}

function verifyAccessToken(token) {
  return jwt.verify(token, config.jwt.accessSecret);
}

async function createRefreshToken(userId) {
  const jti = crypto.randomUUID();
  const days = config.jwt.refreshExpiresDays;

  await RefreshToken.create({
    user: userId,
    jti,
    expiresAt: new Date(Date.now() + days * DAY_MS),
  });

  return jwt.sign({ sub: String(userId), jti }, config.jwt.refreshSecret, {
    expiresIn: `${days}d`,
  });
}

function decodeRefresh(token) {
  try {
    return jwt.verify(token, config.jwt.refreshSecret);
  } catch {
    throw ApiError.unauthorized('Invalid refresh token');
  }
}

/**
 * Swaps a refresh token for a new one. Each refresh token works once.
 * If someone replays an old one we assume it was stolen and log the user out everywhere.
 */
async function rotateRefreshToken(token) {
  const payload = decodeRefresh(token);
  const stored = await RefreshToken.findOne({ jti: payload.jti });

  if (!stored) throw ApiError.unauthorized('Invalid refresh token');

  if (stored.revokedAt) {
    await RefreshToken.updateMany(
      { user: stored.user, revokedAt: null },
      { revokedAt: new Date() }
    );
    throw ApiError.unauthorized('Refresh token was already used');
  }

  stored.revokedAt = new Date();
  await stored.save();

  return { userId: stored.user, refreshToken: await createRefreshToken(stored.user) };
}

async function revokeRefreshToken(token) {
  let payload;
  try {
    payload = jwt.verify(token, config.jwt.refreshSecret);
  } catch {
    return; // nothing useful to revoke
  }
  await RefreshToken.updateOne({ jti: payload.jti, revokedAt: null }, { revokedAt: new Date() });
}

async function revokeAllForUser(userId) {
  await RefreshToken.updateMany({ user: userId, revokedAt: null }, { revokedAt: new Date() });
}

module.exports = {
  signAccessToken,
  verifyAccessToken,
  createRefreshToken,
  rotateRefreshToken,
  revokeRefreshToken,
  revokeAllForUser,
};
