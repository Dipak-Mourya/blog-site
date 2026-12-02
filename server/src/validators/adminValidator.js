const { z } = require('zod');
const { paginationQuery } = require('./common');

const updateUser = z
  .object({
    role: z.enum(['user', 'admin']).optional(),
    isActive: z.boolean().optional(),
  })
  .refine((data) => data.role !== undefined || data.isActive !== undefined, {
    message: 'Send a role or isActive to update',
  });

const userListQuery = paginationQuery.extend({
  search: z.string().trim().max(100).optional(),
});

const postListQuery = paginationQuery.extend({
  includeDeleted: z
    .enum(['true', 'false'])
    .optional()
    .transform((v) => v === 'true'),
});

module.exports = { updateUser, userListQuery, postListQuery };
