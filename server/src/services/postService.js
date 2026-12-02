const Post = require('../models/Post');
const ApiError = require('../utils/ApiError');
const { slugify, randomSuffix } = require('../utils/slug');
const { getPagination, buildMeta } = require('../utils/pagination');
const { assertOwnerOrAdmin } = require('../utils/permissions');

// Only the fields the UI shows for an author, never email or role
const AUTHOR_FIELDS = 'name avatar';
// List views skip the full content to keep responses small
const LIST_FIELDS = 'title slug excerpt author createdAt updatedAt isDeleted deletedAt';

async function uniqueSlug(title, excludeId) {
  const base = slugify(title);
  let slug = base;
  // Deleted posts keep their slug, so check against everything
  // eslint-disable-next-line no-await-in-loop
  while (await Post.exists({ slug, _id: { $ne: excludeId } })) {
    slug = `${base}-${randomSuffix()}`;
  }
  return slug;
}

async function findActiveById(id) {
  const post = await Post.findOne({ _id: id, isDeleted: false });
  if (!post) throw ApiError.notFound('Post not found');
  return post;
}

async function list({ page, limit, search, author, includeDeleted = false }) {
  const pagination = getPagination({ page, limit });
  const filter = includeDeleted ? {} : { isDeleted: false };
  if (author) filter.author = author;
  if (search) filter.$text = { $search: search };

  const [posts, total] = await Promise.all([
    Post.find(filter)
      .select(LIST_FIELDS)
      .sort({ createdAt: -1 })
      .skip(pagination.skip)
      .limit(pagination.limit)
      .populate('author', AUTHOR_FIELDS)
      .populate('commentCount')
      .lean(),
    Post.countDocuments(filter),
  ]);

  return { posts, meta: buildMeta({ ...pagination, total }) };
}

async function getBySlug(slug) {
  const post = await Post.findOne({ slug, isDeleted: false })
    .populate('author', AUTHOR_FIELDS)
    .populate('commentCount')
    .lean();
  if (!post) throw ApiError.notFound('Post not found');
  return post;
}

async function create(userId, { title, content }) {
  const slug = await uniqueSlug(title);
  return Post.create({ title, content, slug, author: userId });
}

async function update(id, user, changes) {
  const post = await findActiveById(id);
  assertOwnerOrAdmin(post.author, user);

  if (changes.title && changes.title !== post.title) {
    post.title = changes.title;
    post.slug = await uniqueSlug(changes.title, post._id);
  }
  if (changes.content !== undefined) post.content = changes.content;

  await post.save();
  return post;
}

async function softDelete(id, user) {
  const post = await findActiveById(id);
  assertOwnerOrAdmin(post.author, user);

  post.isDeleted = true;
  post.deletedAt = new Date();
  await post.save();
  return post;
}

async function restore(id) {
  const post = await Post.findOne({ _id: id, isDeleted: true });
  if (!post) throw ApiError.notFound('Deleted post not found');

  post.isDeleted = false;
  post.deletedAt = null;
  await post.save();
  return post;
}

async function ensureExists(id) {
  const exists = await Post.exists({ _id: id, isDeleted: false });
  if (!exists) throw ApiError.notFound('Post not found');
}

module.exports = { list, getBySlug, create, update, softDelete, restore, ensureExists };
