const { z } = require('zod');
const validate = require('../../src/middleware/validate');
const { requireRole } = require('../../src/middleware/auth');
const { errorHandler } = require('../../src/middleware/error');
const ApiError = require('../../src/utils/ApiError');

function mockRes() {
  const res = {};
  res.status = jest.fn(() => res);
  res.json = jest.fn(() => res);
  return res;
}

describe('validate', () => {
  const schema = { body: z.object({ title: z.string().min(3) }) };

  it('passes and replaces the body with parsed data', () => {
    const req = { body: { title: 'Valid', extra: 'dropped' } };
    const next = jest.fn();
    validate(schema)(req, {}, next);
    expect(next).toHaveBeenCalledWith();
    expect(req.body).toEqual({ title: 'Valid' });
  });

  it('sends a 400 with field details on bad input', () => {
    const next = jest.fn();
    validate(schema)({ body: { title: 'a' } }, {}, next);
    const err = next.mock.calls[0][0];
    expect(err.statusCode).toBe(400);
    expect(err.code).toBe('VALIDATION_ERROR');
    expect(err.details[0].field).toBe('title');
  });
});

describe('requireRole', () => {
  it('lets a matching role through', () => {
    const next = jest.fn();
    requireRole('admin')({ user: { role: 'admin' } }, {}, next);
    expect(next).toHaveBeenCalledWith();
  });

  it('rejects other roles with 403', () => {
    const next = jest.fn();
    requireRole('admin')({ user: { role: 'user' } }, {}, next);
    expect(next.mock.calls[0][0].statusCode).toBe(403);
  });

  it('rejects a missing user with 401', () => {
    const next = jest.fn();
    requireRole('admin')({}, {}, next);
    expect(next.mock.calls[0][0].statusCode).toBe(401);
  });
});

describe('errorHandler', () => {
  it('formats ApiError responses', () => {
    const res = mockRes();
    errorHandler(new ApiError(404, 'Post not found'), {}, res, () => {});
    expect(res.status).toHaveBeenCalledWith(404);
    expect(res.json).toHaveBeenCalledWith({
      success: false,
      error: { code: 'NOT_FOUND', message: 'Post not found' },
    });
  });

  it('maps a mongoose CastError to 400', () => {
    const res = mockRes();
    const err = Object.assign(new Error('bad id'), { name: 'CastError', path: '_id' });
    errorHandler(err, {}, res, () => {});
    expect(res.status).toHaveBeenCalledWith(400);
  });

  it('maps a duplicate key error to 409', () => {
    const res = mockRes();
    const err = Object.assign(new Error('dup'), { code: 11000, keyValue: { email: 'a@b.c' } });
    errorHandler(err, {}, res, () => {});
    expect(res.status).toHaveBeenCalledWith(409);
  });

  it('hides internal details for unknown errors', () => {
    const res = mockRes();
    const spy = jest.spyOn(console, 'error').mockImplementation(() => {});
    errorHandler(new Error('db exploded'), {}, res, () => {});
    expect(res.status).toHaveBeenCalledWith(500);
    expect(res.json.mock.calls[0][0].error.message).toBe('Something went wrong');
    spy.mockRestore();
  });
});
