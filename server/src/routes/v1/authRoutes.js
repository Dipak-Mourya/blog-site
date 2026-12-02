const router = require('express').Router();
const controller = require('../../controllers/authController');
const validate = require('../../middleware/validate');
const logActivity = require('../../middleware/activityLogger');
const { authenticate } = require('../../middleware/auth');
const { createAuthLimiter } = require('../../middleware/rateLimit');
const schemas = require('../../validators/authValidator');

const authLimiter = createAuthLimiter();

router.post(
  '/register',
  authLimiter,
  validate({ body: schemas.register }),
  logActivity('auth.register'),
  controller.register
);
router.post(
  '/login',
  authLimiter,
  validate({ body: schemas.login }),
  logActivity('auth.login'),
  controller.login
);
router.post(
  '/social',
  authLimiter,
  validate({ body: schemas.social }),
  logActivity('auth.social_login'),
  controller.socialLogin
);
router.post('/refresh', authLimiter, controller.refresh);
router.post('/logout', controller.logout);
router.get('/me', authenticate, controller.me);

module.exports = router;
