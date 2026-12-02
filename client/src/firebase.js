import { initializeApp } from 'firebase/app';
import {
  getAuth,
  signInWithPopup,
  signOut,
  GoogleAuthProvider,
  FacebookAuthProvider,
} from 'firebase/auth';

const firebaseConfig = {
  apiKey: import.meta.env.VITE_FIREBASE_API_KEY,
  authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN,
  projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID,
  appId: import.meta.env.VITE_FIREBASE_APP_ID,
};

export const isFirebaseConfigured = Boolean(firebaseConfig.apiKey && firebaseConfig.authDomain);

let auth;
function getFirebaseAuth() {
  if (!isFirebaseConfigured) {
    throw new Error('Social login is not set up. Add the Firebase keys to client/.env');
  }
  if (!auth) auth = getAuth(initializeApp(firebaseConfig));
  return auth;
}

const providers = {
  google: () => new GoogleAuthProvider(),
  facebook: () => {
    const provider = new FacebookAuthProvider();
    provider.addScope('email');
    return provider;
  },
};

// Opens the Google/Facebook popup and returns a Firebase ID token for our API
export async function getSocialIdToken(providerName) {
  const firebaseAuth = getFirebaseAuth();
  const result = await signInWithPopup(firebaseAuth, providers[providerName]());
  const idToken = await result.user.getIdToken();
  // our backend issues its own session, we don't need Firebase to keep one
  await signOut(firebaseAuth);
  return idToken;
}
