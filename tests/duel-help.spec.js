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
  test('only a teammate right on top of a dribble/tackle joins it', async ({ page }) => {
    await waitForRosterLoaded(page);
    await startMatch(page);
    const near = await page.evaluate(setup, 50);
    expect(await page.evaluate(() => window.__scene.confrontation.defenderHelperId)).toBe(near.hId);
    expect(await page.evaluate(() => window.__scene.confrontation.attackerHelperId)).toBeNull();
    await page.evaluate(() => { window.__scene.confrontation = null; });
    await page.evaluate(setup, 100); // close, but not that close
    expect(await page.evaluate(() => window.__scene.confrontation.defenderHelperId)).toBeNull();
  });

  test('the helper plays the technique picked for them, its power added; if their side loses, they are stunned too', async ({ page }) => {
    await waitForRosterLoaded(page);
    await startMatch(page);
    const ids = await page.evaluate(setup, 50);
    const r = await page.evaluate((ids) => {
      const s = window.__scene, c = s.confrontation, hs = s._statsFor('B', ids.hId);
      hs.sp = hs.maxSP; const before = hs.sp;
      const hasTech = !!(hs.techniques?.defense || (hs.techniquesExtra || []).some((t) => t.category === 'defense'));
      c.defenderHelperChoice = hasTech ? { tech: 0 } : 'normal';
      // The attacker always wins this one (huge power), so B's pair loses.
      const as = s._statsFor('A', ids.aId); as.sp = as.maxSP;
      const orig = Math.random; Math.random = () => 0; // aWins when random < share
      s._prepareConfrontReveal(s.time.now);
      Math.random = orig;
      const dMove = c.reveal.d2?.move, d2Name = c.reveal.d2?.name;
      s._applyConfrontOutcome(s.time.now);
      return { dMove, d2Name, spent: before - hs.sp, hasTech, helperStunned: s._isStunned(ids.hId, s.time.now), defStunned: s._isStunned(ids.dId, s.time.now), helperName: hs.name };
    }, ids);
    expect(r.d2Name).toBe(r.helperName); // the helper's own card
    expect(r.dMove).toBeTruthy();
    if (r.hasTech) expect(r.spent).toBeGreaterThan(0);
    expect(r.defStunned).toBe(true);
    expect(r.helperStunned).toBe(true);
  });

  test('the duel panel says who is helping', async ({ page }) => {
    await waitForRosterLoaded(page);
    await startMatch(page);
    await page.evaluate(setup, 50);
    await expect(page.locator('.conf-help')).toContainText('helps them');
    await expect(page.locator('.conf-help')).toContainText('1 vs 2');
  });
});

test('with a helper of your own, you pick their move too, and the duel waits for both picks', async ({ page }) => {
  await waitForRosterLoaded(page);
  await startMatch(page);
  // A's helper this time: A's slot-8 player right by the duel.
  const ids = await page.evaluate(() => {
    const s = window.__scene;
    const a = s.teamA.find((e) => e.slot === 9), d = s.teamB.find((e) => e.slot === 5), h = s.teamA.find((e) => e.slot === 8);
    s.teamA.forEach((e, i) => s.matter.body.setPosition(e.body, { x: 60 + i * 80, y: 1400 }));
    s.teamB.forEach((e, i) => s.matter.body.setPosition(e.body, { x: 60 + i * 80, y: 100 }));
    s.matter.body.setPosition(a.body, { x: 480, y: 760 }); s.matter.body.setPosition(d.body, { x: 480, y: 740 });
    s.matter.body.setPosition(h.body, { x: 520, y: 760 });
    s._setActive('A', a.id); s._setActive('B', d.id); s.possRole = 'A'; s.stunMap.clear();
    s._startConfront('duel', 'A', 'B', s.time.now);
    s.confrontation.deadline = s.time.now + 60000;
    return { hId: h.id, helper: s.confrontation.attackerHelperId };
  });
  expect(ids.helper).toBe(ids.hId);
  // One at a time: your own move first (the helper's row isn't up yet)…
  await expect(page.locator('#conf-normal')).toBeVisible();
  await expect(page.locator('#conf-help-row')).toBeHidden();
  await page.click('#conf-normal');
  // …then the drawer turns to the helper, with their picture and name.
  await expect(page.locator('#conf-help-row')).toBeVisible();
  await expect(page.locator('#conf-normal')).toBeHidden();
  await expect(page.locator('#confrontation-title')).toContainText('helps you');
  await expect(page.locator('.sheet-portrait')).toBeVisible();
  expect(await page.evaluate(() => !!window.__scene.confrontation?.reveal)).toBe(false);
  // The helper's: now it plays out.
  await page.locator('#conf-help-row [data-hidx="normal"]').click();
  await page.waitForFunction(() => !window.__scene.confrontation || !!window.__scene.confrontation.reveal, { timeout: 3000 });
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

test('the VS screen shows every player in the duel, each card with its own move, all on screen', async ({ page }) => {
  await waitForRosterLoaded(page);
  await startMatch(page);
  await page.evaluate(() => {
    const s = window.__scene;
    const a = s.teamA.find((e) => e.slot === 9), ah = s.teamA.find((e) => e.slot === 8);
    const d = s.teamB.find((e) => e.slot === 5), dh = s.teamB.find((e) => e.slot === 6);
    s.matter.body.setPosition(a.body, { x: 480, y: 760 }); s.matter.body.setPosition(d.body, { x: 480, y: 740 });
    s.matter.body.setPosition(ah.body, { x: 520, y: 760 }); s.matter.body.setPosition(dh.body, { x: 440, y: 740 });
    s._setActive('A', a.id); s._setActive('B', d.id); s.possRole = 'A'; s.stunMap.clear();
    s._startConfront('duel', 'A', 'B', s.time.now);
    const c = s.confrontation; c.attackerChoice = 'normal'; c.attackerHelperChoice = 'normal'; c.defenderChoice = 'normal'; c.defenderHelperChoice = 'normal';
    s._prepareConfrontReveal(s.time.now);
  });
  await page.waitForTimeout(300);
  const cards = await page.evaluate(() => ['a', 'a2', 'd', 'd2'].map((k) => {
    const el = document.getElementById(`duel-card-${k}`), r = el.getBoundingClientRect();
    return { k, shown: getComputedStyle(el).display !== 'none', move: el.querySelector('.duel-move').textContent, inside: r.left >= 0 && r.right <= innerWidth };
  }));
  for (const c of cards) {
    expect(c.shown).toBe(true);
    expect(c.move).toMatch(/Normal/);
    expect(c.inside).toBe(true);
  }
});

test('a chained shot shows both shooters in the VS screen, each with their own move', async ({ page }) => {
  await waitForRosterLoaded(page);
  await startMatch(page);
  await page.evaluate(() => {
    const s = window.__scene, k1 = s.teamA.find((e) => e.slot === 9), k2 = s.teamA.find((e) => e.slot === 10);
    const n1 = s._statsFor('A', k1.id).name, n2 = s._statsFor('A', k2.id).name;
    s.shotSeq = { aRole: 'A', dRole: 'B', stages: [], idx: 0, power: 100, names: ['Normal', 'Big Kick'], kickerId: k2.id, shooterId: k1.id,
      players: [{ id: k1.id, name: n1, move: 'Normal', element: null }, { id: k2.id, name: n2, move: 'Big Kick', element: 'Fire' }] };
    s.confrontation = { type: 'shot', attackerRole: 'A', defenderRole: 'B', attackerId: k2.id, defenderId: s.gkIdB, deadline: s.time.now + 60000, attackerChoice: 'normal', defenderChoice: 'normal', attackerLocked: true, keeperReach: 1 };
    s._prepareConfrontReveal(s.time.now);
    window.__names = [n1, n2];
  });
  await page.waitForTimeout(300);
  const r = await page.evaluate(() => ['a', 'a2'].map((k) => {
    const el = document.getElementById(`duel-card-${k}`);
    return { shown: getComputedStyle(el).display !== 'none', who: el.querySelector('.duel-who').textContent, move: el.querySelector('.duel-move').textContent };
  }));
  const names = await page.evaluate(() => window.__names);
  expect(r[0].shown && r[1].shown).toBe(true);
  expect(r[0].who).toContain(names[0]);
  expect(r[1].who).toContain(names[1]);
  expect(r[1].move).toBe('Big Kick');
});
