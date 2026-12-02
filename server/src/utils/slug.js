function slugify(text) {
  const slug = String(text)
    .normalize('NFKD')
    .replace(/[̀-ͯ]/g, '') // drop accents
    .toLowerCase()
    .replace(/[^a-z0-9\s_-]/g, '')
    .replace(/[\s_-]+/g, '-')
    .replace(/^-+|-+$/g, '');

  return slug || 'post';
}

// Short random suffix, used when a slug is already taken.
function randomSuffix() {
  return Math.random().toString(36).slice(2, 8);
}

module.exports = { slugify, randomSuffix };
