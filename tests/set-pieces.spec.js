import { test, expect } from '@playwright/test';
import { waitForRosterLoaded, startMatch } from './helpers.js';

const frames = (page, n) => page.evaluate((n) => new Promise((res) => { let i = 0; const f = () => (++i >= n ? res() : requestAnimationFrame(f)); requestAnimationFrame(f); }), n);

test.describe('kick-offs and throw-ins wait for a pass', () => {
  test('your kick-off: play and the clock stand still, no shooting, until you pass', async ({ page }) => {
    await waitForRosterLoaded(page);
    await startMatch(page);
    await page.evaluate(() => { const s = window.__scene; s._kickoff('A'); s.confrontResult = null; });
    const before = await page.evaluate(() => {
      const s = window.__scene, e = s.teamA.find((x) => x.slot === 9);
      // A run drawn for a teammate doesn't start yet either.
      s.myPaths.set(e.id, [{ x: e.body.position.x, y: e.body.position.y - 300 }]);
      s.pendingShoot = { x: s.FIELD_W / 2, y: 0 };
      return { kind: s.setPiece?.kind, left: s.matchClock.secondsRemaining, y: e.body.position.y, id: e.id };
    });
    expect(before.kind).toBe('kickoff');
    await frames(page, 20);
    const held = await page.evaluate((id) => {
      const s = window.__scene, e = s.teamA.find((x) => x.id === id);
      return { left: s.matchClock.secondsRemaining, y: e.body.position.y, poss: s.possRole, shot: !!s.confrontation, hint: document.getElementById('setpiece-hint').textContent };
    }, before.id);
    expect(held.left).toBe(before.left);
    expect(held.y).toBeCloseTo(before.y, 0);
    expect(held.poss).toBe('A');
    expect(held.shot).toBe(false);
    expect(held.hint).toBe('Kick-off: tap a teammate to pass');
    // The pass restarts everything.
    await page.evaluate(() => { const s = window.__scene, m = s.teamA.find((x) => x.slot === 6); s.pendingPass = { x: m.body.position.x, y: m.body.position.y }; });
    await frames(page, 20);
    const after = await page.evaluate((id) => {
      const s = window.__scene, e = s.teamA.find((x) => x.id === id);
      return { sp: s.setPiece, left: s.matchClock.secondsRemaining, y: e.body.position.y, hint: getComputedStyle(document.getElementById('setpiece-hint')).display };
    }, before.id);
    expect(after.sp).toBeNull();
    expect(after.left).toBeLessThan(before.left);
    expect(after.y).toBeLessThan(before.y - 5); // now on the drawn run
    expect(after.hint).toBe('none');
  });

  test('a ball out over the touchline is a throw-in that waits for its pass; the AI takes its own after a beat', async ({ page }) => {
    await waitForRosterLoaded(page);
    await startMatch(page);
    // Last touched by A → B's throw-in.
    await page.evaluate(() => {
      const s = window.__scene;
      s.possRole = null; s.lastTouch = { role: 'A' };
      s.matter.body.setPosition(s.ball, { x: -40, y: 700 }); s.matter.body.setVelocity(s.ball, { x: 0, y: 0 });
    });
    await page.waitForFunction(() => window.__scene.setPiece?.kind === 'throw', { timeout: 3000 });
    expect(await page.evaluate(() => window.__scene.setPiece.role)).toBe('B');
    // Not your throw: no hint.
    expect(await page.evaluate(() => getComputedStyle(document.getElementById('setpiece-hint')).display)).toBe('none');
    await page.waitForFunction(() => window.__scene.setPiece === null, { timeout: 4000 });
    expect(await page.evaluate(() => !!window.__scene.ballFlight || window.__scene.possRole === null || window.__scene.possRole === 'B')).toBe(true);
  });

  test('left too long, your set piece is passed for you to the nearest teammate', async ({ page }) => {
    await waitForRosterLoaded(page);
    await startMatch(page);
    await page.evaluate(() => { const s = window.__scene; s._kickoff('A'); s.setPiece.autoAt = s.time.now + 300; });
    await page.waitForFunction(() => window.__scene.setPiece === null, { timeout: 3000 });
    expect(await page.evaluate(() => window.__scene.possRole)).not.toBe('B');
  });
});

test.describe('a pass lined up during a duel', () => {
  const duel = () => {
    const s = window.__scene;
    s.possRole = 'A';
    s.confrontation = { type: 'duel', attackerRole: 'A', defenderRole: 'B', attackerId: s.activeIdA, defenderId: s.teamB[5].id, deadline: s.time.now + 60000, attackerChoice: null, defenderChoice: null };
  };
  const tap = () => {
    // A tap (down and up, no drag) somewhere on screen.
    const s = window.__scene;
    document.getElementById('confrontation-ui').classList.add('collapsed'); // taps count only with the choices folded away
    s._pointerDown({ x: 200, y: 300 }); s._pointerUp();
    return { queued: s.queuedPass, pending: s.pendingPass };
  };

  test('is held while the duel is on and played the moment you win it', async ({ page }) => {
    await waitForRosterLoaded(page);
    await startMatch(page);
    await page.evaluate(duel);
    const t = await page.evaluate(tap);
    expect(t.queued).not.toBeNull();
    expect(t.pending ?? null).toBeNull(); // not played yet
    await frames(page, 10);
    expect(await page.evaluate(() => !!window.__scene.queuedPass)).toBe(true);
    // Won: the attacker keeps the ball and the duel ends.
    await page.evaluate(() => { const s = window.__scene; s.confrontation = null; s.possRole = 'A'; });
    await page.waitForFunction(() => window.__scene.queuedPass === null && window.__scene.possRole === null, { timeout: 2000 }); // ball on its way
  });

  test('is dropped if you lose it, but the runs you drew stay', async ({ page }) => {
    await waitForRosterLoaded(page);
    await startMatch(page);
    await page.evaluate(duel);
    const runId = await page.evaluate(() => {
      const s = window.__scene, e = s.teamA.find((x) => x.slot === 9);
      s.myPaths.set(e.id, [{ x: e.body.position.x, y: e.body.position.y - 400 }]);
      return e.id;
    });
    await page.evaluate(tap);
    await page.evaluate(() => { const s = window.__scene; s.confrontation = null; s.possRole = 'B'; s._setActive('B', s.teamB[5].id); });
    await frames(page, 6);
    const r = await page.evaluate((id) => ({ queued: window.__scene.queuedPass, poss: window.__scene.possRole, run: window.__scene.myPaths.has(id) }), runId);
    expect(r.queued).toBeNull();
    expect(r.poss).toBe('B');
    expect(r.run).toBe(true);
  });
});

test.describe('the duel panel', () => {
  test('pressing a technique button only picks it, never lines up a pass; ▾ folds the choices away to plan on the pitch', async ({ page }) => {
    await waitForRosterLoaded(page);
    await startMatch(page);
    await page.evaluate(() => {
      const s = window.__scene;
      s.possRole = 'A';
      s.confrontation = { type: 'duel', attackerRole: 'A', defenderRole: 'B', attackerId: s.activeIdA, defenderId: s.teamB[5].id, deadline: s.time.now + 60000, attackerChoice: null, defenderChoice: null };
    });
    await expect(page.locator('#conf-normal')).toBeVisible();
    // Fold first, then unfold: the buttons hide and come back, and no pass.
    await page.click('#conf-collapse');
    await expect(page.locator('#conf-normal')).toBeHidden();
    await page.click('#conf-collapse');
    await expect(page.locator('#conf-normal')).toBeVisible();
    await page.click('#conf-normal');
    const r = await page.evaluate(() => ({ queued: window.__scene.queuedPass }));
    expect(r.queued).toBeNull();
    // A tap on the pitch itself still lines one up.
    // With the choices showing, a tap on the pitch does nothing either…
    const box = await page.locator('#game-container canvas').boundingBox();
    // Picking Normal can settle that duel on the spot: start a fresh one.
    await page.evaluate(() => {
      const s = window.__scene; s.pendingChoice = null; s.queuedPass = null; s.possRole = 'A';
      s.confrontation = { type: 'duel', attackerRole: 'A', defenderRole: 'B', attackerId: s.activeIdA, defenderId: s.teamB[4].id, deadline: s.time.now + 60000, attackerChoice: null, defenderChoice: null };
    });
    await expect(page.locator('#conf-collapse')).toBeVisible();
    await page.mouse.click(box.x + box.width / 2, box.y + 380);
    expect(await page.evaluate(() => window.__scene.queuedPass)).toBeNull();
    // …folded away, it lines up the pass.
    await page.click('#conf-collapse');
    await page.mouse.click(box.x + box.width / 2, box.y + 380);
    expect(await page.evaluate(() => !!window.__scene.queuedPass || window.__scene.confrontation === null)).toBe(true);
  });
});
