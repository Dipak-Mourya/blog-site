const request = require('supertest');
const app = require('../../src/app');
const User = require('../../src/models/User');

let counter = 0;

async function createUser(overrides = {}) {
  counter += 1;
  const data = {
    name: `User ${counter}`,
    email: `user${counter}@example.com`,
    password: 'password123',
    role: 'user',
    ...overrides,
  };
  const user = await User.create(data);
  const res = await request(app)
    .post('/api/v1/auth/login')
    .send({ email: data.email, password: data.password });

  return { user, token: res.body.data.accessToken };
}

module.exports = { createUser };
