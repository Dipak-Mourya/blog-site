const request = require('supertest');

jest.mock('../../src/config/firebase', () => ({ verifyIdToken: jest.fn() }));

const app = require('../../src/app');
const db = require('../helpers/db');
const User = require('../../src/models/User');
const ActivityLog = require('../../src/models/ActivityLog');
const { verifyIdToken } = require('../../src/config/firebase');

const api = '/api/v1/auth';

function getRefreshCookie(res) {
  const cookies = res.headers['set-cookie'] || [];
  return cookies.find((c) => c.startsWith('refreshToken='));
}

beforeAll(db.connect);
afterEach(db.clear);
afterAll(db.close);

describe('POST /auth/register', () => {
  it('creates a user, hashes the password and returns tokens', async () => {
    const res = await request(app)
      .post(`${api}/register`)
      .send({ name: 'Asha', email: 'Asha@Example.com', password: 'secret123' });

    expect(res.status).toBe(201);
    expect(res.body.success).toBe(true);
    expect(res.body.data.user).toMatchObject({ name: 'Asha', email: 'asha@example.com', role: 'user' });
    expect(res.body.data.user.password).toBeUndefined();
    expect(res.body.data.accessToken).toBeDefined();
    expect(getRefreshCookie(res)).toMatch(/HttpOnly/);

    const saved = await User.findOne({ email: 'asha@example.com' }).select('+password');
    expect(saved.password).not.toBe('secret123');
    expect(saved.password.startsWith('$2')).toBe(true);
  });

  it('ignores a role sent by the client', async () => {
    const res = await request(app)
      .post(`${api}/register`)
      .send({ name: 'Sneaky', email: 'sneaky@example.com', password: 'secret123', role: 'admin' });
    expect(res.body.data.user.role).toBe('user');
  });

  it('rejects an invalid payload', async () => {
    const res = await request(app).post(`${api}/register`).send({ email: 'nope', password: '1' });
    expect(res.status).toBe(400);
    expect(res.body.error.code).toBe('VALIDATION_ERROR');
  });

  it('rejects a duplicate email with 409', async () => {
    const body = { name: 'Asha', email: 'asha@example.com', password: 'secret123' };
    await request(app).post(`${api}/register`).send(body);
    const res = await request(app).post(`${api}/register`).send(body);
    expect(res.status).toBe(409);
  });
});

describe('POST /auth/login', () => {
  beforeEach(async () => {
    await User.create({ name: 'Ravi', email: 'ravi@example.com', password: 'secret123' });
  });

  it('logs in with the right password and records the activity', async () => {
    const res = await request(app)
      .post(`${api}/login`)
      .send({ email: 'ravi@example.com', password: 'secret123' });

    expect(res.status).toBe(200);
    expect(res.body.data.accessToken).toBeDefined();

    // activity is written after the response finishes
    await new Promise((r) => setTimeout(r, 50));
    const log = await ActivityLog.findOne({ action: 'auth.login' });
    expect(log).not.toBeNull();
  });

  it('rejects a wrong password with 401', async () => {
    const res = await request(app)
      .post(`${api}/login`)
      .send({ email: 'ravi@example.com', password: 'wrongpass' });
    expect(res.status).toBe(401);
    expect(res.body.error.message).toBe('Invalid email or password');
  });

  it('rejects a deactivated account', async () => {
    await User.updateOne({ email: 'ravi@example.com' }, { isActive: false });
    const res = await request(app)
      .post(`${api}/login`)
      .send({ email: 'ravi@example.com', password: 'secret123' });
    expect(res.status).toBe(403);
  });
});

describe('GET /auth/me', () => {
  it('returns the current user for a valid token', async () => {
    const reg = await request(app)
      .post(`${api}/register`)
      .send({ name: 'Meera', email: 'meera@example.com', password: 'secret123' });

    const res = await request(app)
      .get(`${api}/me`)
      .set('Authorization', `Bearer ${reg.body.data.accessToken}`);

    expect(res.status).toBe(200);
    expect(res.body.data.user.email).toBe('meera@example.com');
  });

  it('returns 401 without a token', async () => {
    const res = await request(app).get(`${api}/me`);
    expect(res.status).toBe(401);
  });

  it('returns 401 for a garbage token', async () => {
    const res = await request(app).get(`${api}/me`).set('Authorization', 'Bearer abc.def.ghi');
    expect(res.status).toBe(401);
  });
});

describe('refresh and logout', () => {
  let cookie;

  beforeEach(async () => {
    const reg = await request(app)
      .post(`${api}/register`)
      .send({ name: 'Kiran', email: 'kiran@example.com', password: 'secret123' });
    cookie = getRefreshCookie(reg);
  });

  it('issues a new access token and rotates the refresh token', async () => {
    const res = await request(app).post(`${api}/refresh`).set('Cookie', cookie);
    expect(res.status).toBe(200);
    expect(res.body.data.accessToken).toBeDefined();

    const newCookie = getRefreshCookie(res);
    expect(newCookie).toBeDefined();
    expect(newCookie).not.toEqual(cookie);
  });

  it('rejects reuse of an already rotated refresh token', async () => {
    await request(app).post(`${api}/refresh`).set('Cookie', cookie);
    const res = await request(app).post(`${api}/refresh`).set('Cookie', cookie);
    expect(res.status).toBe(401);
  });

  it('returns 401 when there is no refresh cookie', async () => {
    const res = await request(app).post(`${api}/refresh`);
    expect(res.status).toBe(401);
  });

  it('logout revokes the refresh token', async () => {
    const out = await request(app).post(`${api}/logout`).set('Cookie', cookie);
    expect(out.status).toBe(200);

    const res = await request(app).post(`${api}/refresh`).set('Cookie', cookie);
    expect(res.status).toBe(401);
  });
});

describe('POST /auth/social', () => {
  it('creates a user from a verified Google token', async () => {
    verifyIdToken.mockResolvedValueOnce({
      uid: 'google-uid-1',
      email: 'gina@gmail.com',
      name: 'Gina',
      picture: 'https://example.com/a.png',
      firebase: { sign_in_provider: 'google.com' },
    });

    const res = await request(app).post(`${api}/social`).send({ idToken: 'valid-token' });

    expect(res.status).toBe(200);
    expect(res.body.data.user).toMatchObject({ email: 'gina@gmail.com', provider: 'google' });
    expect(res.body.data.accessToken).toBeDefined();
  });

  it('links to an existing account with the same email', async () => {
    await User.create({ name: 'Fab', email: 'fab@example.com', password: 'secret123' });
    verifyIdToken.mockResolvedValueOnce({
      uid: 'fb-uid-1',
      email: 'fab@example.com',
      name: 'Fab',
      firebase: { sign_in_provider: 'facebook.com' },
    });

    const res = await request(app).post(`${api}/social`).send({ idToken: 'valid-token' });
    expect(res.status).toBe(200);
    expect(await User.countDocuments()).toBe(1);
  });

  it('rejects an invalid token', async () => {
    verifyIdToken.mockRejectedValueOnce(new Error('bad token'));
    const res = await request(app).post(`${api}/social`).send({ idToken: 'bad' });
    expect(res.status).toBe(401);
  });

  it('rejects an account without an email', async () => {
    verifyIdToken.mockResolvedValueOnce({ uid: 'x', firebase: { sign_in_provider: 'facebook.com' } });
    const res = await request(app).post(`${api}/social`).send({ idToken: 'valid-token' });
    expect(res.status).toBe(400);
  });
});
