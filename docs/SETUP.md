# Setup guide

This covers the external services. For installing and running the code see the main README.

## 1. MongoDB Atlas

1. Sign in at https://cloud.mongodb.com and create a free **M0** cluster.
2. **Database Access** → Add New Database User → username + password, role "Read and write to any database".
3. **Network Access** → Add IP Address → add your current IP
   (or `0.0.0.0/0` for development only).
4. **Clusters** → Connect → Drivers → copy the connection string.
5. Put it in `server/.env`, with your password and a database name before the `?`:

```
MONGO_URI=mongodb+srv://<user>:<password>@cluster0.xxxxx.mongodb.net/blog-portal?retryWrites=true&w=majority
```

If the password has special characters (`@`, `:`, `/`, `#`), URL-encode them.

Using a local MongoDB instead works too:

```
MONGO_URI=mongodb://127.0.0.1:27017/blog-portal
```

## 2. Firebase project

Google and Facebook login go through Firebase Authentication.

1. Go to https://console.firebase.google.com → **Add project**.
2. **Build → Authentication → Get started**.
3. **Project settings → General → Your apps → Web (`</>`)** → register an app.
   Copy `apiKey`, `authDomain`, `projectId`, `appId` into `client/.env`:

```
VITE_FIREBASE_API_KEY=...
VITE_FIREBASE_AUTH_DOMAIN=your-project.firebaseapp.com
VITE_FIREBASE_PROJECT_ID=your-project
VITE_FIREBASE_APP_ID=...
```

4. **Project settings → Service accounts → Generate new private key**. A JSON file downloads.
   Copy three values into `server/.env`:

```
FIREBASE_PROJECT_ID=<project_id>
FIREBASE_CLIENT_EMAIL=<client_email>
FIREBASE_PRIVATE_KEY="<private_key, keep the \n characters, keep the quotes>"
```

   Never commit the JSON file. Delete it once the values are in `.env`.

5. **Authentication → Settings → Authorized domains**: `localhost` is there by default.
   Add your production domain when deploying.

## 3. Google login

Authentication → Sign-in method → **Google** → Enable → pick a support email → Save.
Nothing else is needed.

## 4. Facebook login (optional, button currently hidden)

The API and `client/src/firebase.js` already support Facebook. After finishing the steps below, add a second button in `client/src/components/SocialButtons.jsx` that calls `handleClick('facebook')`.

1. Go to https://developers.facebook.com → My Apps → **Create App** → use case "Authenticate and request data from users with Facebook Login".
2. In the app: **App settings → Basic** → copy the **App ID** and **App Secret**.
3. In Firebase: Authentication → Sign-in method → **Facebook** → Enable → paste App ID and App Secret.
   Copy the **OAuth redirect URI** Firebase shows (`https://<project>.firebaseapp.com/__/auth/handler`).
4. Back in Facebook: **Facebook Login → Settings → Valid OAuth Redirect URIs** → paste that URI → Save.
5. Make sure the `email` permission is enabled for the app.
6. While the Facebook app is in Development mode, only accounts added under **App roles** can log in.

## 5. First admin

```
ADMIN_NAME=Admin
ADMIN_EMAIL=admin@example.com
ADMIN_PASSWORD=choose-a-strong-password
```

```bash
cd server
npm run seed:admin
```

## Troubleshooting

| Problem | Fix |
| ------- | --- |
| `MONGO_URI is not set` | `server/.env` missing or in the wrong folder |
| `querySrv ENOTFOUND` / timeout | IP not allowed in Atlas Network Access |
| `querySrv ECONNREFUSED` | Node can't use your system DNS for SRV lookups, set `DNS_SERVERS=8.8.8.8,1.1.1.1` in `server/.env` |
| `Social login is not configured on the server` (503) | Firebase service account values missing in `server/.env` |
| `Social login is not set up` in the browser | `client/.env` missing Firebase values, restart `npm run dev` after editing |
| `auth/unauthorized-domain` | add the domain in Firebase Authorized domains |
| `auth/operation-not-allowed` | provider not enabled in Firebase |
| `Your social account did not share an email address` | Facebook account has no email or the email permission is off |
| 429 Too many attempts | auth rate limit hit, wait 15 minutes or raise `AUTH_RATE_LIMIT_MAX` |
