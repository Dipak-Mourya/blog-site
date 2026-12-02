const { z } = require('zod');
const { objectId, paginationQuery } = require('./common');

const title = z.string().trim().min(3, 'Title must be at least 3 characters').max(150);
const content = z.string().trim().min(10, 'Content must be at least 10 characters').max(20000);

const create = z.object({ title, content });

const update = z
  .object({ title: title.optional(), content: content.optional() })
  .refine((data) => data.title !== undefined || data.content !== undefined, {
    message: 'Send a title or content to update',
  });

const listQuery = paginationQuery.extend({
  search: z.string().trim().max(100).optional(),
  author: objectId.optional(),
});

const slugParam = z.object({ slug: z.string().trim().min(1).max(200) });

module.exports = { create, update, listQuery, slugParam };
