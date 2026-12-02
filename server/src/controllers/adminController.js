const adminService = require('../services/adminService');
const postService = require('../services/postService');
const commentService = require('../services/commentService');
const asyncHandler = require('../utils/asyncHandler');
const { sendSuccess } = require('../utils/response');

const stats = asyncHandler(async (req, res) => {
  sendSuccess(res, await adminService.getStats());
});

const listUsers = asyncHandler(async (req, res) => {
  const { users, meta } = await adminService.listUsers(req.query);
  sendSuccess(res, { users }, { meta });
});

const updateUser = asyncHandler(async (req, res) => {
  const user = await adminService.updateUser(req.params.id, req.body, req.user.id);
  res.locals.activity = { meta: { targetUser: req.params.id, changes: req.body } };
  sendSuccess(res, { user });
});

const deleteUser = asyncHandler(async (req, res) => {
  await adminService.deleteUser(req.params.id, req.user.id);
  res.locals.activity = { meta: { targetUser: req.params.id } };
  sendSuccess(res, { message: 'User deleted' });
});

const listPosts = asyncHandler(async (req, res) => {
  const { posts, meta } = await postService.list(req.query);
  sendSuccess(res, { posts }, { meta });
});

const restorePost = asyncHandler(async (req, res) => {
  const post = await postService.restore(req.params.id);
  res.locals.activity = { meta: { postId: post._id } };
  sendSuccess(res, { post });
});

const listComments = asyncHandler(async (req, res) => {
  const { comments, meta } = await commentService.listAll(req.query);
  sendSuccess(res, { comments }, { meta });
});

const listActivity = asyncHandler(async (req, res) => {
  const { activity, meta } = await adminService.listActivity(req.query);
  sendSuccess(res, { activity }, { meta });
});

module.exports = {
  stats,
  listUsers,
  updateUser,
  deleteUser,
  listPosts,
  restorePost,
  listComments,
  listActivity,
};
