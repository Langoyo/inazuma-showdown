import { test, expect } from '@playwright/test';

test.describe('landing page and mode select', () => {
  test('landing page leads into a mode choice, solo keeps the rival tab', async ({ page }) => {
    await page.goto('/');
    await page.waitForFunction(
      () => document.querySelectorAll('#squad-pick-list .pick-card').length > 0,
      { timeout: 15000 }
    );

    await expect(page.locator('#landing-panel')).toBeVisible();
    await expect(page.locator('#landing-title')).toHaveText('Inazuma Showdown');
    await expect(page.locator('#mode-select-panel')).toBeHidden();
    await expect(page.locator('#squad-editor-panel')).toBeHidden();

    await page.click('#landing-play-btn');
    await expect(page.locator('#landing-panel')).toBeHidden();
    await expect(page.locator('#mode-select-panel')).toBeVisible();

    await page.click('#mode-solo-btn');
    await expect(page.locator('#mode-select-panel')).toBeHidden();
    await expect(page.locator('#squad-editor-panel')).toBeVisible();
    await expect(page.locator('#squad-side-tabs')).toBeVisible();
    // Both match-settings rows are meaningful solo — nothing to hide.
    await expect(page.locator('#ai-difficulty-row')).toBeVisible();
    await expect(page.locator('#half-length-row')).toBeVisible();
  });

  test('multiplayer shows your name, asks for the rival\'s, and both orders meet in one room', async ({ page }) => {
    await page.goto('/');
    await page.waitForFunction(
      () => document.querySelectorAll('#squad-pick-list .pick-card').length > 0,
      { timeout: 15000 }
    );
    await page.click('#landing-play-btn');
    await page.click('#mode-multi-btn');

    await expect(page.locator('#mode-multi-panel')).toBeVisible();
    const myName = await page.evaluate(() => window.__scene._myName());
    expect(myName).toMatch(/^\S+ \S+#\d{4}$/); // a generated guest name: two words and a tag
    await expect(page.locator('#mode-own-name')).toHaveText(myName);

    // No rival typed, or your own name: it says so and stays put.
    await page.click('#mode-multi-start-btn');
    await expect(page.locator('#mode-multi-error')).toContainText("rival's name");
    await page.fill('#mode-rival-input', myName.toUpperCase());
    await page.click('#mode-multi-start-btn');
    await expect(page.locator('#mode-multi-error')).toContainText('your own name');
    await expect(page.locator('#squad-editor-panel')).toBeHidden();

    // A name without its number isn't enough: same-named players are told apart by it.
    await page.fill('#mode-rival-input', 'Shadow Fang');
    await page.click('#mode-multi-start-btn');
    await expect(page.locator('#mode-multi-error')).toContainText('number');

    await page.fill('#mode-rival-input', '  Shadow   Fang # 2211 ');
    await page.click('#mode-multi-start-btn');
    await expect(page.locator('#squad-editor-panel')).toBeVisible();
    await expect(page.locator('#squad-side-tabs')).toBeHidden();
    const r = await page.evaluate(async (me) => {
      const { roomForPair } = await import('/src/network/network.js');
      return { room: window.__scene.roomCode, theirs: roomForPair('SHADOW fang#2211', me), label: document.getElementById('room-code').textContent };
    }, myName);
    expect(r.room).toBe(r.theirs); // the rival typing my name lands here too
    expect(r.label).toBe('vs Shadow Fang#2211');
    expect(await page.evaluate(() => window.__scene.uiMode)).toBe('multiplayer');
    await expect(page.locator('#squad-status')).toContainText('Not connected yet — waiting for Shadow Fang#2211');
    // The editor says who you're about to play, and who you are.
    await expect(page.locator('#mp-rival-banner')).toContainText('⏳ Waiting for Shadow Fang#2211…');
    await expect(page.locator('#mp-rival-banner')).toContainText(`You are ${myName}`);
    await page.evaluate(() => { const s = window.__scene; s.net.hasPeer = () => true; s.net.peerCount = () => 1; s._renderNetStatus(); });
    await expect(page.locator('#mp-rival-banner')).toHaveText(/👥 vs Shadow Fang#2211 — connected/);
    await expect(page.locator('#mp-rival-banner')).toHaveClass(/is-connected/);

    // The rival's name is remembered for the next visit (every match ends in a reload).
    await page.click('#squad-back-btn');
    await page.reload();
    await page.waitForFunction(() => document.querySelectorAll('#squad-pick-list .pick-card').length > 0, { timeout: 15000 });
    await page.click('#landing-play-btn');
    await page.click('#mode-multi-btn');
    await expect(page.locator('#mode-rival-input')).toHaveValue('Shadow Fang#2211');
    expect(await page.evaluate(() => window.__scene._myName())).toBe(myName);
  });

  test('multiplayer hides AI difficulty entirely, and half length only for the host', async ({ page }) => {
    await page.goto('/');
    await page.waitForFunction(
      () => document.querySelectorAll('#squad-pick-list .pick-card').length > 0,
      { timeout: 15000 }
    );
    await page.click('#landing-play-btn');
    await page.click('#mode-multi-btn');
    await page.fill('#mode-rival-input', 'Test Rival#0001');
    await page.click('#mode-multi-start-btn');

    // No AI plays in multiplayer, so its difficulty has nothing to affect.
    await expect(page.locator('#ai-difficulty-row')).toBeHidden();
    // Alone in the room, we're the provisional host — half length is ours to set.
    expect(await page.evaluate(() => window.__scene.role)).toBe('A');
    await expect(page.locator('#half-length-row')).toBeVisible();

    // Simulate a peer whose id sorts first, flipping us to the guest — same
    // technique networking.spec.js's own role-sync regression test uses.
    await page.evaluate(() => {
      const s = window.__scene;
      s.net.isHost = () => false;
      s._syncRoleFromNet();
    });
    expect(await page.evaluate(() => window.__scene.role)).toBe('B');
    await expect(page.locator('#half-length-row')).toBeHidden();
  });
});

test.describe('half length selection', () => {
  test('changing it before kickoff updates the pre-match clock, default is 3 minutes', async ({ page }) => {
    await page.goto('/');
    await page.waitForFunction(
      () => document.querySelectorAll('#squad-pick-list .pick-card').length > 0,
      { timeout: 15000 }
    );
    await page.click('#landing-play-btn');
    await page.click('#mode-solo-btn');

    expect(await page.locator('#half-length-select').inputValue()).toBe('3');
    expect(await page.evaluate(() => window.__scene.matchClock.secondsRemaining)).toBe(180);

    await page.selectOption('#half-length-select', '7');
    expect(await page.evaluate(() => window.__scene.halfLengthS)).toBe(420);
    expect(await page.evaluate(() => window.__scene.matchClock.secondsRemaining)).toBe(420);
  });
});

test.describe('back from the squad editor to the menu', () => {
  async function toModeSelect(page) {
    await page.goto('/');
    await page.waitForFunction(
      () => document.querySelectorAll('#squad-pick-list .pick-card').length > 0,
      { timeout: 15000 }
    );
    await page.click('#landing-play-btn');
  }

  test('the Menu button returns to mode select and the squad you built is still there', async ({ page }) => {
    await toModeSelect(page);
    await page.click('#mode-solo-btn');
    await page.click('#pitch-randomize-btn');
    const built = await page.evaluate(() => [...window.__scene.squadSlots]);

    await page.click('#squad-back-btn');
    await expect(page.locator('#squad-editor-panel')).toBeHidden();
    await expect(page.locator('#mode-select-panel')).toBeVisible();

    // Picking another mode and coming back keeps the work.
    await page.click('#mode-solo-btn');
    await expect(page.locator('#squad-editor-panel')).toBeVisible();
    expect(await page.evaluate(() => [...window.__scene.squadSlots])).toEqual(built);
  });

  test('from a tournament setup it goes back to mode select without starting anything', async ({ page }) => {
    await toModeSelect(page);
    await page.click('#mode-tournament-btn');
    await page.click('[data-tournament-action="setup-continue"]');
    await expect(page.locator('#squad-editor-panel')).toBeVisible();

    await page.click('#squad-back-btn');
    await expect(page.locator('#mode-select-panel')).toBeVisible();
    await expect(page.locator('#squad-editor-panel')).toBeHidden();
    expect(await page.evaluate(() => window.__scene.activeTournament)).toBeNull();

    // Switching to solo afterwards restores the solo-only Rival tab.
    await page.click('#mode-solo-btn');
    await expect(page.locator('#squad-side-tabs')).toBeVisible();
  });

  test('backing out after confirming in multiplayer withdraws the squad and re-enables Confirm', async ({ page }) => {
    await toModeSelect(page);
    await page.click('#mode-multi-btn');
    await page.fill('#mode-rival-input', 'Test Rival#0001');
    await page.click('#mode-multi-start-btn');
    await page.click('#pitch-randomize-btn');
    await page.evaluate(() => {
      const s = window.__scene;
      s.__sent = [];
      s.net.sendSquad = (d) => { s.__sent.push(d); };
    });
    await page.click('#confirm-squad-btn');
    await expect(page.locator('#confirm-squad-btn')).toBeDisabled();
    expect(await page.evaluate(() => window.__scene._squadRetryTimer)).not.toBeNull();

    await page.click('#squad-back-btn');
    const state = await page.evaluate(() => {
      const s = window.__scene;
      return { confirmed: s.mySquadConfirmed, payload: s.mySquadPayload, timer: s._squadRetryTimer, last: s.__sent.at(-1) };
    });
    expect(state.confirmed).toBe(false);
    expect(state.payload).toBeNull();
    expect(state.timer).toBeNull();
    expect(state.last).toEqual({ retracted: true });
    await expect(page.locator('#mode-select-panel')).toBeVisible();

    // Coming back, the squad is intact and can be confirmed again.
    await page.fill('#mode-rival-input', 'Test Rival#0001');
    await page.click('#mode-multi-start-btn');
    await expect(page.locator('#confirm-squad-btn')).toBeEnabled();
  });

  test('an opponent retracting their squad clears it, so the match cannot start against them', async ({ page }) => {
    await toModeSelect(page);
    await page.click('#mode-multi-btn');
    await page.fill('#mode-rival-input', 'Test Rival#0001');
    await page.click('#mode-multi-start-btn');
    await page.click('#pitch-randomize-btn');
    await page.evaluate(() => {
      const s = window.__scene;
      s._onRemoteSquad({ starterIds: s.squadSlots.filter(Boolean), benchIds: [], formation: s.chosenFormation });
    });
    expect(await page.evaluate(() => window.__scene.remoteSquadPayload)).not.toBeNull();

    await page.evaluate(() => window.__scene._onRemoteSquad({ retracted: true }));
    expect(await page.evaluate(() => window.__scene.remoteSquadPayload)).toBeNull();
    await page.click('#confirm-squad-btn');
    await page.waitForTimeout(300);
    expect(await page.evaluate(() => window.__scene.matchStarted)).toBe(false);
  });
});

test.describe('info icons', () => {
  test('clicking one opens the shared modal with its own title and body, closing hides it', async ({ page }) => {
    await page.goto('/');
    await page.waitForFunction(
      () => document.querySelectorAll('#squad-pick-list .pick-card').length > 0,
      { timeout: 15000 }
    );
    await page.click('#landing-play-btn');
    await page.click('#mode-solo-btn');

    // Several info icons exist across the app (including inside panels that
    // are hidden right now, like the in-match Team panel) — target one
    // that's actually visible on screen: the squad editor's own.
    await expect(page.locator('#info-modal')).toBeHidden();
    await page.locator('#squad-editor-panel .info-icon').first().click();
    await expect(page.locator('#info-modal')).toBeVisible();
    const title = await page.locator('#info-modal-title').textContent();
    expect(title?.length).toBeGreaterThan(0);
    const body = await page.locator('#info-modal-body').textContent();
    expect(body?.length).toBeGreaterThan(0);

    await page.click('#info-modal-close');
    await expect(page.locator('#info-modal')).toBeHidden();
  });
});
