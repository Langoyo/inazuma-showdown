// The player's identity and the account panel (#account-modal).
//
// - Everyone is "Name#1234", Discord style: the number tells apart two
//   players who picked the same name, and it's what a rival types (with the
//   name) to play you.
// - Guests (no account, or accounts not set up on this site) get a name made
//   from supertechnique words (guestName.js) and a random tag, kept in this
//   browser.
// - Signed in, the name is their username and their profile (squads,
//   record, trophies) lives in their account (firebase.js). The browser's
//   copy is still the one the game reads and writes; every write is also
//   sent to the account. On sign-in the account's profile replaces the
//   browser's, or, on the very first sign-in, the browser's is uploaded.
// - Tournament and story progress (src/data/progress.js) and settings (the
//   language) go to the account the same way. For progress, of the
//   browser's copy and the account's, the newer one wins.
import { getAccountBackend, accountErrorMessage, USERNAME_RE } from './firebase.js';
import { generateGuestName } from './guestName.js';
import { t as tr, getLanguage } from '../i18n/index.js';
import { PROGRESS_EVENT, readProgress, writeProgress } from '../data/progress.js';

const GUEST_KEY = 'inazuma-clone:guest-name:v1';
const GUEST_TAG_KEY = 'inazuma-clone:guest-tag:v1';

/** A random four-digit tag, "0000"–"9999". */
export const randomTag = () => String(Math.floor(Math.random() * 10000)).padStart(4, '0');
const FLUSH_TIMEOUT_MS = 1500;

const $ = (id) => document.getElementById(id);
const store = {
  get: (k) => { try { return localStorage.getItem(k); } catch { return null; } },
  set: (k, v) => { try { localStorage.setItem(k, v); } catch { /* storage blocked: lives for this visit */ } },
};

export class AccountController {
  /**
   * @param {object} hooks
   * @param {() => object} hooks.readProfile    the browser's profile
   * @param {(p: object) => void} hooks.replaceProfile  overwrite it (without sending it back up)
   * @param {(raw: any) => object} hooks.cleanProfile
   * @param {() => void} hooks.onIdentity       name or sign-in state changed
   * @param {() => void} [hooks.onProgressReplaced]  the account's tournament/story progress was loaded
   * @param {(s: object) => void} [hooks.applySettings]  the account's settings were loaded
   */
  constructor(hooks) {
    this.hooks = hooks;
    this.state = 'loading'; // loading | unavailable | signedOut | needsUsername | signedIn
    this.user = null;
    this.username = null;
    this.tag = null;
    this.words = null;
    this.backend = null;
    this.pending = new Set();
    this._bindUi();
    if (typeof window !== 'undefined') {
      window.addEventListener(PROGRESS_EVENT, () => { if (this.isSignedIn()) this._uploadProgress(); });
    }
    this._render();
    this.ready = this._init();
  }

  async _init() {
    this.backend = await getAccountBackend();
    if (!this.backend) { this._setState('unavailable'); return; }
    this.backend.onAuthChange((user) => this._onUser(user));
  }

  // ---- identity ----------------------------------------------------------
  /** Supertechnique words from the roster, for nicer guest names. A name
   *  made from the built-in words before they arrived (a first visit, this
   *  very page load) is swapped for a real one. */
  setWords(words) {
    this.words = words;
    if (this._provisionalGuest) {
      this._provisionalGuest = false;
      this.setGuestName(generateGuestName(words));
    }
  }

  isSignedIn() { return this.state === 'signedIn'; }

  /** The name other players see: the username, or this browser's guest name. */
  name() { return this.isSignedIn() ? this.username : this.guestName(); }

  /** "Name#1234": the name plus the tag that tells same-named players apart. */
  handle() { return `${this.name()}#${this.isSignedIn() ? this.tag : this.guestTag()}`; }

  guestTag() {
    let t = store.get(GUEST_TAG_KEY);
    if (!/^\d{4}$/.test(t || '')) { t = randomTag(); store.set(GUEST_TAG_KEY, t); }
    return t;
  }

  guestName() {
    let n = store.get(GUEST_KEY);
    if (!n) {
      // Someone who typed a name into the old profile field keeps it.
      n = this.hooks.readProfile().playerName;
      if (!n) { n = generateGuestName(this.words); this._provisionalGuest = !this.words; }
      store.set(GUEST_KEY, n);
    }
    return n;
  }

  setGuestName(name) {
    const n = String(name || '').trim().replace(/\s+/g, ' ').slice(0, 24);
    if (!n) return;
    this._provisionalGuest = false;
    store.set(GUEST_KEY, n);
    if (!this.isSignedIn()) this._setPlayerName(n);
    this.hooks.onIdentity();
    this._render();
  }

  rerollGuest() { this.setGuestName(generateGuestName(this.words)); }

  _setPlayerName(n) {
    const p = this.hooks.readProfile();
    if (p.playerName === n) return;
    p.playerName = n;
    this.hooks.replaceProfile(p);
  }

  // ---- profile sync ------------------------------------------------------
  /** Called after every write to the browser's profile. */
  profileChanged(profile) {
    if (!this.isSignedIn()) return;
    this._upload(profile);
  }

  _upload(profile) {
    return this._track(this.backend.saveProfile(this.user.uid, profile), 'the profile');
  }

  _uploadProgress() {
    const p = readProgress();
    return this._track(this.backend.saveProgress?.(this.user.uid, p), 'tournament/story progress');
  }

  /** Called when a setting (the language) changes. */
  settingsChanged(settings) {
    if (!this.isSignedIn()) return;
    this._track(this.backend.saveSettings?.(this.user.uid, settings), 'settings');
  }

  /** Keeps a save in flight until it settles, so flush() can wait for it. */
  _track(promise, what) {
    const p = Promise.resolve(promise).catch((err) => console.warn(`[account] could not save ${what}:`, err));
    this.pending.add(p);
    p.finally(() => this.pending.delete(p));
    return p;
  }

  /** Waits (briefly) for the saves in flight, e.g. before the reload that ends a match. */
  flush() {
    return Promise.race([Promise.all([...this.pending]), new Promise((r) => setTimeout(r, FLUSH_TIMEOUT_MS))]);
  }

  /** Brings the newer of the two progress copies to both sides. */
  _syncProgress(cloud) {
    const local = readProgress();
    const cloudAt = Number(cloud?.savedAt) || 0;
    if (cloud && cloudAt > local.savedAt) {
      writeProgress(cloud);
      this.hooks.onProgressReplaced?.();
    } else if (local.savedAt > cloudAt) {
      this._uploadProgress();
    }
  }

  async _onUser(user) {
    this.user = user;
    if (!user) {
      this.username = null;
      this.tag = null;
      this._setPlayerName(this.guestName());
      this._setState('signedOut');
      this.hooks.onIdentity();
      return;
    }
    this._setState('loading');
    try {
      const acc = await this.backend.loadAccount(user.uid);
      if (!acc?.username) {
        this._setState('needsUsername');
        $('account-username').value = this.guestName().replace(/[^A-Za-z0-9_]/g, '').slice(0, 16);
        return;
      }
      this._adopt(acc);
    } catch (err) {
      this._message(accountErrorMessage(err), true);
      this._setState('signedOut');
    }
  }

  /** Signed in with a username: bring their profile into this browser. */
  _adopt(acc) {
    this.username = acc.username;
    this.tag = /^\d{4}$/.test(acc.tag || '') ? acc.tag : '0000';
    if (acc.profile) {
      this.hooks.replaceProfile({ ...this.hooks.cleanProfile(acc.profile), playerName: acc.username });
      this._message(tr('Welcome back, {name}.',{name:acc.username}));
    } else {
      const p = { ...this.hooks.readProfile(), playerName: acc.username };
      this.hooks.replaceProfile(p);
      this.state = 'signedIn';
      this._upload(p);
      this._message(tr('Your profile is now saved to your account, {name}.',{name:acc.username}));
    }
    this._setState('signedIn');
    this._syncProgress(acc.progress);
    // The account's language wins; an account without one takes this browser's.
    if (acc.settings?.lang) this.hooks.applySettings?.(acc.settings);
    else this.settingsChanged({ lang: getLanguage() });
    this.hooks.onIdentity();
  }

  // ---- panel -------------------------------------------------------------
  open() { $('account-modal').style.display = 'flex'; this._render(); }
  close() { $('account-modal').style.display = 'none'; }

  _setState(s) { this.state = s; this._render(); }

  _message(text, isError = false) {
    const el = $('account-msg');
    el.textContent = text || '';
    el.classList.toggle('is-error', isError);
  }

  _render() {
    document.querySelectorAll('#account-modal [data-when]').forEach((el) => {
      el.style.display = el.dataset.when.split(' ').includes(this.state) ? '' : 'none';
    });
    $('account-guest-name').textContent = this.guestName();
    $('account-username-label').textContent = this.isSignedIn() ? this.handle() : '';
    $('account-guest-tag').textContent = `#${this.guestTag()}`;
    $('account-email-label').textContent = this.user?.email || '';
    const label = this.isSignedIn() ? `👤 ${this.handle()}` : tr('👤 Guest');
    document.querySelectorAll('.account-open-btn').forEach((b) => { b.textContent = label; });
  }

  /** Runs an account action with the panel's buttons disabled and any error shown. */
  async _run(fn) {
    const btns = document.querySelectorAll('#account-modal button');
    btns.forEach((b) => { b.disabled = true; });
    this._message('');
    try { await fn(); }
    catch (err) { this._message(accountErrorMessage(err), true); }
    finally { btns.forEach((b) => { b.disabled = false; }); }
  }

  _bindUi() {
    const creds = () => [$('account-email').value.trim(), $('account-password').value];
    document.querySelectorAll('.account-open-btn').forEach((b) => b.addEventListener('click', () => this.open()));
    $('account-close').addEventListener('click', () => this.close());
    $('account-modal').addEventListener('click', (e) => { if (e.target.id === 'account-modal') this.close(); });
    $('account-reroll-btn').addEventListener('click', () => this.rerollGuest());
    $('account-google-btn').addEventListener('click', () => this._run(() => this.backend.signInGoogle()));
    $('account-signin-btn').addEventListener('click', () => this._run(() => this.backend.signInEmail(...creds())));
    $('account-signup-btn').addEventListener('click', () => this._run(() => this.backend.signUpEmail(...creds())));
    $('account-reset-btn').addEventListener('click', () => this._run(async () => {
      const [email] = creds();
      if (!email) throw Object.assign(new Error('Type your email first, then press "Forgot password?".'), { code: '' });
      await this.backend.resetPassword(email);
      this._message(tr("If there's an account for {email}, a reset link is on its way.",{email}));
    }));
    $('account-username-btn').addEventListener('click', () => this._run(async () => {
      const name = $('account-username').value.trim();
      if (!USERNAME_RE.test(name)) throw { code: 'username/invalid' };
      // Keep the guest's tag if that name+tag is free, so rivals who already
      // know you don't have to learn a new number.
      const tag = await this.backend.claimUsername(this.user.uid, name, this.guestTag());
      this._adopt(await this.backend.loadAccount(this.user.uid) || { username: name, tag });
    }));
    const signOut = () => this._run(() => this.backend.signOut());
    $('account-signout-btn').addEventListener('click', signOut);
    $('account-username-signout-btn').addEventListener('click', signOut);
  }
}
