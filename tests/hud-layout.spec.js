import { test, expect } from '@playwright/test';
import { waitForRosterLoaded, startMatch } from './helpers.js';

// Every in-match HUD element on screen, as boxes; any two overlapping is a bug.
const overlaps = (page) => page.evaluate(() => {
  const ids = ['scoreboard', 'mode-badge', 'room-ui', 'confrontation-result', 'pause-wait-banner', 'setpiece-hint',
    'confrontation-ui', 'sp-bar-wrap', 'sub-button', 'joy-base', 'wasd-pad'];
  const boxes = ids.map((id) => {
    const el = document.getElementById(id);
    if (!el || !el.getClientRects().length || getComputedStyle(el).display === 'none' || getComputedStyle(el).visibility === 'hidden') return null;
    const r = el.getBoundingClientRect();
    return r.width && r.height ? { id, l: r.left, r: r.right, t: r.top, b: r.bottom } : null;
  }).filter(Boolean);
  const bad = [];
  for (let i = 0; i < boxes.length; i++) for (let j = i + 1; j < boxes.length; j++) {
    const a = boxes[i], b = boxes[j];
    if (a.l < b.r - 1 && b.l < a.r - 1 && a.t < b.b - 1 && b.t < a.b - 1) bad.push(`${a.id} × ${b.id}`);
  }
  return { bad, shown: boxes.map((x) => x.id) };
});

const sizes = [[360, 640], [412, 915], [915, 412], [1280, 800]];

for (const [w, h] of sizes) {
  test.describe(`HUD at ${w}×${h}`, () => {
    test.use({ viewport: { width: w, height: h } });

    test('open play with a banner and the set-piece hint: nothing overlaps', async ({ page }) => {
      await waitForRosterLoaded(page);
      await startMatch(page);
      await page.evaluate(() => {
        const s = window.__scene;
        s._kickoff('A');
        s.confrontResult = { title: 'Throw-in', outcome: '', until: s.time.now + 60000, outcomeAt: s.time.now };
      });
      await page.waitForTimeout(500);
      const r = await overlaps(page);
      expect(r.shown).toEqual(expect.arrayContaining(['scoreboard', 'confrontation-result', 'setpiece-hint', 'sp-bar-wrap']));
      expect(r.bad).toEqual([]);
    });

    test('a 2 vs 2 duel with both choice grids: nothing overlaps', async ({ page }) => {
      await waitForRosterLoaded(page);
      await startMatch(page);
      await page.evaluate(() => {
        const s = window.__scene;
        const a = s.teamA.find((e) => e.slot === 9), ah = s.teamA.find((e) => e.slot === 8);
        const d = s.teamB.find((e) => e.slot === 5), dh = s.teamB.find((e) => e.slot === 6);
        s.matter.body.setPosition(a.body, { x: 480, y: 760 }); s.matter.body.setPosition(d.body, { x: 480, y: 740 });
        s.matter.body.setPosition(ah.body, { x: 520, y: 760 }); s.matter.body.setPosition(dh.body, { x: 440, y: 740 });
        s._setActive('A', a.id); s._setActive('B', d.id); s.possRole = 'A'; s.stunMap.clear();
        s._startConfront('duel', 'A', 'B', s.time.now); s.confrontation.deadline = s.time.now + 60000;
      });
      await page.waitForTimeout(600);
      let r = await overlaps(page);
      expect(r.shown).toEqual(expect.arrayContaining(['scoreboard', 'confrontation-ui', 'sp-bar-wrap']));
      expect(r.bad).toEqual([]);
      // Your own move first; then the drawer asks for the helper's.
      await page.click('#conf-normal');
      await expect(page.locator('#conf-help-row')).toBeVisible();
      await page.waitForTimeout(400);
      r = await overlaps(page);
      expect(r.bad).toEqual([]);
    });
  });
}

test.describe('folding the duel drawer', () => {
  test.use({ viewport: { width: 412, height: 915 } });
  test('brings the camera pad and Team back, above the folded drawer, nothing overlapping; the PT is coloured by level', async ({ page }) => {
    await waitForRosterLoaded(page);
    await startMatch(page);
    await page.evaluate(() => {
      const s = window.__scene, st = s._statsFor('A', s.activeIdA);
      st.sp = st.maxSP * 0.2; s.possRole = 'A';
      s.confrontation = { type: 'duel', attackerRole: 'A', defenderRole: 'B', attackerId: s.activeIdA, defenderId: s.teamB[5].id, deadline: s.time.now + 60000, attackerChoice: null, defenderChoice: null };
    });
    await page.waitForTimeout(400);
    await expect(page.locator('.sheet-pt')).toHaveClass(/lvl-low/);
    await expect(page.locator('#sub-button')).toBeHidden();
    await page.click('#conf-collapse');
    await page.waitForTimeout(300);
    await expect(page.locator('#sub-button')).toBeVisible();
    const r = await overlaps(page);
    expect(r.shown).toEqual(expect.arrayContaining(['confrontation-ui', 'sub-button']));
    expect(r.bad).toEqual([]);
    // Unfolded again: they step aside.
    await page.click('#conf-collapse');
    await page.waitForTimeout(300);
    await expect(page.locator('#sub-button')).toBeHidden();
  });
});

test.describe('dragging the duel drawer', () => {
  test.use({ viewport: { width: 412, height: 915 } });
  test('dragging its top edge down folds it; dragging up opens it again', async ({ page }) => {
    await waitForRosterLoaded(page);
    await startMatch(page);
    await page.evaluate(() => {
      const s = window.__scene; s.possRole = 'A';
      s.confrontation = { type: 'duel', attackerRole: 'A', defenderRole: 'B', attackerId: s.activeIdA, defenderId: s.teamB[5].id, deadline: s.time.now + 60000, attackerChoice: null, defenderChoice: null };
    });
    await page.waitForTimeout(400);
    const drag = async (dy) => {
      const r = await page.locator('#confrontation-ui').boundingBox();
      const x = r.x + r.width / 2, y = r.y + 8;
      await page.mouse.move(x, y); await page.mouse.down();
      await page.mouse.move(x, y + dy, { steps: 6 }); await page.mouse.up();
      await page.waitForTimeout(200);
    };
    await drag(80);
    await expect(page.locator('#confrontation-ui')).toHaveClass(/collapsed/);
    await expect(page.locator('#sub-button')).toBeVisible();
    await drag(-80);
    await expect(page.locator('#confrontation-ui')).not.toHaveClass(/collapsed/);
    // Nothing was picked or lined up by the drags.
    expect(await page.evaluate(() => [window.__scene.queuedPass, window.__scene.confrontation?.attackerChoice ?? null])).toEqual([null, null]);
  });
});

test('Team is blocked for a couple of seconds after a duel, so a technique press over it never opens the team panel', async ({ page }) => {
  await page.setViewportSize({ width: 412, height: 915 });
  await waitForRosterLoaded(page);
  await startMatch(page);
  // Team comes back under the finger the moment the choice is made.
  const team = await page.locator('#sub-button').boundingBox();
  await page.evaluate(() => {
    const s = window.__scene; s.possRole = 'A';
    s.confrontation = { type: 'duel', attackerRole: 'A', defenderRole: 'B', attackerId: s.activeIdA, defenderId: s.teamB[5].id, deadline: s.time.now + 60000, attackerChoice: null, defenderChoice: null };
  });
  await page.waitForTimeout(400);
  await page.evaluate(() => document.getElementById('conf-normal').addEventListener('pointerdown', () => {
    document.getElementById('confrontation-ui').style.display = 'none'; document.body.classList.remove('duel-open');
  }, { once: true }));
  const b = await page.locator('#conf-normal').boundingBox();
  // Press on the technique, release over where Team is.
  await page.mouse.move(b.x + b.width / 2, b.y + b.height / 2); await page.mouse.down();
  await page.mouse.move(team.x + team.width / 2, team.y + team.height / 2); await page.mouse.up();
  await page.waitForTimeout(300);
  expect(await page.evaluate(() => getComputedStyle(document.getElementById('sub-panel')).display)).toBe('none');
  // Blocked for a couple of seconds after the drawer goes…
  await page.evaluate(() => { window.__scene.confrontation = null; });
  await page.waitForTimeout(200);
  await expect(page.locator('#sub-button')).toBeDisabled();
  await page.locator('#sub-button').click({ force: true });
  expect(await page.evaluate(() => getComputedStyle(document.getElementById('sub-panel')).display)).toBe('none');
  // …then a press opens it as usual.
  await expect(page.locator('#sub-button')).toBeEnabled({ timeout: 3000 });
  await page.click('#sub-button');
  await expect(page.locator('#sub-panel')).toBeVisible();
});

test.describe('duel choices', () => {
  test('come as a 2x2 grid of equal boxes, normal action first, with pages beyond four', async ({ page }) => {
    await waitForRosterLoaded(page);
    await startMatch(page);
    await page.evaluate(() => {
      const s = window.__scene, a = s._activeEntry('A'), st = s._statsFor('A', a.id);
      // Five techniques of the kind: six choices in all → two pages.
      const t = (n) => ({ name: `Move ${n}`, cost: 1, power: 10, category: 'dribble' });
      st.techniques = { ...st.techniques, dribble: t(1) }; st.techniquesExtra = [t(2), t(3), t(4), t(5)];
      st.sp = st.maxSP; s.possRole = 'A';
      s.confrontation = { type: 'duel', attackerRole: 'A', defenderRole: 'B', attackerId: a.id, defenderId: s.teamB[5].id, deadline: s.time.now + 60000, attackerChoice: null, defenderChoice: null };
    });
    await page.waitForTimeout(300);
    const boxes = () => page.evaluate(() => [...document.querySelectorAll('#confrontation-buttons > .conf-btn, #conf-tech-list > .conf-btn')]
      .filter((b) => b.getClientRects().length && getComputedStyle(b).display !== 'none')
      .map((b) => { const r = b.getBoundingClientRect(); return { t: b.textContent.trim().slice(0, 12), w: Math.round(r.width), h: Math.round(r.height), x: Math.round(r.left), y: Math.round(r.top) }; }));
    const p1 = await boxes();
    expect(p1.length).toBe(4);
    expect(p1[0].t).toMatch(/Normal/);
    expect(new Set(p1.map((b) => b.w)).size).toBe(1);
    expect(new Set(p1.map((b) => b.h)).size).toBe(1);
    expect(new Set(p1.map((b) => b.x)).size).toBe(2); // two columns
    expect(new Set(p1.map((b) => b.y)).size).toBe(2); // two rows
    await expect(page.locator('#conf-pager')).toContainText('1/2');
    // The page buttons are small, not technique-sized.
    const pg = await page.locator('#conf-pager [data-page="1"]').boundingBox();
    expect(pg.height).toBeLessThanOrEqual(24);
    await page.locator('#conf-pager [data-page="1"]').click();
    await page.waitForTimeout(100);
    const p2 = await boxes();
    expect(p2.map((b) => b.t)).toEqual(['Move 4', 'Move 5'].map((x) => expect.stringContaining(x)));
  });
});
