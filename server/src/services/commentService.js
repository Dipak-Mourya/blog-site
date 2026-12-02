const Comment = require('../models/Comment');
const ApiError = require('../utils/ApiError');
const postService = require('./postService');
const { getPagination, buildMeta } = require('../utils/pagination');
const { assertOwnerOrAdmin } = require('../utils/permissions');

const AUTHOR_FIELDS = 'name avatar';

async function listForPost(postId, { page, limit }) {
  await postService.ensureExists(postId);
  const pagination = getPagination({ page, limit });
  const filter = { post: postId };

  const [comments, total] = await Promise.all([
    Comment.find(filter)
      .sort({ createdAt: -1 })
      .skip(pagination.skip)
      .limit(pagination.limit)
      .populate('author', AUTHOR_FIELDS)
      .lean(),
    Comment.countDocuments(filter),
  ]);

  return { comments, meta: buildMeta({ ...pagination, total }) };
}

async function create(postId, userId, content) {
  await postService.ensureExists(postId);
  const comment = await Comment.create({ post: postId, author: userId, content });
  return comment.populate('author', AUTHOR_FIELDS);
}

async function findOwned(id, user) {
  const comment = await Comment.findById(id);
  if (!comment) throw ApiError.notFound('Comment not found');
  assertOwnerOrAdmin(comment.author, user);
  return comment;
}

async function update(id, user, content) {
  const comment = await findOwned(id, user);
  comment.content = content;
  await comment.save();
  return comment.populate('author', AUTHOR_FIELDS);
}

async function remove(id, user) {
  const comment = await findOwned(id, user);
  await comment.deleteOne();
}

async function listAll({ page, limit }) {
  const pagination = getPagination({ page, limit });
  const [comments, total] = await Promise.all([
    Comment.find()
      .sort({ createdAt: -1 })
      .skip(pagination.skip)
      .limit(pagination.limit)
      .populate('author', AUTHOR_FIELDS)
      .populate('post', 'title slug')
      .lean(),
    Comment.countDocuments(),
  ]);
  return { comments, meta: buildMeta({ ...pagination, total }) };
}

module.exports = { listForPost, create, update, remove, listAll };
