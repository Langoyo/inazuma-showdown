// Accounts: Firebase Auth (Google, email/password) and one Firestore
// document per player holding their profile. Multiplayer doesn't touch any
// of this; it still runs peer to peer (src/network/).
//
// The web config comes from VITE_FIREBASE_* variables (.env.local, see
// .env.example). It isn't a secret (it ends up in the public bundle of any
// site using Firebase); what protects the data is firestore.rules. Without
// it (tests, a local checkout with no .env.local) accounts are simply
// unavailable and the profile stays in the browser, as before.
//
// The SDK is loaded on demand, so it doesn't slow the game's first load.
//
// Firestore layout:
//   usernames/{lowercase name}#{tag} → { uid }   one per name+tag ("mark#3128"),
//                                                so handles are unique
//   users/{uid} → { username, tag, profile, progress, settings, updatedAt }
//     progress: { tournament, story (JSON text or null), savedAt }
//     settings: { lang }

/** A setting as Firebase wants it, even if it was pasted with the rest of
 *  the console's snippet around it (`"x.firebaseapp.com",  databaseURL: …`):
 *  trimmed, unquoted, cut at the first quote, comma or space. The auth
 *  domain is a bare host, so a leading https:// and trailing / go too —
 *  left in, Google sign-in fails with "Illegal url for new iframe". */
export function cleanConfigValue(value, { host = false } = {}) {
  let v = String(value ?? '').trim().replace(/^["'`]+/, '');
  v = v.split(/["'`,\s]/)[0];
  if (host) v = v.replace(/^https?:\/\//i, '').replace(/\/+$/, '');
  return v;
}

import { t as tr } from '../i18n/index.js';

const RAW = {
  apiKey: import.meta.env.VITE_FIREBASE_API_KEY,
  authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN,
  projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID,
  appId: import.meta.env.VITE_FIREBASE_APP_ID,
};
const ENV_NAME = {
  apiKey: 'VITE_FIREBASE_API_KEY',
  authDomain: 'VITE_FIREBASE_AUTH_DOMAIN',
  projectId: 'VITE_FIREBASE_PROJECT_ID',
  appId: 'VITE_FIREBASE_APP_ID',
};

const config = Object.fromEntries(Object.entries(RAW).map(([k, v]) => {
  const clean = cleanConfigValue(v, { host: k === 'authDomain' });
  if (v && clean !== v) console.warn(`[account] ${ENV_NAME[k]} had extra text around it; using "${clean}". Set it to just that value.`);
  return [k, clean];
}));

/** Settings that look like a real Firebase web app; anything else counts as
 *  "accounts not set up" rather than a sign-in button that can't work. */
const plausible = (c) =>
  /^AIza[\w-]{20,}$/.test(c.apiKey) &&
  /^[a-z0-9-]+$/.test(c.projectId) &&
  (!c.authDomain || /^[a-z0-9.-]+\.[a-z]{2,}$/i.test(c.authDomain));

export const accountsConfigured = Boolean(config.apiKey && config.projectId) && plausible(config);
if (config.apiKey && config.projectId && !accountsConfigured) {
  console.warn('[account] the VITE_FIREBASE_* settings look wrong, so accounts are off. See .env.example.');
}

export const USERNAME_RE = /^[A-Za-z0-9_]{3,16}$/;

const randomTag = () => String(Math.floor(Math.random() * 10000)).padStart(4, '0');

/** A readable message for a Firebase error (or our own `{code}` errors). */
export function accountErrorMessage(err) {
  const code = err?.code || '';
  const known = {
    'username/taken': 'Too many players already have that username — try another.',
    'username/invalid': 'Usernames are 3–16 letters, numbers or _.',
    'auth/invalid-email': "That email address doesn't look right.",
    'auth/missing-password': 'Type a password.',
    'auth/weak-password': 'Use a password of at least 6 characters.',
    'auth/email-already-in-use': 'There is already an account with that email — sign in instead.',
    'auth/invalid-credential': 'Wrong email or password.',
    'auth/wrong-password': 'Wrong email or password.',
    'auth/user-not-found': 'Wrong email or password.',
    'auth/too-many-requests': 'Too many tries — wait a minute and try again.',
    'auth/popup-closed-by-user': 'Google sign-in was closed before it finished.',
    'auth/cancelled-popup-request': 'Google sign-in was closed before it finished.',
    'auth/popup-blocked': 'The browser blocked the Google window — allow pop-ups and try again.',
    'auth/unauthorized-domain': "Google sign-in isn't available on this address (previews) — use email instead.",
    'auth/network-request-failed': 'No connection — try again when you are online.',
  };
  return known[code] ? tr(known[code]) : (err?.message ? tr(err.message) : tr('Something went wrong.'));
}

let backendPromise = null;

/** The account backend, or null when accounts aren't set up on this site.
 *  Tests put a stand-in on window.__accountBackend before the page loads. */
export function getAccountBackend() {
  if (typeof window !== 'undefined' && window.__accountBackend) return Promise.resolve(window.__accountBackend);
  if (!accountsConfigured) return Promise.resolve(null);
  return (backendPromise ||= createFirebaseBackend().catch((err) => {
    console.warn('[account] Firebase failed to load:', err);
    backendPromise = null;
    return null;
  }));
}

async function createFirebaseBackend() {
  const [{ initializeApp }, authMod, fs] = await Promise.all([
    import('firebase/app'),
    import('firebase/auth'),
    import('firebase/firestore'),
  ]);
  const app = initializeApp(config);
  const auth = authMod.getAuth(app);
  let db;
  try {
    // Offline cache: writes made without signal (or right before the reload
    // that ends every match) are kept and sent on the next visit.
    db = fs.initializeFirestore(app, { localCache: fs.persistentLocalCache() });
  } catch {
    db = fs.getFirestore(app);
  }
  const userRef = (uid) => fs.doc(db, 'users', uid);
  const nameRef = (name, tag) => fs.doc(db, 'usernames', `${name.toLowerCase()}#${tag}`);
  const toUser = (u) => (u ? { uid: u.uid, email: u.email || '' } : null);

  return {
    onAuthChange: (cb) => authMod.onAuthStateChanged(auth, (u) => cb(toUser(u))),
    signInGoogle: () => authMod.signInWithPopup(auth, new authMod.GoogleAuthProvider()),
    signInEmail: (email, pw) => authMod.signInWithEmailAndPassword(auth, email, pw),
    signUpEmail: (email, pw) => authMod.createUserWithEmailAndPassword(auth, email, pw),
    resetPassword: (email) => authMod.sendPasswordResetEmail(auth, email),
    signOut: () => authMod.signOut(auth),

    /** { username, profile } for this player, or null on a first sign-in. */
    async loadAccount(uid) {
      const snap = await fs.getDoc(userRef(uid));
      return snap.exists() ? snap.data() : null;
    },

    /** Takes "username#tag" for this player (and frees their old one).
     *  Tries `preferredTag` first, then random ones; resolves to the tag. */
    async claimUsername(uid, username, preferredTag) {
      if (!USERNAME_RE.test(username)) throw Object.assign(new Error('invalid'), { code: 'username/invalid' });
      const tags = [preferredTag, ...Array.from({ length: 8 }, randomTag)].filter((t) => /^\d{4}$/.test(t || ''));
      for (const tag of tags) {
        const ok = await fs.runTransaction(db, async (tx) => {
          const [taken, me] = await Promise.all([tx.get(nameRef(username, tag)), tx.get(userRef(uid))]);
          if (taken.exists() && taken.data().uid !== uid) return false;
          const old = me.exists() ? me.data() : null;
          if (old?.username && (old.username.toLowerCase() !== username.toLowerCase() || old.tag !== tag)) {
            tx.delete(nameRef(old.username, old.tag));
          }
          if (!taken.exists()) tx.set(nameRef(username, tag), { uid });
          tx.set(userRef(uid), { username, tag, updatedAt: fs.serverTimestamp() }, { merge: true });
          return true;
        });
        if (ok) return tag;
      }
      throw Object.assign(new Error('taken'), { code: 'username/taken' });
    },

    saveProfile: (uid, profile) =>
      fs.setDoc(userRef(uid), { profile, updatedAt: fs.serverTimestamp() }, { merge: true }),
    // Each run is stored as its JSON text: Firestore can't hold the nested
    // arrays a bracket is made of.
    saveProgress: (uid, progress) =>
      fs.setDoc(userRef(uid), {
        progress: { tournament: progress.tournament ?? null, story: progress.story ?? null, savedAt: progress.savedAt || Date.now() },
        updatedAt: fs.serverTimestamp(),
      }, { merge: true }),
    saveSettings: (uid, settings) =>
      fs.setDoc(userRef(uid), { settings, updatedAt: fs.serverTimestamp() }, { merge: true }),
  };
}
