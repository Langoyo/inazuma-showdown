import { test, expect } from '@playwright/test';
import { waitForRosterLoaded } from './helpers.js';

// Squad of one team's players for either side, picked through the Teams panel.
async function pickTeam(page, query, side = 'me') {
  if (side === 'rival') await page.click('#squad-side-tabs [data-side="rival"]');
  await page.click('#teams-tab-btn');
  await page.fill('#teams-search', query);
  await page.locator('.team-tile').first().click();
  if (side === 'rival') await page.click('#squad-side-tabs [data-side="me"]');
}
const start = async (page) => {
  await page.click('#confirm-squad-btn');
  await page.waitForFunction(() => window.__scene?.matchStarted === true, { timeout: 10000 });
};

test.describe('kits and emblems', () => {
  test('the Teams panel lists teams with emblems first; picking one loads its players, name and emblem', async ({ page }) => {
    await waitForRosterLoaded(page);
    await page.click('#teams-tab-btn');
    await expect(page.locator('#teams-panel')).toBeVisible();
    const first = page.locator('.team-tile').first();
    await expect(first.locator('img.tile-emblem')).toHaveCount(1);
    await page.fill('#teams-search', 'raimon');
    const names = await page.locator('.team-tile .tile-name').allTextContents();
    expect(names.length).toBeGreaterThan(0);
    expect(names.every((n) => n.toLowerCase().includes('raimon'))).toBe(true);
    await page.locator('.team-tile', { hasText: /^Raimon/ }).first().click();
    await expect(page.locator('#teams-panel')).toBeHidden();
    const r = await page.evaluate(() => {
      const s = window.__scene;
      const ids = s.squadSlots.filter(Boolean);
      return { n: ids.length, team: s._squadTeam(ids)?.team, name: document.getElementById('squad-team-name').value, emblem: document.getElementById('squad-emblem-img').getAttribute('src') };
    });
    expect(r.n).toBe(11);
    expect(r.team).toBe('Raimon');
    expect(r.name).toBe('Raimon');
    expect(r.emblem).toBe('/emblems/ds/raimon.png');
  });

  test("a team with known kits plays in its home kit, and the rival switches to away when they'd look alike", async ({ page }) => {
    await waitForRosterLoaded(page);
    await pickTeam(page, 'raimon');
    await pickTeam(page, 'raimon', 'rival');
    await start(page);
    const r = await page.evaluate(() => {
      const s = window.__scene;
      const home = s._squadKitChoice(s.mySquadPayload ?? { starterIds: s.squadSlots.filter(Boolean) }).kits;
      return { a: s.kitA.kind, b: s.kitB.kind, shirtA: s.kitA.field.shirt, homeShirt: home.home.shirt, awayShirt: home.away.shirt, shirtB: s.kitB.field.shirt, colorA: s.teamColorA };
    });
    expect(r.a).toBe('home');
    expect(r.b).toBe('away');
    expect(r.shirtA).toBe(r.homeShirt);
    expect(r.shirtB).toBe(r.awayShirt);
    expect(r.colorA).toBe(r.shirtA); // name plates and duel cards follow the shirt
  });

  test('a colour picked by hand gives a plain kit in that colour', async ({ page }) => {
    await waitForRosterLoaded(page);
    await pickTeam(page, 'raimon');
    await page.fill('#my-team-color', '#00ff00');
    await page.dispatchEvent('#my-team-color', 'input');
    await start(page);
    const k = await page.evaluate(() => window.__scene.kitA);
    expect(k.kind).toBe('plain');
    expect(k.field).toEqual({ shirt: 0x00ff00, sleeves: 0x00ff00, shorts: 0x2b2d42, socks: 0x00ff00 });
  });

  test('emblems show on the scoreboard and in the full-time report; a picked emblem wins over the automatic one', async ({ page }) => {
    await waitForRosterLoaded(page);
    await pickTeam(page, 'raimon');
    // Pick another team's emblem for our side.
    await page.click('#squad-emblem-btn');
    await expect(page.locator('#teams-title')).toHaveText('🛡 Team emblem');
    await page.fill('#teams-search', 'zeus');
    await page.locator('.team-tile', { hasText: /^Zeus/ }).first().click();
    await expect(page.locator('#squad-emblem-img')).toHaveAttribute('src', /zeus/);
    await pickTeam(page, 'orpheus', 'rival');
    await start(page);
    await expect(page.locator('#score-emblem-a')).toHaveAttribute('src', /zeus/);
    await expect(page.locator('#score-emblem-b')).toHaveAttribute('src', '/emblems/orpheus.webp');
    await expect(page.locator('#score-emblem-a')).toBeVisible();
    // The emblem stands in for the name on the scoreboard (kept as its tooltip).
    await expect(page.locator('#score-name-a')).toBeHidden();
    await expect(page.locator('#score-name-b')).toBeHidden();
    expect(await page.locator('#score-emblem-b').getAttribute('title')).toBe(await page.locator('#score-name-b').textContent());
    // Full time: both emblems beside the team names.
    await page.evaluate(() => { const s = window.__scene; s.matchClock.secondsRemaining = 0; s.matchClock.half = 2; s.matchClock.ended = true; s._renderClock(s.matchClock); });
    await expect(page.locator('#fulltime-report .ft-team img')).toHaveCount(2);
    // Back to Automatic: the emblem follows the team again.
  });

  test('Automatic emblem follows the team; a team without an emblem shows none', async ({ page }) => {
    await waitForRosterLoaded(page);
    const r = await page.evaluate(() => {
      const s = window.__scene;
      const raimon = s.rosterAll.filter((p) => p.team === 'Raimon' && p.game === 'IE1').slice(0, 11).map((p) => p.id);
      return { auto: s._payloadEmblem({ starterIds: raimon }), picked: s._payloadEmblem({ starterIds: raimon, emblem: 'Zeus' }), none: s._payloadEmblem({ starterIds: [] }) };
    });
    expect(r).toEqual({ auto: '/emblems/ds/raimon.png', picked: '/emblems/ds/zeus.png', none: null });
  });

  test('the PT and stamina indicator turns orange, then red, as they run down', async ({ page }) => {
    await waitForRosterLoaded(page);
    const r = await page.evaluate(() => {
      const s = window.__scene, out = [];
      for (const [sp, sta] of [[100, 150], [50, 60], [10, 20]]) {
        s._paintHUD(sp, 100, sta, 150);
        out.push([document.getElementById('sp-value').className, document.getElementById('stamina-value').className, document.getElementById('sp-value').textContent]);
      }
      return out;
    });
    expect(r).toEqual([
      ['lvl-high', 'lvl-high', '100/100'],
      ['lvl-mid', 'lvl-mid', '50/100'],
      ['lvl-low', 'lvl-low', '10/100'],
    ]);
  });
});

test.describe('kit picker', () => {
  const preview = (page, sel = '#kit-preview') => page.evaluate((sel) => {
    const c = document.querySelector(sel), d = c.getContext('2d').getImageData(0, 0, c.width, c.height).data;
    let n = 0; for (let i = 3; i < d.length; i += 4) if (d[i]) n++; return n;
  }, sel);

  test('Kits… lists Automatic and every team\'s home and away kit, each with a player and keeper preview', async ({ page }) => {
    await waitForRosterLoaded(page);
    await pickTeam(page, 'raimon');
    expect(await preview(page)).toBeGreaterThan(100);
    await expect(page.locator('#kit-desc')).toHaveText(/Raimon · Home \(Automatic\)/);
    await page.click('#kit-pick-btn');
    await expect(page.locator('#teams-title')).toHaveText('👕 Kits');
    await expect(page.locator('.team-tile').first()).toHaveClass(/selected/); // Automatic
    await page.fill('#teams-search', 'royal academy');
    const metas = await page.locator('.team-tile .tile-meta').allTextContents();
    expect(metas).toContain('Home'); expect(metas).toContain('Away');
    expect(await page.locator('.team-tile canvas.tile-kit-preview').count()).toBe(await page.locator('.team-tile').count());
    expect(await preview(page, '.team-tile canvas.tile-kit-preview')).toBeGreaterThan(100);
  });

  test('picking another team\'s away kit is what the match wears; the swatch and Automatic undo it', async ({ page }) => {
    await waitForRosterLoaded(page);
    await pickTeam(page, 'raimon');
    await page.click('#kit-pick-btn');
    await page.fill('#teams-search', 'zeus');
    await page.locator('.team-tile[data-key="Zeus#away"]').click();
    await expect(page.locator('#teams-panel')).toBeHidden();
    await expect(page.locator('#kit-desc')).toHaveText('Zeus · Away');
    await expect(page.locator('#my-team-color-auto')).not.toBeChecked();
    // A plain colour replaces the kit…
    await page.fill('#my-team-color', '#00ff00');
    await page.dispatchEvent('#my-team-color', 'input');
    expect(await page.evaluate(() => [window.__scene.myKit, window.__scene.myTeamColor])).toEqual([null, '#00ff00']);
    await expect(page.locator('#kit-desc')).toHaveText('Plain colour');
    // …Automatic clears both; pick Zeus away again and play.
    await page.check('#my-team-color-auto');
    expect(await page.evaluate(() => [window.__scene.myKit, window.__scene.myTeamColor])).toEqual([null, null]);
    await page.click('#kit-pick-btn');
    await page.fill('#teams-search', 'zeus');
    await page.locator('.team-tile[data-key="Zeus#away"]').click();
    await start(page);
    const r = await page.evaluate(() => ({ kind: window.__scene.kitA.kind, shirt: window.__scene.kitA.field.shirt }));
    const zeus = await page.evaluate(async () => (await import('/src/data/kits.js')).kitsByKey('Zeus').away.shirt);
    expect(r).toEqual({ kind: 'away', shirt: zeus });
  });

  test('a rival picking the same kit switches to its other one', async ({ page }) => {
    await waitForRosterLoaded(page);
    await pickTeam(page, 'raimon');
    const r = await page.evaluate(() => {
      const s = window.__scene, ids = s.squadSlots.filter(Boolean);
      s._assignKits({ starterIds: ids, kit: { key: 'Zeus', which: 'home' } }, { starterIds: ids, kit: { key: 'Zeus', which: 'home' } });
      return [s.kitA.kind, s.kitB.kind];
    });
    expect(r).toEqual(['home', 'away']);
  });
});

test.describe('Teams drawer', () => {
  for (const [w, h] of [[390, 800], [1280, 800]]) {
    test(`opens as a drawer from the right, above the confirm bar; only the tiles scroll; tapping the left closes it (${w}×${h})`, async ({ page }) => {
      await page.setViewportSize({ width: w, height: h });
      await waitForRosterLoaded(page);
      await page.click('#teams-tab-btn');
      await page.evaluate(() => Promise.all(document.querySelector('#teams-panel .teams-card').getAnimations().map((a) => a.finished)));
      const r = await page.evaluate(() => {
        const c = document.querySelector('#teams-panel .teams-card').getBoundingClientRect(), g = document.getElementById('teams-grid');
        return { right: c.right, left: c.left, top: c.top, bottom: c.bottom, bar: document.getElementById('confirm-bar').getBoundingClientRect().top, gridScrolls: g.scrollHeight > g.clientHeight };
      });
      expect(r.right).toBeCloseTo(w, 0);
      expect(r.left).toBeGreaterThan(w * 0.2);
      expect(r.top).toBe(0);
      expect(r.bottom).toBeLessThanOrEqual(r.bar + 1);
      expect(r.gridScrolls).toBe(true);
      await page.mouse.click(10, 300);
      await expect(page.locator('#teams-panel')).toBeHidden();
    });
  }
});

test('picking another team renames the squad too, but never over a name you typed', async ({ page }) => {
  await waitForRosterLoaded(page);
  await pickTeam(page, 'raimon');
  await expect(page.locator('#squad-team-name')).toHaveValue('Raimon');
  await pickTeam(page, 'zeus');
  await expect(page.locator('#squad-team-name')).toHaveValue('Zeus');
  await page.fill('#squad-team-name', 'My Eleven');
  await pickTeam(page, 'raimon');
  await expect(page.locator('#squad-team-name')).toHaveValue('My Eleven');
});

test('the emblem picker also offers every DS emblem, even those of teams we don\'t have; a picked one shows on the scoreboard', async ({ page }) => {
  await waitForRosterLoaded(page);
  await page.click('#squad-emblem-btn');
  const ds = page.locator('.team-tile', { hasText: 'DS emblem' });
  expect(await ds.count()).toBeGreaterThan(90);
  const tile = ds.nth(20); const key = await tile.getAttribute('data-key');
  await tile.click();
  expect(await page.evaluate(() => window.__scene.myEmblem)).toBe(key);
  await page.click('#pitch-randomize-btn');
  await page.click('#confirm-squad-btn');
  await page.waitForFunction(() => window.__scene?.matchStarted === true, { timeout: 10000 });
  await expect(page.locator('#score-emblem-a')).toHaveAttribute('src', `/emblems/ds/all/${key.slice(3)}.png`);
});

