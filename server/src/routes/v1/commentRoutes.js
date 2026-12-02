const express = require('express');
const controller = require('../../controllers/commentController');
const validate = require('../../middleware/validate');
const logActivity = require('../../middleware/activityLogger');
const { authenticate } = require('../../middleware/auth');
const schemas = require('../../validators/commentValidator');
const { idParam, paginationQuery } = require('../../validators/common');

// Mounted under /posts/:postId/comments
const nested = express.Router({ mergeParams: true });

nested.get(
  '/',
  validate({ params: schemas.postIdParam, query: paginationQuery }),
  controller.listForPost
);
nested.post(
  '/',
  authenticate,
  validate({ params: schemas.postIdParam, body: schemas.body }),
  logActivity('comment.create'),
  controller.create
);

// Mounted under /comments
const standalone = express.Router();

standalone.patch(
  '/:id',
  authenticate,
  validate({ params: idParam, body: schemas.body }),
  controller.update
);
standalone.delete(
  '/:id',
  authenticate,
  validate({ params: idParam }),
  logActivity('comment.delete'),
  controller.remove
);

module.exports = { nested, standalone };
