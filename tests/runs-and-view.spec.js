import { test, expect } from '@playwright/test';
import { waitForRosterLoaded, startMatch } from './helpers.js';

test.describe('runs after a drawn line', () => {
  test('carry on up the pitch only until they are well ahead of the ball', async ({ page }) => {
    await waitForRosterLoaded(page);
    await startMatch(page);
    const r = await page.evaluate(() => {
      const s = window.__scene;
      s.possRole = 'A'; s.currentPossession = 'A';
      s.matter.body.setPosition(s.ball, { x: 480, y: 1100 });
      // A attacks toward y=0: 100px ahead of the ball runs on, 400px ahead stops.
      const near = s._runOnWaypoint({ x: 300, y: 1000 });
      const far = s._runOnWaypoint({ x: 300, y: 700 });
      return { near: !!near, far };
    });
    expect(r.near).toBe(true);
    expect(r.far).toBeNull();
  });
});

test.describe('drawing during a shot', () => {
  test('a run can be drawn while a shot is being decided', async ({ page }) => {
    await waitForRosterLoaded(page);
    await startMatch(page);
    await page.evaluate(() => {
      const s = window.__scene; s.possRole = 'A'; s.currentPossession = 'A';
      s._startConfront('shot', 'A', 'B', s.time.now, { target: { x: 480, y: 0 } });
      // Hold the shot open (left alone it's decided, and a goal's kick-off clears every line).
      s.confrontation.deadline = s.time.now + 60000;
    });
    // A drag that starts on a teammate (pointer events as Phaser gives them,
    // from the game canvas).
    const id = await page.evaluate(() => {
      const s = window.__scene, cam = s.cameras.main, cv = s.game.canvas;
      const e = s.teamA.find((x) => x.slot === 9);
      const scr = (wx, wy) => ({ x: (wx - cam.worldView.x) * cam.zoom, y: (wy - cam.worldView.y) * cam.zoom, event: { target: cv } });
      const p0 = scr(e.body.position.x, e.body.position.y);
      s._pointerDown(p0);
      for (let i = 1; i <= 6; i++) s._pointerMove({ ...p0, x: p0.x + i * 8, y: p0.y - i * 12 });
      s._pointerUp();
      return e.id;
    });
    // (Whoever's nearest the press gets the run: a teammate stood on top of
    // the one aimed at can take it.)
    expect(await page.evaluate(() => window.__scene.myPaths.size)).toBe(1);
  });
});

test.describe('seeing past the pitch', () => {
  test('every pitch has its surroundings drawn around it, and the camera can look past the lines', async ({ page }) => {
    await waitForRosterLoaded(page);
    await page.click('#teams-tab-btn'); await page.fill('#teams-search', 'raimon'); await page.locator('.team-tile').first().click();
    await page.selectOption('#field-select', 'raimon');
    await page.click('#confirm-squad-btn');
    await page.waitForFunction(() => window.__scene.matchStarted && window.__scene.fieldReady, { timeout: 15000 });
    const r = await page.evaluate(() => {
      const s = window.__scene, img = s.pitchImage, src = img.texture.getSourceImage(), l = s._scrollLimits();
      const classic = s.textures.get('px-pitch').getSourceImage();
      return { x: img.x, y: img.y, w: src.width, h: src.height, cw: classic.width, ch: classic.height, minX: l.minX, maxX: l.maxX, minY: l.minY, vpW: s.VP_W };
    });
    expect([r.x, r.y]).toEqual([-160, -330]);
    expect([r.w, r.h]).toEqual([640, 1090]);
    expect([r.cw, r.ch]).toEqual([640, 1090]);
    expect(r.minX).toBe(-80); // half as far sideways
    expect(r.maxX).toBe(960 + 80 - r.vpW);
    expect(r.minY).toBe(-330);
  });
});

test.describe('the ball carrier with nothing drawn', () => {
  test('carries it on up the pitch by themselves', async ({ page }) => {
    await waitForRosterLoaded(page);
    await startMatch(page);
    const r = await page.evaluate(() => {
      const s = window.__scene;
      const e = s.teamA.find((x) => x.slot === 6);
      s.matter.body.setPosition(e.body, { x: 480, y: 900 });
      s._setActive('A', e.id); s.possRole = 'A'; s.currentPossession = 'A';
      s.myPaths.clear();
      const t = s._computeTargets().find((x) => x.id === e.id);
      return { t, y: e.body.position.y, keeper: s._computeTargets().some((x) => x.id === s.gkIdA) };
    });
    expect(r.t).toBeTruthy();
    expect(r.t.y).toBeLessThan(r.y); // A attacks toward y = 0
    expect(r.keeper).toBe(false);
  });
});

test.describe('phone rotation', () => {
  test.use({ hasTouch: true, isMobile: true, viewport: { width: 412, height: 915 } });
  test('portrait → landscape → portrait gives the view its full size back', async ({ page }) => {
    await waitForRosterLoaded(page);
    await startMatch(page);
    const size = () => page.evaluate(() => { const s = window.__scene; return [s.VP_W, s.VP_H, s.scale.width, s.scale.height]; });
    await page.setViewportSize({ width: 915, height: 412 });
    await expect.poll(size, { timeout: 3000 }).toEqual([915, 412, 915, 412]);
    await page.setViewportSize({ width: 412, height: 915 });
    await expect.poll(size, { timeout: 3000 }).toEqual([412, 915, 412, 915]);
  });
});

test('the kit preview shows a buzzcut', async ({ page }) => {
  await waitForRosterLoaded(page);
  expect(await page.evaluate(() => window.__scene.textures.exists('px-pl-hair-buzz'))).toBe(true);
});
