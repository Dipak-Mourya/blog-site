const commentService = require('../services/commentService');
const asyncHandler = require('../utils/asyncHandler');
const { sendSuccess } = require('../utils/response');

const listForPost = asyncHandler(async (req, res) => {
  const { comments, meta } = await commentService.listForPost(req.params.postId, req.query);
  sendSuccess(res, { comments }, { meta });
});

const create = asyncHandler(async (req, res) => {
  const comment = await commentService.create(req.params.postId, req.user.id, req.body.content);
  res.locals.activity = { meta: { postId: req.params.postId, commentId: comment._id } };
  sendSuccess(res, { comment }, { status: 201 });
});

const update = asyncHandler(async (req, res) => {
  const comment = await commentService.update(req.params.id, req.user, req.body.content);
  sendSuccess(res, { comment });
});

const remove = asyncHandler(async (req, res) => {
  await commentService.remove(req.params.id, req.user);
  res.locals.activity = { meta: { commentId: req.params.id } };
  sendSuccess(res, { message: 'Comment deleted' });
});

module.exports = { listForPost, create, update, remove };
