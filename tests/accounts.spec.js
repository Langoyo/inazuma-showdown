import { test, expect } from '@playwright/test';
import { waitForRosterAtModeSelect } from './helpers.js';

// Accounts run against an in-memory stand-in for Firebase
// (window.__accountBackend, see src/account/firebase.js), so these tests need
// no network or Firebase project. `accounts` preloads users by email.
async function withFakeBackend(page, accounts = {}) {
  await page.addInitScript((seed) => {
    const users = {}; // uid → { username, tag, profile }
    const names = {}; // "name#tag" → uid
    const byEmail = {};
    for (const [email, acc] of Object.entries(seed)) {
      const uid = `uid-${email}`;
      byEmail[email] = { uid, password: acc.password };
      if (acc.username) { users[uid] = { username: acc.username, tag: acc.tag, profile: acc.profile, progress: acc.progress, settings: acc.settings }; names[`${acc.username.toLowerCase()}#${acc.tag}`] = uid; }
    }
    let listener = () => {};
    const fail = (code) => Promise.reject(Object.assign(new Error(code), { code }));
    window.__fake = { users, saves: [], progressSaves: [], settingsSaves: [] };
    window.__accountBackend = {
      onAuthChange(cb) { listener = cb; setTimeout(() => cb(null), 0); return () => {}; },
      signInGoogle: () => fail('auth/unauthorized-domain'),
      async signInEmail(email, pw) {
        const u = byEmail[email];
        if (!u || u.password !== pw) return fail('auth/invalid-credential');
        listener({ uid: u.uid, email });
      },
      async signUpEmail(email, pw) {
        if (byEmail[email]) return fail('auth/email-already-in-use');
        if (!pw || pw.length < 6) return fail('auth/weak-password');
        byEmail[email] = { uid: `uid-${email}`, password: pw };
        listener({ uid: byEmail[email].uid, email });
      },
      resetPassword: async () => {},
      async signOut() { listener(null); },
      loadAccount: async (uid) => (users[uid] ? JSON.parse(JSON.stringify(users[uid])) : null),
      async claimUsername(uid, username, tag) {
        if (names[`${username.toLowerCase()}#${tag}`]) return fail('username/taken');
        names[`${username.toLowerCase()}#${tag}`] = uid;
        users[uid] = { ...(users[uid] || {}), username, tag };
        return tag;
      },
      async saveProfile(uid, profile) {
        window.__fake.saves.push(JSON.parse(JSON.stringify(profile)));
        users[uid] = { ...users[uid], profile };
      },
      async saveProgress(uid, progress) {
        window.__fake.progressSaves.push(JSON.parse(JSON.stringify(progress)));
        users[uid] = { ...users[uid], progress };
      },
      async saveSettings(uid, settings) {
        window.__fake.settingsSaves.push({ ...settings });
        users[uid] = { ...users[uid], settings };
      },
    };
  }, accounts);
}

async function openAccount(page) {
  await page.locator('#landing-panel .account-open-btn').click();
  await expect(page.locator('#account-modal')).toBeVisible();
}

async function signUp(page, email = 'new@example.com') {
  await page.fill('#account-email', email);
  await page.fill('#account-password', 'secret123');
  await page.click('#account-signup-btn');
  await expect(page.locator('#account-username')).toBeVisible();
}

test.describe('accounts', () => {
  test('without Firebase set up, accounts say so and you play as a guest with a technique name', async ({ page }) => {
    await page.goto('/');
    await page.waitForFunction(() => document.querySelectorAll('#squad-pick-list .pick-card').length > 0, { timeout: 15000 });
    await openAccount(page);
    await expect(page.locator('#account-modal')).toContainText("Accounts aren't set up on this site");
    await expect(page.locator('#account-google-btn')).toBeHidden();
    const name = await page.locator('#account-guest-name').textContent();
    expect(name).toMatch(/^[A-Z][a-z]+ [A-Z][a-z]+$/);
    // Made from the roster's own technique words, not just the built-in list.
    const fromRoster = await page.evaluate(async (n) => {
      const m = await import('/src/account/guestName.js');
      const w = m.techniqueWords(m.rosterTechniqueNames(window.__scene.rosterAll));
      const [a, b] = n.split(' ');
      return w.first.includes(a) && w.last.includes(b);
    }, name);
    expect(fromRoster).toBe(true);
    await expect(page.locator('#account-guest-tag')).toHaveText(/^#\d{4}$/);

    // 🎲 gives another name; it sticks across a reload.
    let next = name;
    for (let i = 0; i < 5 && next === name; i++) {
      await page.click('#account-reroll-btn');
      next = await page.locator('#account-guest-name').textContent();
    }
    expect(next).not.toBe(name);
    const tag = await page.locator('#account-guest-tag').textContent();
    await page.reload();
    await page.waitForFunction(() => document.querySelectorAll('#squad-pick-list .pick-card').length > 0, { timeout: 15000 });
    expect(await page.evaluate(() => window.__scene._myName())).toBe(`${next}${tag}`);
    expect(await page.locator('#profile-name').inputValue()).toBe(next);
  });

  test('guest names come from supertechnique words, without joining words', async ({ page }) => {
    await page.goto('/');
    const r = await page.evaluate(async () => {
      const m = await import('/src/account/guestName.js');
      const words = m.techniqueWords(['Fire Tornado', 'Hand of the Heavens', 'Majin the Hand', 'Spiral Shot', 'Am-Bush', 'Solo']);
      let seed = 0;
      const rand = () => ((seed = (seed * 9301 + 49297) % 233280) / 233280);
      const names = Array.from({ length: 20 }, () => m.generateGuestName(words, rand));
      return { words, few: m.generateGuestName({ first: ['A'], last: ['B'] }, () => 0), names };
    });
    expect(r.words.first).toEqual(['Fire', 'Hand', 'Majin', 'Spiral']);
    expect(r.words.last).toEqual(['Tornado', 'Heavens', 'Hand', 'Shot']);
    for (const n of r.names) { const [a, b] = n.split(' '); expect(a.toLowerCase()).not.toBe(b.toLowerCase()); }
    expect(r.few).toMatch(/^[A-Z][a-z]+ [A-Z][a-z]+$/); // too few words: the built-in lists
  });

  test('Firebase settings pasted with the snippet around them are cleaned up', async ({ page }) => {
    await page.goto('/');
    const r = await page.evaluate(async () => {
      const { cleanConfigValue: c } = await import('/src/account/firebase.js');
      // Exactly what broke Google sign-in ("Illegal url for new iframe").
      const pasted = 'https://inazuma-showdown.firebaseapp.com",   databaseURL: "https://inazuma-showdown-default-rtdb.europe-west1.firebasedatabase.app';
      return {
        pasted: c(pasted, { host: true }),
        quoted: c('"inazuma-showdown.firebaseapp.com",', { host: true }),
        slash: c(' https://inazuma-showdown.firebaseapp.com/ ', { host: true }),
        key: c('"AIzaSyExample_key-123",'),
        appId: c("'1:123:web:abc'"),
        good: [c('inazuma-showdown.firebaseapp.com', { host: true }), c('inazuma-showdown'), c('AIzaSyExample_key-123')],
        empty: [c(undefined), c('')],
      };
    });
    expect(r.pasted).toBe('inazuma-showdown.firebaseapp.com');
    expect(r.quoted).toBe('inazuma-showdown.firebaseapp.com');
    expect(r.slash).toBe('inazuma-showdown.firebaseapp.com');
    expect(r.key).toBe('AIzaSyExample_key-123');
    expect(r.appId).toBe('1:123:web:abc');
    expect(r.good).toEqual(['inazuma-showdown.firebaseapp.com', 'inazuma-showdown', 'AIzaSyExample_key-123']);
    expect(r.empty).toEqual(['', '']);
  });

  test('a Ko-fi link sits in the footer of the home and mode screens', async ({ page }) => {
    await waitForRosterAtModeSelect(page);
    const links = page.locator('.kofi-footer a');
    await expect(links).toHaveCount(2);
    for (const a of await links.all()) {
      expect(await a.getAttribute('href')).toBe('https://ko-fi.com/srcocotero');
      expect(await a.getAttribute('target')).toBe('_blank');
      expect(await a.getAttribute('rel')).toContain('noopener');
    }
    await expect(page.locator('#mode-select-panel .kofi-footer a')).toBeVisible();
  });

  test('first sign-in: pick a username, keep your guest number, and the browser profile moves into the account', async ({ page }) => {
    await withFakeBackend(page, { 'taken@example.com': { password: 'x', username: 'Mark', tag: 'TAGX' } });
    await page.addInitScript(() => {
      if (!localStorage.getItem('inazuma-clone:guest-tag:v1')) localStorage.setItem('inazuma-clone:guest-tag:v1', '4242');
    });
    await page.goto('/');
    await page.waitForFunction(() => document.querySelectorAll('#squad-pick-list .pick-card').length > 0, { timeout: 15000 });
    // Something worth keeping in the guest profile first.
    await page.evaluate(() => window.__scene._profileRecordMatch(2, 1, []));

    await openAccount(page);
    await signUp(page);
    // A name+number someone already has is refused.
    await page.evaluate(() => { window.__fake.users['uid-x'] = { username: 'Taken', tag: '4242' }; });
    await page.evaluate(() => {
      const b = window.__accountBackend, orig = b.claimUsername;
      b.claimUsername = async (uid, name, tag) => (name === 'Taken' ? Promise.reject(Object.assign(new Error(), { code: 'username/taken' })) : orig(uid, name, tag));
    });
    await page.fill('#account-username', 'Taken');
    await page.click('#account-username-btn');
    await expect(page.locator('#account-msg')).toContainText('try another');
    await page.fill('#account-username', 'no');
    await page.click('#account-username-btn');
    await expect(page.locator('#account-msg')).toContainText('3–16');

    await page.fill('#account-username', 'Raimon_Ace');
    await page.click('#account-username-btn');
    await expect(page.locator('#account-username-label')).toHaveText('Raimon_Ace#4242');
    await expect(page.locator('#landing-panel .account-open-btn')).toHaveText('👤 Raimon_Ace#4242');
    const saved = await page.evaluate(() => window.__fake.saves.at(-1));
    expect(saved.playerName).toBe('Raimon_Ace');
    expect(saved.record.played).toBe(1);
    expect(saved.record.won).toBe(1);
    expect(await page.evaluate(() => window.__scene._myName())).toBe('Raimon_Ace#4242');
    // The profile's name field is the username now, changed from the account only.
    expect(await page.locator('#profile-name').inputValue()).toBe('Raimon_Ace');
    expect(await page.locator('#profile-name').getAttribute('readonly')).not.toBeNull();
  });

  test("signing in brings the account's profile, saving goes to it, and signing out is a guest again", async ({ page }) => {
    const profile = { format: 'inazuma-profile', version: 1, playerName: 'Mark', squads: [], record: { played: 7, won: 5, drawn: 1, lost: 1, goalsFor: 12, goalsAgainst: 4 } };
    await withFakeBackend(page, { 'mark@example.com': { password: 'secret123', username: 'Mark', tag: '0007', profile } });
    await page.goto('/');
    await page.waitForFunction(() => document.querySelectorAll('#squad-pick-list .pick-card').length > 0, { timeout: 15000 });
    const guest = await page.evaluate(() => window.__scene._myName());

    await openAccount(page);
    await page.fill('#account-email', 'mark@example.com');
    await page.fill('#account-password', 'wrong');
    await page.click('#account-signin-btn');
    await expect(page.locator('#account-msg')).toContainText('Wrong email or password');
    await page.fill('#account-password', 'secret123');
    await page.click('#account-signin-btn');
    await expect(page.locator('#account-username-label')).toHaveText('Mark#0007');
    await expect(page.locator('#profile-record')).toContainText('7 played');

    // Google on an address Firebase doesn't know (previews) explains itself.
    await page.click('#account-signout-btn');
    await page.click('#account-google-btn');
    await expect(page.locator('#account-msg')).toContainText('use email instead');
    await page.fill('#account-email', 'mark@example.com');
    await page.fill('#account-password', 'secret123');
    await page.click('#account-signin-btn');
    await expect(page.locator('#account-username-label')).toHaveText('Mark#0007');
    await page.click('#account-close');

    // Saving a squad writes to the account.
    await page.evaluate(() => { window.__fake.saves.length = 0; });
    await page.click('#landing-play-btn');
    await page.click('#mode-solo-btn');
    await page.click('#pitch-randomize-btn');
    await page.evaluate(() => { document.getElementById('profile-section').open = true; });
    await page.click('#profile-save-current-btn');
    const saved = await page.evaluate(() => window.__fake.saves.at(-1));
    expect(saved.squads.length).toBe(1);
    expect(saved.record.played).toBe(7);

    // Signed out: back to the guest name; nothing more goes to the account.
    await page.evaluate(() => window.__scene.account.open());
    await page.click('#account-signout-btn');
    await expect(page.locator('#account-guest-name')).toBeVisible();
    expect(await page.evaluate(() => window.__scene._myName())).toBe(guest);
    const before = await page.evaluate(() => window.__fake.saves.length);
    await page.evaluate(() => window.__scene._profileRecordMatch(1, 0, []));
    expect(await page.evaluate(() => window.__fake.saves.length)).toBe(before);
  });
  test('tournament and story progress go to the account, and the newer copy wins on sign-in', async ({ page }) => {
    // The account holds a story run saved "later" than anything in this browser.
    const cloudStory = { runId: 'ie1', step: 3, results: [], aiLevel: 'hard' };
    await withFakeBackend(page, { 'mark@example.com': { password: 'secret123', username: 'Mark', tag: '0007',
      profile: { format: 'inazuma-profile', version: 1, playerName: 'Mark', squads: [], record: {} },
      progress: { tournament: null, story: JSON.stringify(cloudStory), savedAt: Date.now() + 60000 } } });
    await page.goto('/');
    await page.waitForFunction(() => document.querySelectorAll('#squad-pick-list .pick-card').length > 0, { timeout: 15000 });
    // Something older already in this browser.
    await page.evaluate(async () => {
      const { saveStory } = await import('/src/data/story.js');
      saveStory({ runId: 'ie2', step: 1, results: [], aiLevel: 'easy' });
    });
    expect(await page.evaluate(() => window.__fake.progressSaves.length)).toBe(0); // guests keep it local

    await openAccount(page);
    await page.fill('#account-email', 'mark@example.com');
    await page.fill('#account-password', 'secret123');
    await page.click('#account-signin-btn');
    await expect(page.locator('#account-username-label')).toHaveText('Mark#0007');
    const r = await page.evaluate(async () => {
      const { loadStory } = await import('/src/data/story.js');
      return { local: loadStory(), scene: window.__scene.activeStory };
    });
    expect(r.local).toEqual(cloudStory);
    expect(r.scene).toEqual(cloudStory);

    // From now on every save goes up too — a tournament, then clearing the story.
    await page.evaluate(async () => {
      const { saveTournament } = await import('/src/data/tournament.js');
      const { clearStory } = await import('/src/data/story.js');
      saveTournament({ type: 'knockout', entrants: ['me', 'Raimon'], rounds: [[{ a: 'me', b: 'Raimon' }]] });
      clearStory();
    });
    const last = await page.evaluate(() => window.__fake.progressSaves.at(-1));
    expect(JSON.parse(last.tournament).rounds[0][0].b).toBe('Raimon'); // nested arrays survive as JSON text
    expect(last.story).toBeNull();
    expect(last.savedAt).toBeGreaterThan(0);
  });

  test("this browser's newer progress is uploaded on sign-in, and the language goes with it", async ({ page }) => {
    await withFakeBackend(page, { 'mark@example.com': { password: 'secret123', username: 'Mark', tag: '0007',
      profile: { format: 'inazuma-profile', version: 1, playerName: 'Mark', squads: [], record: {} },
      progress: { tournament: null, story: null, savedAt: 1 } } });
    await page.goto('/');
    await page.waitForFunction(() => document.querySelectorAll('#squad-pick-list .pick-card').length > 0, { timeout: 15000 });
    await page.evaluate(async () => {
      const { saveTournament } = await import('/src/data/tournament.js');
      saveTournament({ type: 'league', entrants: ['me', 'Zeus'], fixtures: [] });
    });
    await openAccount(page);
    await page.fill('#account-email', 'mark@example.com');
    await page.fill('#account-password', 'secret123');
    await page.click('#account-signin-btn');
    await expect(page.locator('#account-username-label')).toHaveText('Mark#0007');
    const r = await page.evaluate(() => ({ progress: window.__fake.progressSaves.at(-1), settings: window.__fake.settingsSaves.at(-1) }));
    expect(JSON.parse(r.progress.tournament).entrants).toEqual(['me', 'Zeus']);
    expect(r.settings).toEqual({ lang: 'en' }); // the account had none: it takes this browser's
  });

  test("the account's language is applied on sign-in", async ({ page }) => {
    await withFakeBackend(page, { 'mark@example.com': { password: 'secret123', username: 'Mark', tag: '0007',
      profile: { format: 'inazuma-profile', version: 1, playerName: 'Mark', squads: [], record: {} }, settings: { lang: 'pt' } } });
    await page.goto('/');
    await page.waitForFunction(() => document.querySelectorAll('#squad-pick-list .pick-card').length > 0, { timeout: 15000 });
    await openAccount(page);
    await page.fill('#account-email', 'mark@example.com');
    await page.fill('#account-password', 'secret123');
    // On the home screen the new language is applied with a reload.
    await Promise.all([page.waitForEvent('load'), page.click('#account-signin-btn')]);
    await expect(page.locator('#landing-play-btn')).toHaveText('▶ Jogar');
  });
});
