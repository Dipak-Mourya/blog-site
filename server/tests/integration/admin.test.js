const request = require('supertest');
const app = require('../../src/app');
const db = require('../helpers/db');
const { createUser } = require('../helpers/auth');
const User = require('../../src/models/User');
const Post = require('../../src/models/Post');

const api = '/api/v1/admin';

beforeAll(db.connect);
afterEach(db.clear);
afterAll(db.close);

async function createPost(token, title) {
  const res = await request(app)
    .post('/api/v1/posts')
    .set('Authorization', `Bearer ${token}`)
    .send({ title, content: 'Content long enough for the validator.' });
  return res.body.data.post;
}

describe('admin access control', () => {
  it('returns 401 without a token', async () => {
    expect((await request(app).get(`${api}/stats`)).status).toBe(401);
  });

  it('returns 403 for a regular user', async () => {
    const { token } = await createUser();
    const res = await request(app).get(`${api}/stats`).set('Authorization', `Bearer ${token}`);
    expect(res.status).toBe(403);
  });
});

describe('admin dashboard', () => {
  it('returns totals for users, posts and comments', async () => {
    const admin = await createUser({ role: 'admin' });
    const user = await createUser();
    const post = await createPost(user.token, 'Counted post');
    const deleted = await createPost(user.token, 'Deleted post');
    await request(app)
      .delete(`/api/v1/posts/${deleted._id}`)
      .set('Authorization', `Bearer ${user.token}`);
    await request(app)
      .post(`/api/v1/posts/${post._id}/comments`)
      .set('Authorization', `Bearer ${user.token}`)
      .send({ content: 'hello' });

    const res = await request(app).get(`${api}/stats`).set('Authorization', `Bearer ${admin.token}`);

    expect(res.status).toBe(200);
    expect(res.body.data).toEqual({ users: 2, posts: 1, deletedPosts: 1, comments: 1 });
  });
});

describe('managing users', () => {
  it('lists users with pagination', async () => {
    const admin = await createUser({ role: 'admin' });
    await createUser();
    const res = await request(app)
      .get(`${api}/users?limit=1`)
      .set('Authorization', `Bearer ${admin.token}`);
    expect(res.body.data.users).toHaveLength(1);
    expect(res.body.meta.total).toBe(2);
  });

  it('changes a user role and active status', async () => {
    const admin = await createUser({ role: 'admin' });
    const { user } = await createUser();

    const res = await request(app)
      .patch(`${api}/users/${user.id}`)
      .set('Authorization', `Bearer ${admin.token}`)
      .send({ role: 'admin', isActive: false });

    expect(res.status).toBe(200);
    expect(res.body.data.user).toMatchObject({ role: 'admin', isActive: false });
  });

  it('does not let an admin demote or delete themselves', async () => {
    const admin = await createUser({ role: 'admin' });
    const patch = await request(app)
      .patch(`${api}/users/${admin.user.id}`)
      .set('Authorization', `Bearer ${admin.token}`)
      .send({ role: 'user' });
    const del = await request(app)
      .delete(`${api}/users/${admin.user.id}`)
      .set('Authorization', `Bearer ${admin.token}`);

    expect(patch.status).toBe(400);
    expect(del.status).toBe(400);
  });

  it('a deactivated user can no longer use their token', async () => {
    const admin = await createUser({ role: 'admin' });
    const target = await createUser();
    await request(app)
      .patch(`${api}/users/${target.user.id}`)
      .set('Authorization', `Bearer ${admin.token}`)
      .send({ isActive: false });

    const res = await request(app).get('/api/v1/auth/me').set('Authorization', `Bearer ${target.token}`);
    expect(res.status).toBe(401);
  });

  it('deletes a user and soft deletes their posts', async () => {
    const admin = await createUser({ role: 'admin' });
    const target = await createUser();
    const post = await createPost(target.token, 'Orphan soon');

    const res = await request(app)
      .delete(`${api}/users/${target.user.id}`)
      .set('Authorization', `Bearer ${admin.token}`);

    expect(res.status).toBe(200);
    expect(await User.findById(target.user.id)).toBeNull();
    expect((await Post.findById(post._id)).isDeleted).toBe(true);
  });
});

describe('managing posts and comments', () => {
  it('lists posts including deleted ones when asked', async () => {
    const admin = await createUser({ role: 'admin' });
    const user = await createUser();
    await createPost(user.token, 'Live post');
    const gone = await createPost(user.token, 'Gone post');
    await request(app).delete(`/api/v1/posts/${gone._id}`).set('Authorization', `Bearer ${user.token}`);

    const all = await request(app)
      .get(`${api}/posts?includeDeleted=true`)
      .set('Authorization', `Bearer ${admin.token}`);
    const live = await request(app).get(`${api}/posts`).set('Authorization', `Bearer ${admin.token}`);

    expect(all.body.data.posts).toHaveLength(2);
    expect(live.body.data.posts).toHaveLength(1);
  });

  it('restores a soft deleted post', async () => {
    const admin = await createUser({ role: 'admin' });
    const user = await createUser();
    const post = await createPost(user.token, 'Bring me back');
    await request(app).delete(`/api/v1/posts/${post._id}`).set('Authorization', `Bearer ${user.token}`);

    const res = await request(app)
      .patch(`${api}/posts/${post._id}/restore`)
      .set('Authorization', `Bearer ${admin.token}`);

    expect(res.status).toBe(200);
    expect((await request(app).get('/api/v1/posts/bring-me-back')).status).toBe(200);
  });

  it('lists all comments', async () => {
    const admin = await createUser({ role: 'admin' });
    const user = await createUser();
    const post = await createPost(user.token, 'Commented');
    await request(app)
      .post(`/api/v1/posts/${post._id}/comments`)
      .set('Authorization', `Bearer ${user.token}`)
      .send({ content: 'hey' });

    const res = await request(app).get(`${api}/comments`).set('Authorization', `Bearer ${admin.token}`);
    expect(res.body.data.comments).toHaveLength(1);
    expect(res.body.data.comments[0].post).toMatchObject({ title: 'Commented' });
  });

  it('lists recent activity', async () => {
    const admin = await createUser({ role: 'admin' });
    await new Promise((r) => setTimeout(r, 50));
    const res = await request(app).get(`${api}/activity`).set('Authorization', `Bearer ${admin.token}`);
    expect(res.status).toBe(200);
    expect(res.body.data.activity.length).toBeGreaterThan(0);
  });
});
