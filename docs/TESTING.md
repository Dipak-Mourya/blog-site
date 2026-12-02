# Testing

## Running

```bash
cd server
npm test                # all Jest tests
npm run test:coverage   # with coverage report in server/coverage

cd client
npm test                # Vitest
```

Server integration tests start an in-memory MongoDB (`mongodb-memory-server`), so no real
database is touched. The first run downloads a MongoDB binary, which can take a minute.
Firebase is mocked in the social login tests.

## Server tests

| File | Type | Covers |
| ---- | ---- | ------ |
| `tests/unit/slug.test.js` | unit | slug generation |
| `tests/unit/pagination.test.js` | unit | page/limit/skip maths, limits |
| `tests/unit/permissions.test.js` | unit | owner vs admin vs other user |
| `tests/unit/middleware.test.js` | unit | validate, requireRole, error handler mapping |
| `tests/integration/app.test.js` | integration | health check, 404 shape, bad JSON |
| `tests/integration/rateLimit.test.js` | integration | 429 after the limit |
| `tests/integration/auth.test.js` | integration | register, login, hashing, role cannot be set by client, me, refresh rotation and reuse, logout, social login (new, linked, invalid, no email), activity log |
| `tests/integration/posts.test.js` | integration | create, unique slug, validation, list + pagination + search + author filter, get by slug, owner/admin/other edit, soft delete |
| `tests/integration/comments.test.js` | integration | create, list + pagination, owner edit, other user blocked, admin delete, missing post |
| `tests/integration/admin.test.js` | integration | 401/403 for non admins, stats, user list/update/delete, deactivated user locked out, deleted posts list + restore, comments, activity |

Current result: 10 suites, 75 tests, about 95% statement coverage.

## Client tests

| File | Covers |
| ---- | ------ |
| `src/tests/routes.test.jsx` | ProtectedRoute and AdminRoute redirects for guest, user, admin, loading |
| `src/tests/errors.test.js` | API error message formatting |

## Manual test checklist

1. Register a new user → lands on home, name in navbar.
2. Write a post → redirected to the post page, URL is the slug.
3. Edit the title → slug changes.
4. Log in as another user in a private window → no Edit/Delete on the first user's post;
   calling the API directly returns 403.
5. Comment, edit and delete your own comment.
6. Delete a post → gone from home, still visible to admin under "Show deleted posts", restore works.
7. Visit `/admin` as a normal user → redirected home. As admin → dashboard numbers match.
8. Disable a user in the admin panel → that user's next request fails and they are logged out.
9. Refresh the page while logged in → still logged in (refresh cookie).
10. Try logging in with a wrong password 20+ times → 429 Too many attempts.
11. Google and Facebook buttons → popup → logged in, user shows provider in admin Users.
