const ActivityLog = require('../models/ActivityLog');

/**
 * Records a user action once the request finishes successfully.
 * Controllers can add context through res.locals.activity = { userId, meta }
 * (needed for login/register where req.user is not set yet).
 */
const logActivity = (action) => (req, res, next) => {
  res.on('finish', () => {
    if (res.statusCode >= 400) return;

    const extra = res.locals.activity || {};
    const userId = extra.userId || req.user?.id;

    ActivityLog.create({
      user: userId,
      action,
      meta: extra.meta,
      ip: req.ip,
      userAgent: req.get('user-agent'),
    }).catch((err) => console.error('Failed to save activity log:', err.message));
  });
  next();
};

module.exports = logActivity;
