const router = require('express').Router();
const controller = require('../../controllers/adminController');
const validate = require('../../middleware/validate');
const logActivity = require('../../middleware/activityLogger');
const { authenticate, requireRole } = require('../../middleware/auth');
const schemas = require('../../validators/adminValidator');
const { idParam, paginationQuery } = require('../../validators/common');

// Everything below needs a logged in admin
router.use(authenticate, requireRole('admin'));

router.get('/stats', controller.stats);

router.get('/users', validate({ query: schemas.userListQuery }), controller.listUsers);
router.patch(
  '/users/:id',
  validate({ params: idParam, body: schemas.updateUser }),
  logActivity('admin.user_update'),
  controller.updateUser
);
router.delete(
  '/users/:id',
  validate({ params: idParam }),
  logActivity('admin.user_delete'),
  controller.deleteUser
);

router.get('/posts', validate({ query: schemas.postListQuery }), controller.listPosts);
router.patch(
  '/posts/:id/restore',
  validate({ params: idParam }),
  logActivity('admin.post_restore'),
  controller.restorePost
);

router.get('/comments', validate({ query: paginationQuery }), controller.listComments);
router.get('/activity', validate({ query: paginationQuery }), controller.listActivity);

module.exports = router;
