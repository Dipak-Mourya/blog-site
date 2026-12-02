const request = require('supertest');
const app = require('../../src/app');
const db = require('../helpers/db');
const { createUser } = require('../helpers/auth');
const Post = require('../../src/models/Post');

const api = '/api/v1/posts';
const content = 'This is the body of a post that is long enough to pass validation.';

beforeAll(db.connect);
afterEach(db.clear);
afterAll(db.close);

async function createPost(token, title = 'My First Post') {
  return request(app).post(api).set('Authorization', `Bearer ${token}`).send({ title, content });
}

describe('creating posts', () => {
  it('requires login', async () => {
    const res = await request(app).post(api).send({ title: 'Hello', content });
    expect(res.status).toBe(401);
  });

  it('creates a post with author, slug and timestamps', async () => {
    const { user, token } = await createUser();
    const res = await createPost(token);

    expect(res.status).toBe(201);
    expect(res.body.data.post).toMatchObject({
      title: 'My First Post',
      slug: 'my-first-post',
      author: user.id,
    });
    expect(res.body.data.post.createdAt).toBeDefined();
    expect(res.body.data.post.updatedAt).toBeDefined();
  });

  it('gives each post a unique slug', async () => {
    const { token } = await createUser();
    await createPost(token, 'Same Title');
    const res = await createPost(token, 'Same Title');
    expect(res.body.data.post.slug).not.toBe('same-title');
    expect(res.body.data.post.slug.startsWith('same-title-')).toBe(true);
  });

  it('validates the payload', async () => {
    const { token } = await createUser();
    const res = await request(app)
      .post(api)
      .set('Authorization', `Bearer ${token}`)
      .send({ title: 'x', content: '' });
    expect(res.status).toBe(400);
    expect(res.body.error.details.length).toBeGreaterThan(0);
  });
});

describe('reading posts', () => {
  it('lists posts with pagination and author info, newest first', async () => {
    const { token } = await createUser({ name: 'Writer' });
    for (let i = 1; i <= 3; i += 1) {
      // eslint-disable-next-line no-await-in-loop
      await createPost(token, `Post number ${i}`);
    }

    const res = await request(app).get(`${api}?page=1&limit=2`);

    expect(res.status).toBe(200);
    expect(res.body.data.posts).toHaveLength(2);
    expect(res.body.meta).toMatchObject({ page: 1, limit: 2, total: 3, totalPages: 2 });
    expect(res.body.data.posts[0].title).toBe('Post number 3');
    expect(res.body.data.posts[0].author).toMatchObject({ name: 'Writer' });
    expect(res.body.data.posts[0].author.email).toBeUndefined();
    expect(res.body.data.posts[0].excerpt).toBeDefined();
  });

  it('filters by author and searches by title', async () => {
    const a = await createUser();
    const b = await createUser();
    await createPost(a.token, 'Learning React hooks');
    await createPost(b.token, 'Cooking pasta at home');

    const byAuthor = await request(app).get(`${api}?author=${b.user.id}`);
    expect(byAuthor.body.data.posts).toHaveLength(1);

    const bySearch = await request(app).get(`${api}?search=react`);
    expect(bySearch.body.data.posts).toHaveLength(1);
    expect(bySearch.body.data.posts[0].title).toBe('Learning React hooks');
  });

  it('gets a single post by slug', async () => {
    const { token } = await createUser();
    await createPost(token, 'Readable Slug');
    const res = await request(app).get(`${api}/readable-slug`);
    expect(res.status).toBe(200);
    expect(res.body.data.post.content).toBe(content);
  });

  it('returns 404 for an unknown slug', async () => {
    const res = await request(app).get(`${api}/does-not-exist`);
    expect(res.status).toBe(404);
  });
});

describe('updating posts', () => {
  it('lets the owner edit and refreshes the slug when the title changes', async () => {
    const { token } = await createUser();
    const created = await createPost(token);
    const res = await request(app)
      .patch(`${api}/${created.body.data.post._id}`)
      .set('Authorization', `Bearer ${token}`)
      .send({ title: 'A Better Title' });

    expect(res.status).toBe(200);
    expect(res.body.data.post.title).toBe('A Better Title');
    expect(res.body.data.post.slug).toBe('a-better-title');
  });

  it('blocks other users with 403', async () => {
    const owner = await createUser();
    const other = await createUser();
    const created = await createPost(owner.token);

    const res = await request(app)
      .patch(`${api}/${created.body.data.post._id}`)
      .set('Authorization', `Bearer ${other.token}`)
      .send({ title: 'Hijacked title' });

    expect(res.status).toBe(403);
  });

  it('lets an admin edit any post', async () => {
    const owner = await createUser();
    const admin = await createUser({ role: 'admin' });
    const created = await createPost(owner.token);

    const res = await request(app)
      .patch(`${api}/${created.body.data.post._id}`)
      .set('Authorization', `Bearer ${admin.token}`)
      .send({ content: 'Edited by an admin, still long enough to be valid.' });

    expect(res.status).toBe(200);
  });

  it('returns 400 for a malformed id', async () => {
    const { token } = await createUser();
    const res = await request(app)
      .patch(`${api}/not-an-id`)
      .set('Authorization', `Bearer ${token}`)
      .send({ title: 'Whatever title' });
    expect(res.status).toBe(400);
  });
});

describe('deleting posts', () => {
  it('soft deletes the post so it disappears from public reads', async () => {
    const { token } = await createUser();
    const created = await createPost(token, 'Short Lived');
    const id = created.body.data.post._id;

    const res = await request(app).delete(`${api}/${id}`).set('Authorization', `Bearer ${token}`);
    expect(res.status).toBe(200);

    const stored = await Post.findById(id);
    expect(stored.isDeleted).toBe(true);
    expect(stored.deletedAt).toBeInstanceOf(Date);

    expect((await request(app).get(`${api}/short-lived`)).status).toBe(404);
    expect((await request(app).get(api)).body.data.posts).toHaveLength(0);
  });

  it('blocks other users from deleting', async () => {
    const owner = await createUser();
    const other = await createUser();
    const created = await createPost(owner.token);

    const res = await request(app)
      .delete(`${api}/${created.body.data.post._id}`)
      .set('Authorization', `Bearer ${other.token}`);
    expect(res.status).toBe(403);
  });
});
