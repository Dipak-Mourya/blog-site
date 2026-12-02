const postService = require('../services/postService');
const asyncHandler = require('../utils/asyncHandler');
const { sendSuccess } = require('../utils/response');

const list = asyncHandler(async (req, res) => {
  const { posts, meta } = await postService.list(req.query);
  sendSuccess(res, { posts }, { meta });
});

const getBySlug = asyncHandler(async (req, res) => {
  const post = await postService.getBySlug(req.params.slug);
  sendSuccess(res, { post });
});

const create = asyncHandler(async (req, res) => {
  const post = await postService.create(req.user.id, req.body);
  res.locals.activity = { meta: { postId: post._id, title: post.title } };
  sendSuccess(res, { post }, { status: 201 });
});

const update = asyncHandler(async (req, res) => {
  const post = await postService.update(req.params.id, req.user, req.body);
  res.locals.activity = { meta: { postId: post._id } };
  sendSuccess(res, { post });
});

const remove = asyncHandler(async (req, res) => {
  const post = await postService.softDelete(req.params.id, req.user);
  res.locals.activity = { meta: { postId: post._id, title: post.title } };
  sendSuccess(res, { message: 'Post deleted' });
});

module.exports = { list, getBySlug, create, update, remove };
