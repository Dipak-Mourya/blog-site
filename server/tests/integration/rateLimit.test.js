const express = require('express');
const request = require('supertest');
const { createAuthLimiter } = require('../../src/middleware/rateLimit');
const { errorHandler } = require('../../src/middleware/error');

describe('auth rate limiter', () => {
  it('returns 429 with the standard error shape once the limit is hit', async () => {
    const app = express();
    app.post('/login', createAuthLimiter({ max: 2, windowMs: 60_000 }), (req, res) =>
      res.json({ ok: true })
    );
    app.use(errorHandler);

    await request(app).post('/login');
    await request(app).post('/login');
    const res = await request(app).post('/login');

    expect(res.status).toBe(429);
    expect(res.body).toEqual({
      success: false,
      error: { code: 'TOO_MANY_REQUESTS', message: 'Too many attempts, please try again later' },
    });
  });
});
