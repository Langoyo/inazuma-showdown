// Tournament and story progress as one bundle, so a signed-in player's runs
// can live in their account (src/account/account.js) as well as in this
// browser. tournament.js and story.js keep their own localStorage keys and
// call markProgressChanged() after every save or clear; this module stamps
// when that happened, so of two copies (this browser's and the account's)
// the newer one wins.

const TOURNAMENT_KEY = 'inazuma-clone:tournament:v1';
const STORY_KEY = 'inazuma-clone:story:v1';
const SAVED_AT_KEY = 'inazuma-clone:progress-saved-at:v1';
export const PROGRESS_EVENT = 'inazuma:progress-changed';

const get = (k) => { try { return localStorage.getItem(k); } catch { return null; } };
const put = (k, v) => {
  try { if (v == null) localStorage.removeItem(k); else localStorage.setItem(k, v); } catch { /* storage unavailable */ }
};

/** Called by tournament.js / story.js after they write their key. */
export function markProgressChanged() {
  put(SAVED_AT_KEY, String(Date.now()));
  if (typeof window !== 'undefined') window.dispatchEvent(new CustomEvent(PROGRESS_EVENT));
}

/** This browser's progress: each run as its saved JSON text (or null), and
 *  when it last changed (0 = never). */
export function readProgress() {
  return { tournament: get(TOURNAMENT_KEY), story: get(STORY_KEY), savedAt: Number(get(SAVED_AT_KEY)) || 0 };
}

/** Puts another copy's progress into this browser (no change event: it
 *  came from the account, it doesn't need to go back up). */
export function writeProgress(p) {
  const text = (v) => (typeof v === 'string' && v.length < 500000 ? v : null);
  put(TOURNAMENT_KEY, text(p?.tournament));
  put(STORY_KEY, text(p?.story));
  put(SAVED_AT_KEY, String(Number(p?.savedAt) || Date.now()));
}
