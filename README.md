# BlogPortal

A simple blog system built with the MERN stack (MongoDB, Express, React, Node.js).
Users can sign up with email/password, Google or Facebook, write posts and comment on them.
Admins get a separate panel to manage users, posts and comments.

## Contents

- [Tech stack](#tech-stack)
- [Folder structure](#folder-structure)
- [Getting started](#getting-started)
- [Environment variables](#environment-variables)
- [Running the app](#running-the-app)
- [Creating an admin](#creating-an-admin)
- [Features](#features)
- [API overview](#api-overview)
- [Testing](#testing)
- [More docs](#more-docs)

## Tech stack

| Layer    | Tools                                                                 |
| -------- | --------------------------------------------------------------------- |
| Backend  | Node.js, Express 4, Mongoose 8, Zod, jsonwebtoken, bcryptjs           |
| Security | helmet, cors, express-rate-limit, httpOnly refresh cookie             |
| Social   | Firebase Authentication (Google + Facebook), firebase-admin on server |
| Frontend | React 18 (hooks), React Router 6, Axios, Context API, Vite, Tailwind CSS + shadcn/ui |
| Tests    | Jest, Supertest, mongodb-memory-server, Vitest, Testing Library       |

## Folder structure

```
blog-portal/
├── server/                     Express API
│   ├── src/
│   │   ├── config/             env loading, MongoDB connection, Firebase admin
│   │   ├── models/             User, Post, Comment, RefreshToken, ActivityLog
│   │   ├── validators/         Zod schemas for every request body/query/param
│   │   ├── services/           business logic (auth, token, post, comment, admin)
│   │   ├── controllers/        thin HTTP layer, calls services and sends responses
│   │   ├── routes/v1/          Express routers grouped by resource
│   │   ├── middleware/         auth, roles, validation, rate limit, activity log, errors
│   │   ├── utils/              ApiError, asyncHandler, slug, pagination, permissions
│   │   ├── scripts/            createAdmin.js
│   │   ├── app.js              Express app (no listen, so tests can import it)
│   │   └── server.js           connects to DB and starts listening
│   └── tests/                  unit + integration tests
├── client/                     React app
│   └── src/
│       ├── api/                axios instance + API calls
│       ├── context/            AuthContext (global auth state)
│       ├── routes/             ProtectedRoute, AdminRoute
│       ├── components/         Navbar, PostCard, PostForm, Comments, Pagination...
│       ├── pages/              Home, PostDetail, Login, Register, MyPosts...
│       ├── pages/admin/        Dashboard, Users, Posts, Comments, Activity
│       └── tests/
├── docs/                       detailed documentation
└── package.json                root scripts to run both apps together
```

## Quick start (this machine is already configured)

`server/.env` and `client/.env` are already filled in (MongoDB Atlas + Firebase), so just run:

```bash
npm run dev
```

Open http://localhost:5173 and log in with the admin account
`admin@blogportal.dev` / `Admin@12345` (change it before sharing the project anywhere),
or register a new user, or use "Continue with Google". (Facebook login is built into the backend but its button is hidden for now; see docs/SETUP.md section 4 to enable it.)

## Getting started

Requirements: **Node.js 18+** and npm. A MongoDB database (Atlas free tier or local).

```bash
# 1. install everything (root, server and client)
npm install
npm run install:all

# 2. create the env files
cp server/.env.example server/.env
cp client/.env.example client/.env
```

Then fill in the values as described below.

## Environment variables

### server/.env

| Variable                    | Description                                              |
| --------------------------- | -------------------------------------------------------- |
| `PORT`                      | API port, default `5001`                                 |
| `CLIENT_URL`                | React app URL for CORS, default `http://localhost:5173`  |
| `MONGO_URI`                 | MongoDB connection string                                |
| `DNS_SERVERS`               | optional, e.g. `8.8.8.8,1.1.1.1` if Atlas gives `querySrv ECONNREFUSED` |
| `JWT_ACCESS_SECRET`         | secret for access tokens (long random string)            |
| `JWT_REFRESH_SECRET`        | secret for refresh tokens (different from the above)     |
| `JWT_ACCESS_EXPIRES_IN`     | access token lifetime, default `15m`                     |
| `JWT_REFRESH_EXPIRES_DAYS`  | refresh token lifetime in days, default `7`              |
| `AUTH_RATE_LIMIT_MAX`       | max auth requests per IP per window, default `20`        |
| `AUTH_RATE_LIMIT_WINDOW_MS` | rate limit window, default 15 minutes                    |
| `FIREBASE_PROJECT_ID`       | from the Firebase service account JSON                   |
| `FIREBASE_CLIENT_EMAIL`     | from the Firebase service account JSON                   |
| `FIREBASE_PRIVATE_KEY`      | from the service account JSON, wrapped in double quotes  |
| `ADMIN_NAME/EMAIL/PASSWORD` | used once by `npm run seed:admin`                        |

Generate a JWT secret with:

```bash
node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"
```

### client/.env

| Variable                     | Description                     |
| ---------------------------- | ------------------------------- |
| `VITE_FIREBASE_API_KEY`      | Firebase web app config         |
| `VITE_FIREBASE_AUTH_DOMAIN`  | Firebase web app config         |
| `VITE_FIREBASE_PROJECT_ID`   | Firebase web app config         |
| `VITE_FIREBASE_APP_ID`       | Firebase web app config         |

The `.env` files are git-ignored. Email/password login works without the Firebase values;
only the Google and Facebook buttons need them. Step by step setup for MongoDB Atlas, Firebase,
Google and Facebook is in [docs/SETUP.md](docs/SETUP.md).

## Running the app

```bash
npm run dev
```

This starts both apps:

- API: http://localhost:5001/api/v1 (health check at `/api/v1/health`)
- Web: http://localhost:5173

You can also run them separately with `npm run dev` inside `server/` and `client/`.
The Vite dev server proxies `/api` to the Express server, so cookies work without extra setup.

## Creating an admin

New accounts are always regular users (the API ignores any `role` sent at signup).
To create the first admin, set `ADMIN_EMAIL` and `ADMIN_PASSWORD` in `server/.env` and run:

```bash
cd server
npm run seed:admin
```

If that email already exists, the user is promoted to admin. After that, admins can promote
other users from the admin panel.

## Features

**Authentication**
- Register, login and logout with email and password (bcrypt, 12 salt rounds)
- Short-lived JWT access token (15 min) kept in memory on the client
- Refresh token in an httpOnly cookie, stored in the DB by id, rotated on every use;
  reusing an old refresh token logs the user out everywhere
- Rate limiting on all auth endpoints
- Google and Facebook login through Firebase; the server verifies the Firebase ID token
  and then issues its own JWTs. Accounts with the same email are linked.

**Roles and permissions**
- Two roles: `user` and `admin`
- `authenticate` middleware checks the JWT and loads the user (disabled users are rejected at once)
- `requireRole('admin')` protects all admin routes
- Ownership checks in the service layer: users edit/delete only their own posts and comments,
  admins can manage everything

**Posts**
- Full CRUD, with title, content, author and timestamps
- URL-friendly unique slug generated from the title (updated when the title changes)
- Soft delete (`isDeleted` + `deletedAt`); admins can see and restore deleted posts
- Paginated list with title search and author filter

**Comments**
- Comment on any post, edit/delete your own; admins can delete any
- Stored in their own collection with references to `Post` and `User`

**Admin panel** (React, `/admin`)
- Dashboard with total users, posts, comments (and deleted posts)
- Users: search, change role, enable/disable, delete
- Posts: view all including deleted, edit, delete, restore
- Comments: view and delete
- Activity: log of logins, signups, post and comment changes

**API design**
- Versioned under `/api/v1`, grouped with Express Router
- Every request validated with Zod
- One response shape for success and one for errors, handled centrally

**Performance**
- Indexes on slug, `(isDeleted, createdAt)`, `(author, isDeleted, createdAt)`, title text,
  `(post, createdAt)` on comments and more
- Pagination everywhere (max 50 per page)
- List queries select only needed fields; population only pulls `name` and `avatar`
  of authors; comment counts use a count-only virtual instead of loading comments

## API overview

Base URL: `/api/v1`. Full reference with examples in [docs/API.md](docs/API.md).

Success response:

```json
{ "success": true, "data": { ... }, "meta": { "page": 1, "limit": 10, "total": 42, "totalPages": 5 } }
```

Error response:

```json
{ "success": false, "error": { "code": "VALIDATION_ERROR", "message": "Validation failed", "details": [ ... ] } }
```

| Method | Endpoint                       | Access        | Description                      |
| ------ | ------------------------------ | ------------- | -------------------------------- |
| POST   | `/auth/register`               | public        | create account                   |
| POST   | `/auth/login`                  | public        | email/password login             |
| POST   | `/auth/social`                 | public        | Google/Facebook login (Firebase) |
| POST   | `/auth/refresh`                | cookie        | new access token                 |
| POST   | `/auth/logout`                 | cookie        | revoke refresh token             |
| GET    | `/auth/me`                     | user          | current user                     |
| GET    | `/posts`                       | public        | list posts (page, limit, search, author) |
| GET    | `/posts/:slug`                 | public        | single post                      |
| POST   | `/posts`                       | user          | create post                      |
| PATCH  | `/posts/:id`                   | owner / admin | update post                      |
| DELETE | `/posts/:id`                   | owner / admin | soft delete post                 |
| GET    | `/posts/:postId/comments`      | public        | list comments                    |
| POST   | `/posts/:postId/comments`      | user          | add comment                      |
| PATCH  | `/comments/:id`                | owner / admin | edit comment                     |
| DELETE | `/comments/:id`                | owner / admin | delete comment                   |
| GET    | `/admin/stats`                 | admin         | dashboard totals                 |
| GET    | `/admin/users`                 | admin         | list users                       |
| PATCH  | `/admin/users/:id`             | admin         | change role / active status      |
| DELETE | `/admin/users/:id`             | admin         | delete user                      |
| GET    | `/admin/posts`                 | admin         | list posts (includeDeleted)      |
| PATCH  | `/admin/posts/:id/restore`     | admin         | restore deleted post             |
| GET    | `/admin/comments`              | admin         | list all comments                |
| GET    | `/admin/activity`              | admin         | activity log                     |

## Testing

```bash
npm test                 # server + client
cd server && npm test    # Jest unit + integration tests
cd server && npm run test:coverage
cd client && npm test    # Vitest
```

Server tests run against an in-memory MongoDB, so no database setup is needed.
See [docs/TESTING.md](docs/TESTING.md) for what is covered.

## More docs

- [docs/PROJECT_GUIDE.md](docs/PROJECT_GUIDE.md) - every file and folder explained
- [docs/SETUP.md](docs/SETUP.md) - MongoDB Atlas, Firebase, Google and Facebook setup
- [docs/API.md](docs/API.md) - full API reference
- [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md) - how the code is organised and why
- [docs/TESTING.md](docs/TESTING.md) - test strategy and coverage
