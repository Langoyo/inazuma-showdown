// Checks firestore.rules against the local Firestore emulator. Nothing here
// touches a real Firebase project.
//
//   npm run test:rules
//
// (starts the emulator, runs this file with node's test runner, stops it).
// Needs Java, which the emulator runs on.
import { test, before, after, beforeEach } from 'node:test';
import fs from 'node:fs';
import {
  initializeTestEnvironment, assertSucceeds, assertFails,
} from '@firebase/rules-unit-testing';
import {
  doc, getDoc, setDoc, deleteDoc, collection, getDocs, writeBatch, serverTimestamp, runTransaction,
} from 'firebase/firestore';

let env;
before(async () => {
  env = await initializeTestEnvironment({
    projectId: 'demo-inazuma-rules',
    firestore: { rules: fs.readFileSync(new URL('../firestore.rules', import.meta.url), 'utf8') },
  });
});
after(() => env?.cleanup());
beforeEach(() => env.clearFirestore());

const as = (uid) => env.authenticatedContext(uid).firestore();
const guest = () => env.unauthenticatedContext().firestore();
/** Seeds data with rules off, e.g. a name someone else already owns. */
const seed = (fn) => env.withSecurityRulesDisabled((ctx) => fn(ctx.firestore()));

/** What claimUsername in src/account/firebase.js writes, in one batch. */
function claim(db, uid, name, tag, nameUid = uid) {
  const b = writeBatch(db);
  b.set(doc(db, 'usernames', `${name.toLowerCase()}#${tag}`), { uid: nameUid });
  b.set(doc(db, 'users', uid), { username: name, tag, updatedAt: serverTimestamp() }, { merge: true });
  return b.commit();
}

test('a signed-in player can claim a free name and set it on their profile', async () => {
  await assertSucceeds(claim(as('alice'), 'alice', 'Mark', '3128'));
});

test('the same claim through a transaction, as the app does it, works', async () => {
  const db = as('alice');
  await assertSucceeds(runTransaction(db, async (tx) => {
    const nameRef = doc(db, 'usernames', 'mark#3128');
    const userRef = doc(db, 'users', 'alice');
    const [taken] = await Promise.all([tx.get(nameRef), tx.get(userRef)]);
    if (taken.exists()) throw new Error('unexpectedly taken');
    tx.set(nameRef, { uid: 'alice' });
    tx.set(userRef, { username: 'Mark', tag: '3128', updatedAt: serverTimestamp() }, { merge: true });
  }));
});

test('a name+tag someone else owns cannot be claimed or overwritten', async () => {
  await seed((db) => setDoc(doc(db, 'usernames', 'mark#3128'), { uid: 'bob' }));
  await assertFails(claim(as('alice'), 'alice', 'Mark', '3128'));
  await assertFails(setDoc(doc(as('alice'), 'usernames', 'mark#3128'), { uid: 'alice' }));
});

test('a name cannot be claimed for another player, or with a bad id or extra fields', async () => {
  const db = as('alice');
  await assertFails(setDoc(doc(db, 'usernames', 'mark#3128'), { uid: 'bob' }));
  await assertFails(setDoc(doc(db, 'usernames', 'Mark#3128'), { uid: 'alice' })); // ids are lowercase
  await assertFails(setDoc(doc(db, 'usernames', 'mark#31'), { uid: 'alice' }));
  await assertFails(setDoc(doc(db, 'usernames', 'mark#3128'), { uid: 'alice', admin: true }));
});

test('a profile cannot show a username the player does not own', async () => {
  await seed((db) => setDoc(doc(db, 'usernames', 'mark#3128'), { uid: 'bob' }));
  await assertFails(setDoc(doc(as('alice'), 'users', 'alice'), { username: 'Mark', tag: '3128' }));
  // Not even one nobody has claimed yet, without claiming it in the same write.
  await assertFails(setDoc(doc(as('alice'), 'users', 'alice'), { username: 'Free', tag: '0001' }));
});

test('players read only their own profile; nobody can list usernames', async () => {
  await seed(async (db) => {
    await setDoc(doc(db, 'users', 'bob'), { profile: { wins: 3 } });
    await setDoc(doc(db, 'usernames', 'bob#0042'), { uid: 'bob' });
  });
  await assertSucceeds(getDoc(doc(as('bob'), 'users', 'bob')));
  await assertFails(getDoc(doc(as('alice'), 'users', 'bob')));
  await assertFails(getDoc(doc(guest(), 'users', 'bob')));
  // Checking one name is allowed (so the app can tell if it's free)...
  await assertSucceeds(getDoc(doc(guest(), 'usernames', 'bob#0042')));
  // ...but not listing them all.
  await assertFails(getDocs(collection(as('alice'), 'usernames')));
});

test('saving the profile works; unknown fields and fake timestamps do not', async () => {
  const db = as('alice');
  await assertSucceeds(setDoc(doc(db, 'users', 'alice'), { profile: { wins: 1 }, updatedAt: serverTimestamp() }, { merge: true }));
  await assertFails(setDoc(doc(db, 'users', 'alice'), { profile: { wins: 1 }, isAdmin: true }, { merge: true }));
  await assertFails(setDoc(doc(db, 'users', 'alice'), { profile: 'not a map' }, { merge: true }));
  await assertFails(setDoc(doc(db, 'users', 'alice'), { updatedAt: new Date(0) }, { merge: true }));
  await assertFails(setDoc(doc(db, 'users', 'bob'), { profile: {} }));
  await assertFails(setDoc(doc(guest(), 'users', 'alice'), { profile: {} }));
});

test('renaming frees your own old name, but nobody can delete another player\'s', async () => {
  await seed(async (db) => {
    await setDoc(doc(db, 'usernames', 'old#1111'), { uid: 'alice' });
    await setDoc(doc(db, 'usernames', 'bob#0042'), { uid: 'bob' });
  });
  await assertSucceeds(deleteDoc(doc(as('alice'), 'usernames', 'old#1111')));
  await assertFails(deleteDoc(doc(as('alice'), 'usernames', 'bob#0042')));
  await assertFails(deleteDoc(doc(as('alice'), 'users', 'alice')));
});
