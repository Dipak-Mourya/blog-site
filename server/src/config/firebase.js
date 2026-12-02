const config = require('./index');
const ApiError = require('../utils/ApiError');

let auth;

function getFirebaseAuth() {
  if (auth) return auth;

  const { projectId, clientEmail, privateKey } = config.firebase;
  if (!projectId || !clientEmail || !privateKey) {
    throw new ApiError(503, 'Social login is not configured on the server');
  }

  // loaded on first use so the rest of the app (and tests) don't pay for it
  // eslint-disable-next-line global-require
  const { initializeApp, cert } = require('firebase-admin/app');
  // eslint-disable-next-line global-require
  const { getAuth } = require('firebase-admin/auth');

  const app = initializeApp({ credential: cert({ projectId, clientEmail, privateKey }) });
  auth = getAuth(app);
  return auth;
}

// Checks a Firebase ID token sent by the client after Google/Facebook sign in.
async function verifyIdToken(idToken) {
  return getFirebaseAuth().verifyIdToken(idToken);
}

module.exports = { verifyIdToken };
