const ApiError = require('./ApiError');

// Regular users can only touch their own stuff, admins can touch anything.
function assertOwnerOrAdmin(ownerId, user) {
  if (user.role === 'admin') return;
  if (String(ownerId) !== String(user.id)) {
    throw ApiError.forbidden('You can only modify your own content');
  }
}

module.exports = { assertOwnerOrAdmin };
