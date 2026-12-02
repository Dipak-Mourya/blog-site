# API reference

Base URL: `http://localhost:5001/api/v1`

## Conventions

- JSON in, JSON out.
- Protected endpoints need `Authorization: Bearer <accessToken>`.
- The refresh token travels as an httpOnly cookie named `refreshToken` (path `/api/v1/auth`).
  From a browser send requests with `credentials: 'include'` / axios `withCredentials: true`.
- List endpoints accept `page` (default 1) and `limit` (default 10, max 50).

### Success

```json
{
  "success": true,
  "data": { "posts": [] },
  "meta": { "page": 1, "limit": 10, "total": 0, "totalPages": 0 }
}
```

`meta` is only present on list endpoints.

### Errors

```json
{
  "success": false,
  "error": {
    "code": "VALIDATION_ERROR",
    "message": "Validation failed",
    "details": [{ "field": "title", "message": "Title must be at least 3 characters" }]
  }
}
```

| Status | code | When |
| ------ | ---- | ---- |
| 400 | `BAD_REQUEST` / `VALIDATION_ERROR` | bad input, malformed id, malformed JSON |
| 401 | `UNAUTHORIZED` | missing/invalid/expired token, wrong credentials |
| 403 | `FORBIDDEN` | wrong role, not the owner, deactivated account |
| 404 | `NOT_FOUND` | resource or route not found |
| 409 | `CONFLICT` | duplicate email |
| 429 | `TOO_MANY_REQUESTS` | auth rate limit hit |
| 500 | `INTERNAL_ERROR` | unexpected error (details hidden) |
| 503 | `SERVICE_UNAVAILABLE` | social login not configured |

---

## Auth

All auth endpoints except `/logout` and `/me` are rate limited (20 requests / 15 min / IP by default).

### POST /auth/register

```json
{ "name": "Asha", "email": "asha@example.com", "password": "secret123" }
```

- name 2-50 chars, valid email, password 8-72 chars. A `role` field is ignored.
- `201` → `{ user, accessToken }` + `refreshToken` cookie. `409` if the email exists.

### POST /auth/login

```json
{ "email": "asha@example.com", "password": "secret123" }
```

`200` → `{ user, accessToken }` + cookie. `401` wrong credentials, `403` deactivated.

### POST /auth/social

```json
{ "idToken": "<Firebase ID token from Google or Facebook sign in>" }
```

`200` → `{ user, accessToken }` + cookie. Creates the user on first login, links by email
if an account already exists. `401` invalid token, `400` no email on the social account.

### POST /auth/refresh

No body, uses the cookie. `200` → `{ user, accessToken }` and a new cookie.
Reusing an old refresh token returns `401` and revokes all sessions for that user.

### POST /auth/logout

Revokes the refresh token and clears the cookie. `200`.

### GET /auth/me

`200` → `{ user }`.

User object:

```json
{
  "_id": "6650...",
  "name": "Asha",
  "email": "asha@example.com",
  "role": "user",
  "provider": "local",
  "isActive": true,
  "createdAt": "2026-12-02T10:00:00.000Z",
  "updatedAt": "2026-12-02T10:00:00.000Z"
}
```

---

## Posts

### GET /posts

Query: `page`, `limit`, `search` (title text search), `author` (user id).

```json
{
  "success": true,
  "data": {
    "posts": [
      {
        "_id": "6651...",
        "title": "My First Post",
        "slug": "my-first-post",
        "excerpt": "First 200 characters...",
        "author": { "_id": "6650...", "name": "Asha" },
        "commentCount": 2,
        "isDeleted": false,
        "deletedAt": null,
        "createdAt": "...",
        "updatedAt": "..."
      }
    ]
  },
  "meta": { "page": 1, "limit": 10, "total": 1, "totalPages": 1 }
}
```

### GET /posts/:slug

`200` → `{ post }` with full `content`. `404` if missing or deleted.

### POST /posts  (logged in)

```json
{ "title": "My First Post", "content": "At least ten characters of content." }
```

title 3-150, content 10-20000. `201` → `{ post }`. Slug is generated from the title;
if taken, a short random suffix is added (`my-first-post-k3j9a2`).

### PATCH /posts/:id  (owner or admin)

```json
{ "title": "New title" }
```

Send `title`, `content` or both. A new title gives a new slug. `403` if not owner/admin.

### DELETE /posts/:id  (owner or admin)

Soft delete. `200` → `{ message: "Post deleted" }`.

---

## Comments

### GET /posts/:postId/comments

Query: `page`, `limit`. Newest first. `404` if the post does not exist.

### POST /posts/:postId/comments  (logged in)

```json
{ "content": "Nice post!" }
```

1-1000 chars. `201` → `{ comment }` with populated `author { _id, name }`.

### PATCH /comments/:id  (owner or admin)

```json
{ "content": "Edited comment" }
```

### DELETE /comments/:id  (owner or admin)

Hard delete. `200`.

---

## Admin  (admin role only)

Non-admins get `403`, guests get `401`.

| Method | Endpoint | Body / query | Response |
| ------ | -------- | ------------ | -------- |
| GET | `/admin/stats` | | `{ users, posts, deletedPosts, comments }` |
| GET | `/admin/users` | `page, limit, search` | `{ users }` + meta |
| PATCH | `/admin/users/:id` | `{ role?: "user"\|"admin", isActive?: boolean }` | `{ user }` |
| DELETE | `/admin/users/:id` | | soft-deletes their posts, removes comments and sessions |
| GET | `/admin/posts` | `page, limit, includeDeleted=true\|false` | `{ posts }` + meta |
| PATCH | `/admin/posts/:id/restore` | | `{ post }` |
| GET | `/admin/comments` | `page, limit` | `{ comments }` with `post { title, slug }` |
| GET | `/admin/activity` | `page, limit` | `{ activity }` with `user { name, email }` |

Admins cannot change their own role/status or delete themselves (`400`).

Activity actions logged: `auth.register`, `auth.login`, `auth.social_login`, `post.create`,
`post.update`, `post.delete`, `comment.create`, `comment.delete`, `admin.user_update`,
`admin.user_delete`, `admin.post_restore`.

---

## Quick curl test

```bash
# register
curl -i -X POST http://localhost:5001/api/v1/auth/register \
  -H "Content-Type: application/json" \
  -d '{"name":"Test","email":"test@example.com","password":"secret123"}'

# create a post (use the accessToken from above)
curl -X POST http://localhost:5001/api/v1/posts \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer <accessToken>" \
  -d '{"title":"Hello world","content":"My very first blog post."}'

# list posts
curl http://localhost:5001/api/v1/posts
```
