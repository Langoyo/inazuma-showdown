import { test, expect } from '@playwright/test';

const toLanding = async (page) => {
  await page.goto('/');
  await page.waitForFunction(() => document.querySelectorAll('#squad-pick-list .pick-card').length > 0, { timeout: 15000 });
};

test.describe('languages', () => {
  test('a Spanish browser gets the interface in Spanish; names stay as they are', async ({ browser }) => {
    const ctx = await browser.newContext({ locale: 'es-ES' });
    const page = await ctx.newPage();
    await toLanding(page);
    await expect(page.locator('#landing-play-btn')).toHaveText('▶ Jugar');
    await expect(page.locator('#lang-select')).toHaveValue('es');
    await expect(page.locator('html')).toHaveAttribute('lang', 'es');
    await page.click('#landing-play-btn');
    await expect(page.locator('#mode-select-panel h2')).toHaveText('¿Cómo quieres jugar?');
    await page.click('#mode-solo-btn');
    await page.click('#pitch-randomize-btn');
    await expect(page.locator('#confirm-squad-btn')).toHaveText('Confirmar equipo (11/11)');
    // Player names on the cards are untouched.
    const name = await page.evaluate(() => window.__scene.rosterAll[0].name);
    expect(name).toBe('Mark Evans');
    await ctx.close();
  });

  test('an unsupported browser language falls back to English', async ({ browser }) => {
    const ctx = await browser.newContext({ locale: 'ja-JP' });
    const page = await ctx.newPage();
    await toLanding(page);
    await expect(page.locator('#landing-play-btn')).toHaveText('▶ Play');
    await expect(page.locator('#lang-select')).toHaveValue('en');
    await ctx.close();
  });

  test('the 🌐 selector switches language, and it sticks', async ({ page }) => {
    await toLanding(page);
    await expect(page.locator('#lang-select option')).toHaveText(['English', 'Español', 'Français', 'Deutsch', 'Português']);
    await Promise.all([page.waitForEvent('load'), page.selectOption('#lang-select', 'de')]);
    await page.waitForFunction(() => document.querySelectorAll('#squad-pick-list .pick-card').length > 0, { timeout: 15000 });
    await expect(page.locator('#landing-play-btn')).toHaveText('▶ Spielen');
    await page.reload();
    await expect(page.locator('#landing-play-btn')).toHaveText('▶ Spielen');
    await expect(page.locator('#lang-select')).toHaveValue('de');
  });

  test('every language has every string, with the same {placeholders}', async ({ page }) => {
    await page.goto('/');
    const r = await page.evaluate(async () => {
      const dicts = {};
      for (const l of ['es', 'fr', 'de', 'pt']) dicts[l] = (await import(`/src/i18n/${l}.js`)).default;
      const keys = Object.keys(dicts.es), problems = [];
      const ph = (s) => (s.match(/\{\w+\}/g) || []).sort().join();
      for (const [l, d] of Object.entries(dicts)) {
        if (Object.keys(d).length !== keys.length) problems.push(`${l}: ${Object.keys(d).length} vs ${keys.length} keys`);
        for (const k of keys) {
          if (!(k in d)) problems.push(`${l} missing ${k}`);
          else if (ph(d[k]) !== ph(k)) problems.push(`${l} placeholders differ: ${k}`);
        }
      }
      const { t } = await import('/src/i18n/index.js');
      return { problems, count: keys.length, fallback: t('Something no dictionary has, {x}', { x: 1 }) };
    });
    expect(r.problems).toEqual([]);
    expect(r.count).toBeGreaterThan(300);
    expect(r.fallback).toBe('Something no dictionary has, 1');
  });

  test('match banners travel as templates, so each screen shows its own language', async ({ browser }) => {
    const ctx = await browser.newContext({ locale: 'fr-FR' });
    const page = await ctx.newPage();
    await toLanding(page);
    const r = await page.evaluate(() => {
      const s = window.__scene;
      return {
        goal: s._resultText(['⚽ GOAL! {name} scores! ({a} - {b})', { name: 'Axel Blaze', a: 1, b: 0 }]),
        moves: s._resultText(['{a}: {at_t} · {d}: {dt_t}', { a: 'Axel', at_t: 'Normal', d: 'Mark', dt_t: 'God Hand' }]),
        plain: s._resultText('Half time'),
        mvp: s._mvpLine({ counts: { goals: 2, saves: 1, duelsWon: 0, blocks: 0 } }),
      };
    });
    expect(r.goal).toBe('⚽ BUT ! Axel Blaze marque ! (1 - 0)');
    expect(r.moves).toBe('Axel : Normal · Mark : God Hand'); // technique names stay
    expect(r.plain).toBe('Mi-temps');
    expect(r.mvp).toBe('2 buts · 1 arrêt');
    await ctx.close();
  });
});
