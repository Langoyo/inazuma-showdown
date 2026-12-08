// Interface translations. English is the source: every string in the code
// and in index.html is written in English, and that English text is the key
// into the other languages' dictionaries (gettext style), so a string with
// no translation yet simply shows in English. Player, team and
// supertechnique names are never translated.
//
//   t('Saved "{name}"', { name })   →  'Guardado "{name}"' with {name} filled in
//
// The static page (index.html) is translated once at start-up by
// translateStatic(), which walks its text and a few attributes. Changing the
// language reloads the page, so nothing has to be re-rendered live.
import es from './es.js';
import fr from './fr.js';
import de from './de.js';
import pt from './pt.js';

export const LANGUAGES = { en: 'English', es: 'Español', fr: 'Français', de: 'Deutsch', pt: 'Português' };
const DICTS = { en: {}, es, fr, de, pt };
const LANG_KEY = 'inazuma-clone:lang:v1';

const stored = () => { try { return localStorage.getItem(LANG_KEY); } catch { return null; } };

/** The browser's preferred language, if it's one we have (else English). */
export function detectLanguage() {
  const prefs = typeof navigator !== 'undefined' ? (navigator.languages?.length ? navigator.languages : [navigator.language]) : [];
  for (const l of prefs) {
    const base = String(l || '').toLowerCase().split('-')[0];
    if (LANGUAGES[base]) return base;
  }
  return 'en';
}

let current = LANGUAGES[stored()] ? stored() : detectLanguage();
let dict = DICTS[current];

export const getLanguage = () => current;

/** Remembers the language; true if it changed (the caller reloads). */
export function setLanguage(lang) {
  if (!LANGUAGES[lang]) return false;
  try { localStorage.setItem(LANG_KEY, lang); } catch { /* lives for this visit */ }
  if (lang === current) return false;
  current = lang; dict = DICTS[lang];
  return true;
}

/** The text in the current language, with {placeholders} filled in. */
export function t(text, vars) {
  let s = dict[text] ?? text;
  if (vars) s = s.replace(/\{(\w+)\}/g, (m, k) => (k in vars ? String(vars[k]) : m));
  return s;
}

const ATTRS = ['placeholder', 'title', 'aria-label', 'data-info-title', 'data-info-body'];
const SKIP_TAGS = new Set(['SCRIPT', 'STYLE', 'CANVAS', 'SVG', 'svg', 'NOSCRIPT']);

/** Translates the page's static text and attributes, keeping each text's
 *  surrounding whitespace. Elements marked data-no-i18n are left alone. */
export function translateStatic(root = document.body) {
  if (current === 'en' || !root) return;
  const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT, {
    acceptNode(n) {
      for (let el = n.parentElement; el && el !== root.parentElement; el = el.parentElement) {
        if (SKIP_TAGS.has(el.tagName) || el.hasAttribute?.('data-no-i18n')) return NodeFilter.FILTER_REJECT;
      }
      return /[A-Za-z]/.test(n.nodeValue) ? NodeFilter.FILTER_ACCEPT : NodeFilter.FILTER_REJECT;
    },
  });
  const nodes = [];
  while (walker.nextNode()) nodes.push(walker.currentNode);
  for (const n of nodes) {
    const m = n.nodeValue.match(/^(\s*)([\s\S]*?)(\s*)$/);
    const key = m[2].replace(/\s+/g, ' ');
    if (dict[key] != null) n.nodeValue = m[1] + dict[key] + m[3];
  }
  root.querySelectorAll('*').forEach((el) => {
    for (const a of ATTRS) {
      const v = el.getAttribute(a);
      if (v && dict[v.replace(/\s+/g, ' ').trim()] != null) el.setAttribute(a, dict[v.replace(/\s+/g, ' ').trim()]);
    }
  });
  document.documentElement.lang = current;
}
