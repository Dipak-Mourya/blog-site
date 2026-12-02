const mongoose = require('mongoose');

const EXCERPT_LENGTH = 200;

const postSchema = new mongoose.Schema(
  {
    title: { type: String, required: true, trim: true, maxlength: 150 },
    slug: { type: String, required: true, unique: true },
    content: { type: String, required: true },
    excerpt: { type: String },
    author: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    isDeleted: { type: Boolean, default: false },
    deletedAt: { type: Date, default: null },
  },
  {
    timestamps: true,
    toJSON: { virtuals: true },
    toObject: { virtuals: true },
  }
);

// Public feed: newest non-deleted posts
postSchema.index({ isDeleted: 1, createdAt: -1 });
// "My posts" and author filter
postSchema.index({ author: 1, isDeleted: 1, createdAt: -1 });
postSchema.index({ title: 'text' });

// Comments live in their own collection and point back to the post
postSchema.virtual('comments', {
  ref: 'Comment',
  localField: '_id',
  foreignField: 'post',
});

postSchema.virtual('commentCount', {
  ref: 'Comment',
  localField: '_id',
  foreignField: 'post',
  count: true,
});

// The list page only needs a short preview, so we keep one ready
postSchema.pre('validate', function setExcerpt(next) {
  if (this.isModified('content')) {
    const text = this.content.replace(/\s+/g, ' ').trim();
    this.excerpt = text.length > EXCERPT_LENGTH ? `${text.slice(0, EXCERPT_LENGTH)}...` : text;
  }
  next();
});

module.exports = mongoose.model('Post', postSchema);
