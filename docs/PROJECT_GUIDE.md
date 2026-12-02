# Project guide: every file explained

This is a walk through the whole repository, folder by folder. Read it top to bottom once and
you will know where everything lives and why. For setup see the README, for the API see
[API.md](API.md), for design decisions see [ARCHITECTURE.md](ARCHITECTURE.md).

## 1. The big picture

```
Browser (React, port 5173)  ──/api/*──▶  Express API (port 5001)  ──▶  MongoDB Atlas
        │                                        │
        └── Google/Facebook popup ──▶ Firebase ──┘ (server verifies the Firebase ID token)
```

- **client/** is the website users see.
- **server/** is the REST API. It owns all rules and all data access.
- The Vite dev server forwards every `/api` request to the API, so the browser sees one origin
  and the refresh cookie works without extra CORS setup.

---

## 2. Root folder

| File | What it is |
| ---- | ---------- |
| `package.json` | Root scripts only. `npm run dev` starts API + web together (via `concurrently`), `npm run install:all` installs both apps, `npm test` runs both test suites. |
| `.gitignore` | Keeps `node_modules`, builds, coverage and every `.env` file out of git. |
| `README.md` | Entry point: quick start, environment variables, features, API summary. |
| `docs/` | Longer documentation (this file included). |
| `server/` | Backend. |
| `client/` | Frontend. |

### docs/

| File | What it covers |
| ---- | -------------- |
| `PROJECT_GUIDE.md` | This file. |
| `API.md` | Every endpoint with request/response examples and error codes. |
| `ARCHITECTURE.md` | Layering, auth design, RBAC, data model, indexes, frontend structure. |
| `SETUP.md` | MongoDB Atlas, Firebase, Google and Facebook setup, troubleshooting table. |
| `TESTING.md` | What each test file covers and a manual test checklist. |

---

## 3. server/

### 3.1 Top level

| File | What it is |
| ---- | ---------- |
| `package.json` | Dependencies and scripts: `npm run dev` (nodemon), `npm start`, `npm test`, `npm run test:coverage`, `npm run seed:admin`. Also holds the Jest config. |
| `.env` | Your real secrets (git ignored). |
| `.env.example` | Same keys with no values, safe to share. Copy it to `.env`. |

### 3.2 src/ entry points

| File | What it does |
| ---- | ------------ |
| `src/server.js` | Connects to MongoDB, then calls `app.listen`. The only file that opens a port. |
| `src/app.js` | Builds the Express app: helmet, CORS, JSON body parser, cookie parser, morgan logging (dev only), the `/api/v1` router, then the 404 and error handlers. It does not call `listen`, so tests can import it with Supertest. |

### 3.3 src/config/

| File | What it does |
| ---- | ------------ |
| `index.js` | Loads `.env`, exposes one `config` object (port, Mongo URI, JWT settings, rate limit, Firebase keys). Refuses to start if the JWT secrets are missing. |
| `db.js` | `connectDB()`. Optionally applies `DNS_SERVERS` first, which fixes the Windows `querySrv ECONNREFUSED` problem with Atlas. |
| `firebase.js` | `verifyIdToken(idToken)` using `firebase-admin`. The SDK is loaded lazily on first use, so the app starts fast and tests do not need it. |

### 3.4 src/models/ (Mongoose schemas)

| File | Collection | Notes |
| ---- | ---------- | ----- |
| `User.js` | users | name, unique lowercase email, hashed password (`select: false`, so it never leaks by accident), role (`user`/`admin`), provider (`local`/`google`/`facebook`), `firebaseUid`, `isActive`. A `pre('save')` hook hashes the password with bcrypt (12 rounds). `comparePassword()` checks a login. `toJSON` strips password and uid. |
| `Post.js` | posts | title, unique `slug`, content, `excerpt` (built on save), `author` ref, soft delete fields `isDeleted` + `deletedAt`. Indexes for the feed, author lookups and title text search. Virtuals `comments` and `commentCount`. |
| `Comment.js` | comments | `post` ref, `author` ref, content (max 1000). Index `(post, createdAt)`. |
| `RefreshToken.js` | refreshtokens | One row per refresh token (stores its `jti`, not the token). `revokedAt` marks used/logged-out tokens. A TTL index deletes expired rows automatically. |
| `ActivityLog.js` | activitylogs | Who did what: action name, optional meta, IP, user agent, created time. |

### 3.5 src/validators/ (Zod schemas)

Each file describes the allowed shape of request data. Anything else is rejected with a 400
before a controller runs.

| File | Validates |
| ---- | --------- |
| `common.js` | Reusable pieces: Mongo ObjectId string, `:id` param, `page`/`limit` query. |
| `authValidator.js` | register (name, email, password 8-72), login, social (`idToken`). |
| `postValidator.js` | create, update (needs at least one field), list query (search, author), slug param. |
| `commentValidator.js` | comment body (1-1000 chars), `postId` param. |
| `adminValidator.js` | update user (role / isActive), user list query, post list query (`includeDeleted`). |

### 3.6 src/middleware/

| File | What it does |
| ---- | ------------ |
| `auth.js` | `authenticate`: reads the Bearer token, verifies it, loads the user from the DB (so disabled/deleted users stop working immediately) and sets `req.user`. `requireRole(...roles)`: returns 403 if the role does not match. |
| `validate.js` | `validate({ body, query, params })`: runs Zod, replaces `req.*` with the cleaned data, or sends a 400 with per-field messages. |
| `rateLimit.js` | `createAuthLimiter()`: limits login/register/social/refresh per IP (default 20 per 15 minutes) and returns the standard 429 error shape. |
| `activityLogger.js` | `logActivity('post.create')`: after a successful response it writes an `ActivityLog` row. Controllers add context through `res.locals.activity`. |
| `error.js` | `notFound` (JSON 404) and `errorHandler`, the single place where every error becomes `{ success:false, error:{ code, message, details? } }`. It maps Mongoose CastError, validation errors, duplicate keys, JWT errors and bad JSON to proper statuses and hides internals on unknown errors. |

### 3.7 src/services/ (business logic, no HTTP)

| File | Responsibility |
| ---- | -------------- |
| `tokenService.js` | Signs/verifies access tokens, creates refresh tokens, rotates them (old one is revoked, replaying an old one revokes every session of that user), revokes on logout. |
| `authService.js` | register, login, social login (verify Firebase token, find or create user, link by email), refresh, logout, get profile. Returns `{ user, accessToken, refreshToken }`. |
| `postService.js` | list (paginated, search, author filter), get by slug, create (unique slug), update (owner or admin, re-slugs when title changes), soft delete, restore. Lists use `select`, `lean` and only populate author `name avatar`. |
| `commentService.js` | list for a post, create, update, delete (owner or admin), list all for admin. |
| `adminService.js` | dashboard stats, user list/search, change role/active (cannot change yourself), delete user (soft deletes their posts, removes comments and sessions), activity list. |

### 3.8 src/controllers/ (thin HTTP layer)

Each controller reads `req`, calls one service, sets `res.locals.activity` when needed, and
sends the response through `sendSuccess`. They are wrapped in `asyncHandler`, so a thrown error
goes to the error middleware.

| File | Handles |
| ---- | ------- |
| `authController.js` | register, login, social, refresh, logout, me. Sets and clears the httpOnly refresh cookie. |
| `postController.js` | list, get by slug, create, update, remove. |
| `commentController.js` | list for a post, create, update, remove. |
| `adminController.js` | stats, users, posts, comments, activity. |

### 3.9 src/routes/v1/ (URL map)

| File | Mounted at | Notes |
| ---- | ---------- | ----- |
| `index.js` | `/api/v1` | Health check plus mounts the routers below. Bump to `v2` here when the API changes. |
| `authRoutes.js` | `/auth` | Rate limited, validated, activity logged. |
| `postRoutes.js` | `/posts` | Public reads, authenticated writes. Also mounts the nested comment router at `/posts/:postId/comments`. |
| `commentRoutes.js` | `/comments` and nested | Exports two routers: `nested` (list/create under a post) and `standalone` (edit/delete by comment id). |
| `adminRoutes.js` | `/admin` | One line at the top, `router.use(authenticate, requireRole('admin'))`, protects every admin route. |

### 3.10 src/utils/

| File | What it does |
| ---- | ------------ |
| `ApiError.js` | Error class with status, code and optional details, plus helpers like `ApiError.forbidden()`. |
| `asyncHandler.js` | Wraps async controllers so rejections reach `next`. |
| `response.js` | `sendSuccess(res, data, { status, meta })` builds the success body. |
| `slug.js` | `slugify()` (lowercase, strip accents/symbols, dashes) and `randomSuffix()` for duplicates. |
| `pagination.js` | `getPagination()` (page, limit, skip, max 50) and `buildMeta()`. |
| `permissions.js` | `assertOwnerOrAdmin(ownerId, user)`: the ownership rule used by posts and comments. |

### 3.11 src/scripts/

| File | What it does |
| ---- | ------------ |
| `createAdmin.js` | `npm run seed:admin`. Creates (or promotes) the admin from `ADMIN_EMAIL` / `ADMIN_PASSWORD` in `.env`. |

### 3.12 tests/

| File | What it does |
| ---- | ------------ |
| `setupEnv.js` | Sets test-only env values (secrets, high rate limit) before each suite. |
| `helpers/db.js` | Starts an in-memory MongoDB, clears collections between tests, shuts it down. |
| `helpers/auth.js` | `createUser()` makes a user in the DB, logs in through the API and returns the token. |
| `unit/slug.test.js`, `unit/pagination.test.js`, `unit/permissions.test.js`, `unit/middleware.test.js` | Fast tests for pure helpers and middleware. |
| `integration/app.test.js`, `integration/rateLimit.test.js` | App basics (health, 404, bad JSON) and the 429 limiter. |
| `integration/auth.test.js` | Register, login, hashing, refresh rotation and reuse, logout, social login (Firebase is mocked). |
| `integration/posts.test.js` | CRUD, slugs, pagination, search, ownership, soft delete. |
| `integration/comments.test.js` | Comment CRUD and ownership rules. |
| `integration/admin.test.js` | Admin-only access, stats, user management, restore, activity. |

---

## 4. client/

### 4.1 Top level

| File | What it is |
| ---- | ---------- |
| `package.json` | Dependencies and scripts (`dev`, `build`, `preview`, `test`). |
| `.env` / `.env.example` | Firebase web config (`VITE_FIREBASE_*`). Only needed for Google/Facebook buttons. |
| `index.html` | Single HTML page that loads `src/main.jsx`. |
| `vite.config.js` | Vite setup: React plugin, Tailwind plugin, `@` alias to `src/`, `/api` proxy to port 5001, Vitest config. |
| `jsconfig.json` | Tells the editor that `@/...` means `src/...`. |
| `components.json` | shadcn/ui settings (style, aliases, icon library). Used when you run `npx shadcn add <component>`. |

### 4.2 src/ entry

| File | What it does |
| ---- | ------------ |
| `main.jsx` | Mounts React with `BrowserRouter` and `AuthProvider` around `App`. |
| `App.jsx` | Layout (sidebar), toast area and the route table. Groups routes: public, `ProtectedRoute` (logged in), `AdminRoute` (admin only). |
| `index.css` | Tailwind import plus the shadcn theme: colour variables (background, primary, border, ...) and radius. Change the look of the whole app here. |
| `utils.js` | `formatDate()`, `canEdit(user, authorId)` (owner or admin) and `accentFor(name)` (stable colour for avatars and post cards). |
| `firebase.js` | Initialises Firebase from env and exposes `getSocialIdToken('google' \| 'facebook')`, which opens the popup and returns an ID token for our API. |

### 4.3 src/lib and src/hooks

| File | What it does |
| ---- | ------------ |
| `lib/utils.js` | `cn()`: joins class names and resolves Tailwind conflicts. Used by every shadcn component. |
| `hooks/useConfirm.js` | State helper for the delete confirmation dialog: `confirm({ title }, action)`. |

### 4.4 src/api/ (all server calls)

| File | What it does |
| ---- | ------------ |
| `client.js` | The shared axios instance. Keeps the access token in memory, adds it to requests, and on a 401 refreshes once (shared promise so parallel calls do not refresh twice) and retries. Also exports `getErrorMessage()`. |
| `auth.js` | register, login, social, logout calls. |
| `posts.js` | `postsApi` and `commentsApi`. |
| `admin.js` | `adminApi` for the admin panel. |

### 4.5 src/context/

| File | What it does |
| ---- | ------------ |
| `AuthContext.jsx` | Global auth state: `user`, `loading`, `login`, `register`, `socialLogin`, `logout`. On first load it calls refresh to restore the session from the cookie. `useAuth()` is the hook components use. |

### 4.6 src/routes/

| File | What it does |
| ---- | ------------ |
| `ProtectedRoute.jsx` | Waits for the session check, sends guests to `/login` (remembering where they were going). |
| `AdminRoute.jsx` | Same, and also sends non-admins to `/`. The API enforces the role independently. |

### 4.7 src/components/ (our own components)

| File | What it does |
| ---- | ------------ |
| `Layout.jsx` | Page frame: fixed sidebar on large screens, slide-out menu with a hamburger button on phones, then the page content. |
| `Sidebar.jsx` | The colourful gradient sidebar: Blog links, Admin links (admins only), Login/Register for guests, and the user card with logout at the bottom. |
| `UserAvatar.jsx` | Round avatar with the first letter, colour picked from the name. |
| `PostCard.jsx` | One post in the list: title, author, date, comment count, excerpt. |
| `PostForm.jsx` | Title + content form shared by New post and Edit post. |
| `Comments.jsx` | Comment list, add form, inline edit, delete with confirmation, pagination. |
| `SocialButtons.jsx` | Google button used on Login and Register. The Facebook button is hidden for now (backend and `firebase.js` still support it). |
| `Pagination.jsx` | Previous / Next with "Page x of y". |
| `ConfirmDialog.jsx` | Delete confirmation built on shadcn AlertDialog. |
| `ErrorMessage.jsx` | Red alert box for API errors. |
| `Loading.jsx` | Skeleton placeholders while lists load. |

### 4.8 src/components/ui/ (shadcn/ui)

These files were generated by the shadcn CLI and live in our repo, so we own and can edit them.
Used: `alert`, `alert-dialog`, `avatar`, `badge`, `button`, `card`, `input`, `label`, `select`,
`separator`, `skeleton`, `sonner` (toasts), `table`, `textarea`. Add more with
`npx shadcn@latest add <name>`.

### 4.9 src/pages/

| File | Route | Access |
| ---- | ----- | ------ |
| `Home.jsx` | `/` | public, paginated list with title search |
| `PostDetail.jsx` | `/posts/:slug` | public; owner/admin see Edit and Delete |
| `Login.jsx` | `/login` | public |
| `Register.jsx` | `/register` | public |
| `NewPost.jsx` | `/posts/new` | logged in |
| `EditPost.jsx` | `/posts/:slug/edit` | owner or admin |
| `MyPosts.jsx` | `/my-posts` | logged in |
| `NotFound.jsx` | anything else | public |

### 4.10 src/pages/admin/ (all admin only)

| File | Route | What it shows |
| ---- | ----- | ------------- |
| `AdminLayout.jsx` | `/admin/*` | Page title; the admin links live in the sidebar. |
| `Dashboard.jsx` | `/admin` | Total users, posts, comments, deleted posts. |
| `Users.jsx` | `/admin/users` | Search, change role, enable/disable, delete. |
| `Posts.jsx` | `/admin/posts` | All posts incl. deleted, edit, delete, restore. |
| `Comments.jsx` | `/admin/comments` | All comments with delete. |
| `Activity.jsx` | `/admin/activity` | Log of logins, signups, post and comment actions. |

### 4.11 src/tests/

| File | What it does |
| ---- | ------------ |
| `setup.js` | Loads jest-dom matchers for Vitest. |
| `routes.test.jsx` | Guest, user, admin and loading cases for the route guards. |
| `errors.test.js` | `getErrorMessage()` formatting. |

---

## 5. Follow one request end to end

"A logged-in user deletes their post":

1. `Comments`/`PostDetail` calls `postsApi.remove(id)` (`client/src/api/posts.js`).
2. axios (`api/client.js`) adds `Authorization: Bearer <token>`.
3. Vite proxies `DELETE /api/v1/posts/:id` to Express.
4. `routes/v1/postRoutes.js` runs `authenticate`, `validate({ params })`, `logActivity('post.delete')`.
5. `postController.remove` calls `postService.softDelete`.
6. The service loads the post, `assertOwnerOrAdmin` allows or throws a 403, and the post gets
   `isDeleted: true`.
7. The controller sends `{ success: true, data: { message } }`; the activity row is saved after
   the response finishes.
8. The page shows a toast and reloads the list.

## 6. Where to change things

| I want to... | Edit |
| ------------ | ---- |
| Add a field to posts | `models/Post.js`, `validators/postValidator.js`, `services/postService.js`, `PostForm.jsx` |
| Add an endpoint | validator, service, controller, route (in that order), then a test |
| Change token lifetime | `JWT_ACCESS_EXPIRES_IN` in `server/.env` |
| Change colours | CSS variables in `client/src/index.css`, sidebar gradient in `components/Sidebar.jsx`, button gradient in `components/ui/button.jsx` |
| Change rate limit | `AUTH_RATE_LIMIT_MAX` / `AUTH_RATE_LIMIT_WINDOW_MS` in `server/.env` |
| Add a UI component | `npx shadcn@latest add <name>` inside `client/` |
