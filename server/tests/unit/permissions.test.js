const { assertOwnerOrAdmin } = require('../../src/utils/permissions');
const ApiError = require('../../src/utils/ApiError');

describe('assertOwnerOrAdmin', () => {
  const ownerId = '64b000000000000000000001';
  const otherId = '64b000000000000000000002';

  it('allows the owner', () => {
    expect(() => assertOwnerOrAdmin(ownerId, { id: ownerId, role: 'user' })).not.toThrow();
  });

  it('allows an admin on another user resource', () => {
    expect(() => assertOwnerOrAdmin(ownerId, { id: otherId, role: 'admin' })).not.toThrow();
  });

  it('blocks other regular users with a 403', () => {
    let error;
    try {
      assertOwnerOrAdmin(ownerId, { id: otherId, role: 'user' });
    } catch (err) {
      error = err;
    }
    expect(error).toBeInstanceOf(ApiError);
    expect(error.statusCode).toBe(403);
  });
});
