const DEFAULT_LIMIT = 10;
const MAX_LIMIT = 50;

function getPagination({ page, limit } = {}) {
  const p = Math.max(parseInt(page, 10) || 1, 1);
  const l = Math.min(Math.max(parseInt(limit, 10) || DEFAULT_LIMIT, 1), MAX_LIMIT);
  return { page: p, limit: l, skip: (p - 1) * l };
}

function buildMeta({ page, limit, total }) {
  return { page, limit, total, totalPages: Math.ceil(total / limit) };
}

module.exports = { getPagination, buildMeta };
