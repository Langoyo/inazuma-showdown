import { chromium } from '@playwright/test';
import fs from 'node:fs';
const S = process.argv[2], lang = process.argv[3] || 'es';
const b = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium' });
const p = await b.newPage({ viewport: { width: 390, height: 800 }, locale: lang });
p.on('pageerror', (e) => console.log('pageerror', e.message));
await p.goto('http://localhost:5174/');
await p.waitForFunction(() => document.querySelectorAll('#squad-pick-list .pick-card').length > 0, null, { timeout: 30000 });
const english = async (where) => {
  const found = await p.evaluate(async () => {
    const { default: es } = await import('/src/i18n/es.js');
    const out = new Set();
    const w = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
    while (w.nextNode()) {
      const n = w.currentNode, el = n.parentElement;
      if (!el || el.closest('[data-no-i18n]') || !el.offsetParent && getComputedStyle(el).position !== 'fixed') continue;
      const k = n.nodeValue.replace(/\s+/g, ' ').trim();
      if (k && es[k] != null && es[k] !== k) out.add(k);
    }
    return [...out];
  });
  console.log(where, 'still English:', JSON.stringify(found));
};
await english('landing'); await p.screenshot({ path: `${S}/i18n-landing.png` });
await p.click('#landing-play-btn'); await p.click('#mode-multi-btn');
await english('mode'); await p.screenshot({ path: `${S}/i18n-mode.png`, fullPage: true });
await p.click('#mode-solo-btn');
await p.click('#pitch-randomize-btn');
await english('editor'); await p.screenshot({ path: `${S}/i18n-editor.png` });
await p.click('#confirm-squad-btn');
await p.waitForFunction(() => window.__scene?.matchStarted, null, { timeout: 10000 });
await p.waitForTimeout(800);
await english('match'); await p.screenshot({ path: `${S}/i18n-match.png` });
await p.evaluate(() => { const s = window.__scene; s._startConfront('duel', 'B', 'A', s.time.now); });
await p.waitForTimeout(300);
await english('duel'); await p.screenshot({ path: `${S}/i18n-duel.png` });
await b.close();
