import { test, expect } from '@playwright/test';
import { waitForRosterLoaded } from './helpers.js';

async function pickTeam(page, query) {
  await page.click('#teams-tab-btn');
  await page.fill('#teams-search', query);
  await page.locator('.team-tile').first().click();
}
const start = async (page) => {
  await page.click('#confirm-squad-btn');
  await page.waitForFunction(() => window.__scene?.matchStarted === true, { timeout: 10000 });
};

test.describe('fields', () => {
  test('the Field menu lists every pitch, classic first and picked by default', async ({ page }) => {
    await waitForRosterLoaded(page);
    const opts = await page.locator('#field-select option').evaluateAll((os) => os.map((o) => o.value));
    expect(opts).toEqual(['classic', 'raimon', 'royal', 'zeus', 'shopping', 'genesis', 'fuji', 'umbrella',
      ...['mv02', 'mv08', 'mv09', 'mv10', 'mv11', 'mv12', 'mv13', 'mv14', 'mv06', 'mv60', 'mv81', 'mv85', 'mv89'].map((m) => `ds-${m}`),
      ...['mv15', 'mv16', 'mv17', 'mv18', 'mv19', 'mv20', 'mv22', 'mv23', 'mv25', 'mv26', 'mv27', 'mv28', 'mv70',
        'mv43', 'mv44', 'mv45', 'mv46', 'mv47', 'mv48'].map((m) => `ds2-${m}`),
      ...['mv03', 'mv07', 'mv83', 'mv84'].map((m) => `ds3-${m}`)]);
    await expect(page.locator('#field-select')).toHaveValue('classic');
  });

  test('a stadium field loads its image, keeps the game\'s goals and judges fouls by its painted box', async ({ page }) => {
    await waitForRosterLoaded(page);
    await pickTeam(page, 'raimon');
    await page.selectOption('#field-select', 'raimon');
    await start(page);
    await page.waitForFunction(() => window.__scene.fieldReady === true, { timeout: 10000 });
    const r = await page.evaluate(() => {
      const s = window.__scene, img = s.pitchImage;
      const src = s.textures.get('px-field-raimon').getSourceImage();
      const g = src.getContext('2d');
      // The middle of the top goal's back bar (art px): white, drawn by the game.
      // (Past the 80 art px of surround on every side.)
      const W = src.width, top = 80 + Math.round(170 / 2), gd = Math.round(55 / 2);
      const d = g.getImageData(Math.round(W / 2), top - gd, 1, 1).data;
      return { field: s.fieldId, key: img.texture.key, w: src.width, h: src.height, back: [d[0], d[1], d[2]], paW: s.PA_W, paH: s.PA_H, x: img.x, y: img.y };
    });
    expect(r.field).toBe('raimon');
    expect(r.key).toBe('px-field-raimon');
    expect([r.w, r.h]).toEqual([640, 1090]);
    expect(Math.min(...r.back)).toBeGreaterThan(240);
    expect(r.paW).toBeCloseTo(960 * 0.589, 0);
    expect(r.paH).toBeCloseTo(1520 * 0.155, 0);
    expect([r.x, r.y]).toEqual([-160, -330]);
  });

  test('a pitch drawn from the 2D maps is ready at once and keeps the game\'s own box', async ({ page }) => {
    await waitForRosterLoaded(page);
    await pickTeam(page, 'raimon');
    await page.selectOption('#field-select', 'genesis');
    await start(page);
    const r = await page.evaluate(() => {
      const s = window.__scene, src = s.textures.get('px-field-genesis').getSourceImage();
      const d = src.getContext('2d').getImageData(100, 460, 1, 1).data;
      return { ready: s.fieldReady, key: s.pitchImage.texture.key, px: [d[0], d[1], d[2]], paW: s.PA_W, paH: s.PA_H };
    });
    expect(r.ready).toBe(true);
    expect(r.key).toBe('px-field-genesis');
    expect(r.px[2]).toBeGreaterThan(r.px[0] + 60); // blue
    expect(r.paW).toBe(480);
    expect(r.paH).toBeCloseTo(1520 * 0.12, 5);
  });

  test('the pick is remembered in this browser and travels in the squad; the host\'s (side A) is the one played', async ({ page }) => {
    await waitForRosterLoaded(page);
    await page.selectOption('#field-select', 'fuji');
    await page.reload();
    await waitForRosterLoaded(page);
    await expect(page.locator('#field-select')).toHaveValue('fuji');
    await pickTeam(page, 'raimon');
    const r = await page.evaluate(() => {
      const s = window.__scene;
      const a = { starterIds: s.squadSlots.filter(Boolean), benchIds: [], field: 'umbrella' };
      const b = { ...s._rivalSquadPayload(), field: 'zeus' };
      s._startMatch(a, b);
      return { field: s.fieldId, key: s.pitchImage.texture.key };
    });
    expect(r).toEqual({ field: 'umbrella', key: 'px-field-umbrella' });
  });

  test('without a field (an older squad or tournament) it is the classic pitch', async ({ page }) => {
    await waitForRosterLoaded(page);
    await pickTeam(page, 'raimon');
    const r = await page.evaluate(() => {
      const s = window.__scene;
      s._startMatch({ starterIds: s.squadSlots.filter(Boolean), benchIds: [] }, s._rivalSquadPayload());
      return { field: s.fieldId, key: s.pitchImage.texture.key, paW: s.PA_W };
    });
    expect(r).toEqual({ field: 'classic', key: 'px-pitch', paW: 480 });
  });

  test('a field from the DS stadiums (the basketball court) loads at the game\'s layout, with its painted box', async ({ page }) => {
    await waitForRosterLoaded(page);
    await pickTeam(page, 'raimon');
    await page.selectOption('#field-select', 'ds-mv60');
    await start(page);
    await page.waitForFunction(() => window.__scene.fieldReady === true, { timeout: 10000 });
    const r = await page.evaluate(() => {
      const s = window.__scene, src = s.textures.get('px-field-ds-mv60').getSourceImage();
      return { key: s.pitchImage.texture.key, w: src.width, h: src.height, paW: s.PA_W };
    });
    expect(r).toEqual({ key: 'px-field-ds-mv60', w: 640, h: 1090, paW: 960 * 0.34 });
  });
});

test('a DS stadium is redrawn in pixel art: one colour (with a light static) outside the field, a dithered palette inside', async ({ page }) => {
  await page.goto('/');
  await page.waitForFunction(() => window.__scene);
  const r = await page.evaluate(async () => {
    const s = window.__scene; s._applyField('ds2-mv27');
    for (let i = 0; i < 100 && !s.fieldReady; i++) await new Promise((res) => setTimeout(res, 50));
    const c = s.textures.get('px-field-ds2-mv27').getSourceImage(), ctx = c.getContext('2d');
    const px = (x, y) => Array.from(ctx.getImageData(x, y, 1, 1).data).join();
    // Corners of the surround, the run-off beside a goal, and a touchline-side strip.
    // Outside the field: one colour under a light static, so every pixel
    // there stays close to the others.
    const out = [[2, 2], [c.width - 3, 2], [2, c.height - 3], [30, 120], [c.width - 30, 400], [400, 100], [20, 600], [c.width - 10, 900]].map(([x, y]) => px(x, y).split(',').map(Number));
    const spread = Math.max(...[0, 1, 2].map((k) => Math.max(...out.map((p) => p[k])) - Math.min(...out.map((p) => p[k]))));
    const colours = new Set();
    const d = ctx.getImageData(100, 300, 60, 200).data; // ground between the touchline and the box
    for (let i = 0; i < d.length; i += 4) colours.add(`${d[i]},${d[i + 1]},${d[i + 2]}`);
    return { spread, inside: colours.size };
  });
  expect(r.spread).toBeLessThanOrEqual(30);
  expect(r.inside).toBeLessThanOrEqual(4); // the 4-colour palette
});
