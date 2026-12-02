const request = require('supertest');
const app = require('../../src/app');
const db = require('../helpers/db');
const { createUser } = require('../helpers/auth');

beforeAll(db.connect);
afterEach(db.clear);
afterAll(db.close);

async function setup() {
  const author = await createUser();
  const post = await request(app)
    .post('/api/v1/posts')
    .set('Authorization', `Bearer ${author.token}`)
    .send({ title: 'Post with comments', content: 'Some content that is long enough.' });
  return { author, postId: post.body.data.post._id };
}

function addComment(postId, token, content = 'Nice post!') {
  return request(app)
    .post(`/api/v1/posts/${postId}/comments`)
    .set('Authorization', `Bearer ${token}`)
    .send({ content });
}

describe('comments', () => {
  it('lets a logged in user comment on a post', async () => {
    const { postId } = await setup();
    const reader = await createUser({ name: 'Reader' });

    const res = await addComment(postId, reader.token);

    expect(res.status).toBe(201);
    expect(res.body.data.comment).toMatchObject({ content: 'Nice post!', post: postId });
    expect(res.body.data.comment.author).toMatchObject({ name: 'Reader' });
  });

  it('requires login to comment', async () => {
    const { postId } = await setup();
    const res = await request(app).post(`/api/v1/posts/${postId}/comments`).send({ content: 'hi' });
    expect(res.status).toBe(401);
  });

  it('returns 404 when the post does not exist', async () => {
    const reader = await createUser();
    const res = await addComment('64b000000000000000000099', reader.token);
    expect(res.status).toBe(404);
  });

  it('lists comments for a post with pagination', async () => {
    const { postId, author } = await setup();
    await addComment(postId, author.token, 'first');
    await addComment(postId, author.token, 'second');

    const res = await request(app).get(`/api/v1/posts/${postId}/comments?limit=1`);
    expect(res.status).toBe(200);
    expect(res.body.data.comments).toHaveLength(1);
    expect(res.body.meta.total).toBe(2);
  });

  it('lets the owner edit their comment', async () => {
    const { postId, author } = await setup();
    const c = await addComment(postId, author.token);

    const res = await request(app)
      .patch(`/api/v1/comments/${c.body.data.comment._id}`)
      .set('Authorization', `Bearer ${author.token}`)
      .send({ content: 'Updated comment' });

    expect(res.status).toBe(200);
    expect(res.body.data.comment.content).toBe('Updated comment');
  });

  it('stops users from editing or deleting comments they do not own', async () => {
    const { postId, author } = await setup();
    const other = await createUser();
    const c = await addComment(postId, author.token);
    const url = `/api/v1/comments/${c.body.data.comment._id}`;

    const edit = await request(app)
      .patch(url)
      .set('Authorization', `Bearer ${other.token}`)
      .send({ content: 'nope' });
    const del = await request(app).delete(url).set('Authorization', `Bearer ${other.token}`);

    expect(edit.status).toBe(403);
    expect(del.status).toBe(403);
  });

  it('lets an admin delete any comment', async () => {
    const { postId, author } = await setup();
    const admin = await createUser({ role: 'admin' });
    const c = await addComment(postId, author.token);

    const res = await request(app)
      .delete(`/api/v1/comments/${c.body.data.comment._id}`)
      .set('Authorization', `Bearer ${admin.token}`);

    expect(res.status).toBe(200);
    const list = await request(app).get(`/api/v1/posts/${postId}/comments`);
    expect(list.body.data.comments).toHaveLength(0);
  });
});
