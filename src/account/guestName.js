// Names for players without an account, made from the words of the game's
// own supertechniques: the first word of one technique and the last word of
// another ("Crazy" + "Tornado", "Atomic" + "Fang"). Pure and seedable (pass
// your own `rand`), so it can be tested.

const SKIP = new Set(['the', 'of', 'a', 'an', 'and', 'to', 'in', 'on', 'at', 'for', 'with', 'de', 'la', 'le', 'du', 'x']);

// Used until the roster has loaded, or if it never does.
const FALLBACK_FIRST = ['Crazy', 'Fire', 'Atomic', 'Thunder', 'Raging', 'Golden', 'Shadow', 'Spiral', 'Galaxy', 'Phoenix', 'Eternal', 'Mega', 'Blazing', 'Frozen'];
const FALLBACK_LAST = ['Tornado', 'Fang', 'Hand', 'Blizzard', 'Wall', 'Storm', 'Dragon', 'Strike', 'Bomber', 'Flare', 'Sword', 'Typhoon', 'Comet', 'Shield'];

/** A word fit for a name: letters only, 3–10 long, not a joining word. */
const usable = (w) => /^[A-Za-z]{3,10}$/.test(w) && !SKIP.has(w.toLowerCase());
const cap = (w) => w[0].toUpperCase() + w.slice(1).toLowerCase();

/** First words and last words of every multi-word technique name, each list
 *  without repeats. */
export function techniqueWords(names) {
  const first = new Set(), last = new Set();
  for (const name of names) {
    if (typeof name !== 'string') continue;
    const words = name.trim().split(/\s+/);
    if (words.length < 2) continue;
    if (usable(words[0])) first.add(cap(words[0]));
    if (usable(words[words.length - 1])) last.add(cap(words[words.length - 1]));
  }
  return { first: [...first], last: [...last] };
}

/** Every technique name a roster carries (its four categories plus extras). */
export function rosterTechniqueNames(roster) {
  const out = [];
  for (const p of roster || []) {
    for (const t of Object.values(p?.techniques || {})) if (t?.name) out.push(t.name);
    for (const t of p?.techniquesExtra || []) out.push(typeof t === 'string' ? t : t?.name);
  }
  return out;
}

/** "First Last", two different words. Falls back to the built-in lists when
 *  the roster gave too few words. */
export function generateGuestName(words, rand = Math.random) {
  const first = words?.first?.length >= 5 ? words.first : FALLBACK_FIRST;
  const last = words?.last?.length >= 5 ? words.last : FALLBACK_LAST;
  const pick = (list) => list[Math.floor(rand() * list.length) % list.length];
  let a = pick(first), b = pick(last);
  for (let i = 0; i < 10 && a.toLowerCase() === b.toLowerCase(); i++) b = pick(last);
  return `${a} ${b}`;
}
