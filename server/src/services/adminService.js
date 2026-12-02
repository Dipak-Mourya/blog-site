const User = require('../models/User');
const Post = require('../models/Post');
const Comment = require('../models/Comment');
const ActivityLog = require('../models/ActivityLog');
const ApiError = require('../utils/ApiError');
const tokenService = require('./tokenService');
const { getPagination, buildMeta } = require('../utils/pagination');

function escapeRegex(text) {
  return text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

async function getStats() {
  const [users, posts, deletedPosts, comments] = await Promise.all([
    User.countDocuments(),
    Post.countDocuments({ isDeleted: false }),
    Post.countDocuments({ isDeleted: true }),
    Comment.countDocuments(),
  ]);
  return { users, posts, deletedPosts, comments };
}

async function listUsers({ page, limit, search }) {
  const pagination = getPagination({ page, limit });
  const filter = {};
  if (search) {
    const pattern = new RegExp(escapeRegex(search), 'i');
    filter.$or = [{ name: pattern }, { email: pattern }];
  }

  const [users, total] = await Promise.all([
    User.find(filter)
      .select('-password -firebaseUid -__v')
      .sort({ createdAt: -1 })
      .skip(pagination.skip)
      .limit(pagination.limit)
      .lean(),
    User.countDocuments(filter),
  ]);
  return { users, meta: buildMeta({ ...pagination, total }) };
}

async function updateUser(id, changes, actingUserId) {
  if (String(id) === String(actingUserId)) {
    throw ApiError.badRequest('You cannot change your own role or status');
  }

  const user = await User.findById(id);
  if (!user) throw ApiError.notFound('User not found');

  if (changes.role !== undefined) user.role = changes.role;
  if (changes.isActive !== undefined) user.isActive = changes.isActive;
  await user.save();

  if (user.isActive === false) await tokenService.revokeAllForUser(user._id);
  return user;
}

async function deleteUser(id, actingUserId) {
  if (String(id) === String(actingUserId)) {
    throw ApiError.badRequest('You cannot delete your own account here');
  }

  const user = await User.findById(id);
  if (!user) throw ApiError.notFound('User not found');

  // keep their posts recoverable, comments go away with the user
  await Promise.all([
    Post.updateMany(
      { author: user._id, isDeleted: false },
      { isDeleted: true, deletedAt: new Date() }
    ),
    Comment.deleteMany({ author: user._id }),
    tokenService.revokeAllForUser(user._id),
  ]);
  await user.deleteOne();
}

async function listActivity({ page, limit }) {
  const pagination = getPagination({ page, limit });
  const [activity, total] = await Promise.all([
    ActivityLog.find()
      .sort({ createdAt: -1 })
      .skip(pagination.skip)
      .limit(pagination.limit)
      .populate('user', 'name email')
      .lean(),
    ActivityLog.countDocuments(),
  ]);
  return { activity, meta: buildMeta({ ...pagination, total }) };
}

module.exports = { getStats, listUsers, updateUser, deleteUser, listActivity };
