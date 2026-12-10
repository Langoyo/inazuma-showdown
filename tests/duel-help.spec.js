import { test, expect } from '@playwright/test';
import { waitForRosterLoaded, startMatch } from './helpers.js';

// A duel between A's and B's active players near the centre, with B's
// nearest teammate placed `helperGap` px from them (or far away).
const setup = (helperGap) => {
  const s = window.__scene;
  const a = s.teamA.find((e) => e.slot === 9), d = s.teamB.find((e) => e.slot === 5), h = s.teamB.find((e) => e.slot === 6);
  s.teamA.forEach((e, i) => s.matter.body.setPosition(e.body, { x: 60 + i * 80, y: 1400 }));
  s.teamB.forEach((e, i) => s.matter.body.setPosition(e.body, { x: 60 + i * 80, y: 100 }));
  s.matter.body.setPosition(a.body, { x: 480, y: 760 }); s.matter.body.setPosition(d.body, { x: 480, y: 740 });
  s.matter.body.setPosition(h.body, { x: 480 + helperGap, y: 750 });
  s._setActive('A', a.id); s._setActive('B', d.id); s.possRole = 'A';
  s.stunMap.clear();
  s._startConfront('duel', 'A', 'B', s.time.now);
  return { aId: a.id, dId: d.id, hId: h.id };
};

test.describe('2 vs 1 duels', () => {
  test('a teammate close to a dribble/tackle joins it; one further away does not', async ({ page }) => {
    await waitForRosterLoaded(page);
    await startMatch(page);
    const near = await page.evaluate(setup, 60);
    expect(await page.evaluate(() => window.__scene.confrontation.defenderHelperId)).toBe(near.hId);
    expect(await page.evaluate(() => window.__scene.confrontation.attackerHelperId)).toBeNull();
    await page.evaluate(() => { window.__scene.confrontation = null; });
    await page.evaluate(setup, 300);
    expect(await page.evaluate(() => window.__scene.confrontation.defenderHelperId)).toBeNull();
  });

  test('the helper plays their strongest affordable technique, its power added; if their side loses, they are stunned too', async ({ page }) => {
    await waitForRosterLoaded(page);
    await startMatch(page);
    const ids = await page.evaluate(setup, 60);
    const r = await page.evaluate((ids) => {
      const s = window.__scene, c = s.confrontation, hs = s._statsFor('B', ids.hId);
      hs.sp = hs.maxSP; const before = hs.sp;
      const hasTech = !!(hs.techniques?.defense || (hs.techniquesExtra || []).some((t) => t.category === 'defense'));
      // The attacker always wins this one (huge power), so B's pair loses.
      const as = s._statsFor('A', ids.aId); as.sp = as.maxSP;
      const orig = Math.random; Math.random = () => 0; // aWins when random < share
      s._prepareConfrontReveal(s.time.now);
      Math.random = orig;
      const dMove = c.reveal.d.move;
      s._applyConfrontOutcome(s.time.now);
      return { dMove, spent: before - hs.sp, hasTech, helperStunned: s._isStunned(ids.hId, s.time.now), defStunned: s._isStunned(ids.dId, s.time.now), helperName: hs.name };
    }, ids);
    expect(r.dMove).toContain(`(${r.helperName})`);
    if (r.hasTech) expect(r.spent).toBeGreaterThan(0);
    expect(r.defStunned).toBe(true);
    expect(r.helperStunned).toBe(true);
  });

  test('the duel panel says who is helping', async ({ page }) => {
    await waitForRosterLoaded(page);
    await startMatch(page);
    await page.evaluate(setup, 60);
    await expect(page.locator('.conf-help')).toContainText('helps them');
    await expect(page.locator('.conf-help')).toContainText('1 vs 2');
  });
});

test('a saved shot stuns the shooter', async ({ page }) => {
  await waitForRosterLoaded(page);
  await startMatch(page);
  const r = await page.evaluate(() => {
    const s = window.__scene, shooter = s.teamA.find((e) => e.slot === 9);
    s.stunMap.clear();
    s.confrontation = { type: 'shot', attackerRole: 'A', defenderRole: 'B', attackerId: shooter.id, defenderId: s.gkIdB, deadline: s.time.now + 60000, pending: { aWins: false, aTN: 'Normal', dTN: 'Normal', aName: 'x', dName: 'y' } };
    s._applyConfrontOutcome(s.time.now);
    return s._isStunned(shooter.id, s.time.now);
  });
  expect(r).toBe(true);
});
