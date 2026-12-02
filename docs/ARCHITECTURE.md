# Architecture

## Request flow (backend)

```
request
  → app.js (helmet, cors, json parser, cookie parser)
  → routes/v1/*Routes.js          which URL, which middleware chain
      → rateLimit                 auth endpoints only
      → authenticate              verifies JWT, loads user, sets req.user
      → requireRole('admin')      admin routes only
      → validate({ body, query, params })   Zod, replaces req.* with clean data
      → logActivity('post.create')          writes ActivityLog after a successful response
  → controllers/*                 reads req, calls a service, sends the response
  → services/*                    business rules, ownership checks, DB queries
  → models/*                      Mongoose schemas and indexes
errors at any step → next(err) → middleware/error.js → { success:false, error:{...} }
```

### Layers

| Folder        | Responsibility | Knows about HTTP? |
| ------------- | -------------- | ----------------- |
| `routes`      | URL + middleware wiring | yes |
| `controllers` | turn req into service call, service result into response | yes |
| `services`    | all business logic and queries | no (throws `ApiError`) |
| `models`      | schema, indexes, hooks | no |
| `middleware`  | reusable cross-cutting pieces | yes |
| `utils`       | small pure helpers | no |

Services never touch `req`/`res`, so they can be reused (the admin controller reuses
`postService` and `commentService`) and tested directly.

### Authentication design

- **Access token**: JWT, 15 minutes, payload `{ sub, role }`, sent as `Authorization: Bearer`.
  The client keeps it in memory only (not localStorage), so XSS cannot read it from storage.
- **Refresh token**: JWT with a random `jti`, 7 days, sent as an httpOnly, SameSite=Lax cookie
  limited to `/api/v1/auth`. The server stores each `jti` in the `RefreshToken` collection
  (with a TTL index that removes expired rows).
- **Rotation**: every `/auth/refresh` revokes the used token and issues a new one. If a revoked
  token is used again, all of that user's refresh tokens are revoked (likely theft).
- **authenticate middleware** looks up the user on every request, so disabling or deleting a user
  takes effect immediately instead of waiting for the token to expire.
- **Social login**: the browser does the Google/Facebook popup through Firebase, gets a Firebase
  ID token and sends it to `POST /auth/social`. The server verifies it with `firebase-admin`,
  finds or creates the user (matching by Firebase uid, then by email) and issues the same
  JWT pair as a normal login. Firebase is only an identity check; it does not hold our session.

### RBAC

Two levels:

1. **Route level**: `requireRole('admin')` on the whole admin router.
2. **Resource level**: `assertOwnerOrAdmin(ownerId, user)` inside the post and comment services.

Both run on the server, the React guards only hide UI.

### Data model

```
User ──< Post ──< Comment
  │                  │
  └──────────────────┘ (comment.author)

User ──< RefreshToken
User ──< ActivityLog
```

- `Post.author` → `User`, `Comment.post` → `Post`, `Comment.author` → `User` (ObjectId refs).
- `Post` has two virtuals: `comments` (full list) and `commentCount` (count only).
  Lists use `commentCount` so they never load comment documents.
- `Post.excerpt` is generated on save so list endpoints can skip the full `content`.

### Indexes

| Collection    | Index | Used by |
| ------------- | ----- | ------- |
| users         | `email` unique | login, signup |
| users         | `firebaseUid` unique sparse | social login |
| users         | `role`, `createdAt` | admin list |
| posts         | `slug` unique | post page |
| posts         | `isDeleted, createdAt` | public feed |
| posts         | `author, isDeleted, createdAt` | my posts, author filter |
| posts         | `title` text | search |
| comments      | `post, createdAt` | comments under a post, comment counts |
| comments      | `author` | delete user's comments |
| refreshtokens | `jti` unique, `expiresAt` TTL | refresh, cleanup |
| activitylogs  | `createdAt`, `user, createdAt` | activity page |

### Soft delete

Deleting a post sets `isDeleted: true` and `deletedAt`. Every public query filters
`isDeleted: false`. Admins can list deleted posts (`includeDeleted=true`) and restore them.
Deleting a user soft-deletes their posts and removes their comments and sessions.

## Frontend

```
main.jsx → BrowserRouter → AuthProvider → App (routes)
```

- `api/client.js`: one axios instance. Adds the access token, and on a 401 calls
  `/auth/refresh` once (shared promise, so parallel requests do not refresh twice) and retries.
- `context/AuthContext.jsx`: `user`, `loading`, `login`, `register`, `socialLogin`, `logout`.
  On page load it calls refresh to restore the session from the cookie.
- `routes/ProtectedRoute.jsx` / `AdminRoute.jsx`: wrap routes with `<Outlet />`.
- UI: Tailwind CSS with shadcn/ui components (copied into `src/components/ui`), icons from lucide-react, toasts from sonner.
- Pages fetch data in `useEffect` and keep state with `useState`; no extra state library needed.
