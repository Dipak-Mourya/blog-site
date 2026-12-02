const router = require('express').Router();
const controller = require('../../controllers/postController');
const commentRoutes = require('./commentRoutes');
const validate = require('../../middleware/validate');
const logActivity = require('../../middleware/activityLogger');
const { authenticate } = require('../../middleware/auth');
const schemas = require('../../validators/postValidator');
const { idParam } = require('../../validators/common');

// /posts/:postId/comments
router.use('/:postId/comments', commentRoutes.nested);

router.get('/', validate({ query: schemas.listQuery }), controller.list);
router.get('/:slug', validate({ params: schemas.slugParam }), controller.getBySlug);

router.post(
  '/',
  authenticate,
  validate({ body: schemas.create }),
  logActivity('post.create'),
  controller.create
);
router.patch(
  '/:id',
  authenticate,
  validate({ params: idParam, body: schemas.update }),
  logActivity('post.update'),
  controller.update
);
router.delete(
  '/:id',
  authenticate,
  validate({ params: idParam }),
  logActivity('post.delete'),
  controller.remove
);

module.exports = router;
