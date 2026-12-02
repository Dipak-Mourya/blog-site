const config = require('../config');
const authService = require('../services/authService');
const asyncHandler = require('../utils/asyncHandler');
const { sendSuccess } = require('../utils/response');

const REFRESH_COOKIE = 'refreshToken';

const cookieOptions = {
  httpOnly: true,
  secure: config.isProd,
  sameSite: 'lax',
  path: '/api/v1/auth',
  maxAge: config.jwt.refreshExpiresDays * 24 * 60 * 60 * 1000,
};

// Refresh token goes in an httpOnly cookie, the access token in the body
function sendAuth(res, { user, accessToken, refreshToken }, status = 200) {
  res.cookie(REFRESH_COOKIE, refreshToken, cookieOptions);
  res.locals.activity = { userId: user._id, meta: { provider: user.provider } };
  return sendSuccess(res, { user, accessToken }, { status });
}

const register = asyncHandler(async (req, res) => {
  const result = await authService.register(req.body);
  sendAuth(res, result, 201);
});

const login = asyncHandler(async (req, res) => {
  const result = await authService.login(req.body);
  sendAuth(res, result);
});

const socialLogin = asyncHandler(async (req, res) => {
  const result = await authService.socialLogin(req.body.idToken);
  sendAuth(res, result);
});

const refresh = asyncHandler(async (req, res) => {
  const result = await authService.refresh(req.cookies[REFRESH_COOKIE]);
  res.cookie(REFRESH_COOKIE, result.refreshToken, cookieOptions);
  sendSuccess(res, { user: result.user, accessToken: result.accessToken });
});

const logout = asyncHandler(async (req, res) => {
  await authService.logout(req.cookies[REFRESH_COOKIE]);
  res.clearCookie(REFRESH_COOKIE, { ...cookieOptions, maxAge: undefined });
  sendSuccess(res, { message: 'Logged out' });
});

const me = asyncHandler(async (req, res) => {
  const user = await authService.getProfile(req.user.id);
  sendSuccess(res, { user });
});

module.exports = { register, login, socialLogin, refresh, logout, me };
