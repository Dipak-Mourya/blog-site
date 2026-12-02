const User = require('../models/User');
const ApiError = require('../utils/ApiError');
const tokenService = require('./tokenService');
const firebase = require('../config/firebase');

const PROVIDERS = {
  'google.com': 'google',
  'facebook.com': 'facebook',
};

async function issueTokens(user) {
  return {
    user,
    accessToken: tokenService.signAccessToken(user),
    refreshToken: await tokenService.createRefreshToken(user._id),
  };
}

async function register({ name, email, password }) {
  const exists = await User.exists({ email });
  if (exists) throw new ApiError(409, 'An account with this email already exists');

  const user = await User.create({ name, email, password, provider: 'local' });
  return issueTokens(user);
}

async function login({ email, password }) {
  const user = await User.findOne({ email }).select('+password');
  const valid = user && (await user.comparePassword(password));
  if (!valid) throw ApiError.unauthorized('Invalid email or password');
  if (!user.isActive) throw ApiError.forbidden('This account has been deactivated');

  return issueTokens(user);
}

/**
 * Google/Facebook sign in. The browser signs in with Firebase and sends us the ID token.
 * We verify it, find or create the matching user, then hand out our own JWTs.
 */
async function socialLogin(idToken) {
  let decoded;
  try {
    decoded = await firebase.verifyIdToken(idToken);
  } catch (err) {
    if (err instanceof ApiError) throw err;
    throw ApiError.unauthorized('Could not verify social login');
  }

  if (!decoded.email) {
    throw ApiError.badRequest('Your social account did not share an email address');
  }

  const provider = PROVIDERS[decoded.firebase?.sign_in_provider] || 'google';
  const email = decoded.email.toLowerCase();

  let user = await User.findOne({ $or: [{ firebaseUid: decoded.uid }, { email }] });

  if (!user) {
    user = await User.create({
      name: decoded.name || email.split('@')[0],
      email,
      provider,
      firebaseUid: decoded.uid,
      avatar: decoded.picture,
    });
  } else if (!user.firebaseUid) {
    // existing email/password account, link it to this social login
    user.firebaseUid = decoded.uid;
    if (!user.avatar && decoded.picture) user.avatar = decoded.picture;
    await user.save();
  }

  if (!user.isActive) throw ApiError.forbidden('This account has been deactivated');

  return issueTokens(user);
}

async function refresh(refreshToken) {
  if (!refreshToken) throw ApiError.unauthorized('No refresh token');

  const { userId, refreshToken: newRefreshToken } =
    await tokenService.rotateRefreshToken(refreshToken);

  const user = await User.findById(userId);
  if (!user || !user.isActive) throw ApiError.unauthorized('Account is not available');

  return {
    user,
    accessToken: tokenService.signAccessToken(user),
    refreshToken: newRefreshToken,
  };
}

async function logout(refreshToken) {
  if (refreshToken) await tokenService.revokeRefreshToken(refreshToken);
}

async function getProfile(userId) {
  const user = await User.findById(userId);
  if (!user) throw ApiError.notFound('User not found');
  return user;
}

module.exports = { register, login, socialLogin, refresh, logout, getProfile };
