# Inazuma Clone — Prototype

A real-time PvP football game skeleton, styled after Inazuma Eleven,
playable from the browser (mobile and desktop), controlled with the
pointer (mouse or finger), with **peer-to-peer** connectivity between the
two players (no server of its own) using
[Trystero](https://github.com/dmotz/trystero) over WebRTC.

## Try it

```bash
npm install
npm run dev
```

This opens the game at `http://localhost:5173`. To try it with two people:

1. Both open the site and choose **👥 Multiplayer**. Each of you sees your
   own name with a 4-digit number, like `Spider Veil#2169` (a guest name
   made from supertechnique words, or your username if you're signed in).
2. Each of you types the *other's* name and number and presses Continue.
   You both land in the same room (the pair of names makes it; no server
   is involved).
3. As soon as the two browsers connect over WebRTC, one of them
   automatically becomes the "host" (the one who simulates the match
   physics) and the other the "client" (who only sends their movement
   intent). The code decides this on its own — nobody has to choose.

You can also try it solo by opening the URL in two tabs, or on your
computer plus your phone (using the local IP, thanks to `host: true` in
`vite.config.js`).

## Accounts and deploying (Firebase)

Accounts are optional: without Firebase settings the game runs exactly the
same, with every player a guest and the profile kept in the browser. With
them, players can sign in with Google or email, pick a username
(`Name#1234`), and their saved squads, record and trophies follow them to
any device, as do their tournament and story progress and their
language. Only that lives in Firebase; multiplayer still runs peer to peer.

What's where:
- `src/account/` — sign-in, the account panel, profile sync, guest names.
- `firestore.rules` — who may read and write what (each player only their
  own profile; a username+number can only be claimed once).
- `firebase.json` / `.firebaserc` — hosting (the built `dist/`) and rules.
- `.env.example` — the settings the site needs; your real values go in
  `.env.local`, which is gitignored.

One-time setup:
1. In the [Firebase console](https://console.firebase.google.com/) create a
   project (the free Spark plan is enough), then:
   - **Authentication → Sign-in method:** enable *Google* and
     *Email/Password*.
   - **Firestore Database:** create it (production mode; the rules come
     from this repo).
   - **Project settings → Your apps:** add a *Web app* and copy its config.
2. Copy `.env.example` to `.env.local` and fill in the four values: just
   the text between the quotes in Firebase's snippet, with no quotes,
   commas or `https://` (e.g. `VITE_FIREBASE_AUTH_DOMAIN=inazuma-showdown.firebaseapp.com`).
3. Put your project id in `.firebaserc` (replacing
   `your-firebase-project-id`).
4. `npx firebase login` (once per computer).

Deploying, from your PC:

```bash
npm run deploy        # builds, then uploads the site and firestore.rules
npm run deploy:rules  # just the rules
```

The site is then at `https://<project-id>.web.app`. If you add your own
domain, also add it under Authentication → Settings → Authorized domains,
or Google sign-in won't work there.

Netlify PR previews keep working: add the same four `VITE_FIREBASE_*`
values under the Netlify site's *Environment variables* (without them a
preview simply runs without accounts), then redeploy, since the values are
built into the site. Email sign-in works on every preview. Google sign-in
only works on addresses listed under Authentication → Settings →
Authorized domains, and Firebase takes no wildcards: to try Google on a
preview, add that preview's exact address (e.g.
`deploy-preview-32--inazuma-showdown.netlify.app`).

The Firebase config values aren't secret — they end up in the public site
bundle, as on any Firebase site. What protects the data is
`firestore.rules`. To check the rules after deploying, use the console's
**Firestore → Rules → Rules Playground**: a signed-in user reading
`users/<their uid>` is allowed, reading `users/<someone else>` is denied,
and creating `usernames/mark#3128` with `{uid: <their uid>}` is allowed only
while it doesn't exist.

## Languages

The interface is in English, Spanish, French, German and Portuguese
(`src/i18n/`). English is the source: every string in the code and in
`index.html` is written in English, and that text is the key into
`es.js`, `fr.js`, `de.js` and `pt.js`. To translate a new string, wrap it
in `tr('…')` in the code (static HTML needs nothing) and add the same
English text with its translation to each of the four files. Anything
missing just shows in English. `tests/i18n.spec.js` checks that all four
have the same keys and `{placeholders}`.

## Running the tests

```bash
npm test
```

This runs the Playwright suite in `tests/` against a real browser (it
starts the dev server for you). It covers kickoffs and goal sensors,
drawing/dragging paths and tap-to-pass, the squad editor (formations,
randomizers, pagination), and the AI difficulty ladder.

## How it's organized

- `src/main.js` — boots Phaser and configures the physics engine
  (Matter.js).
- `src/scenes/GameScene.js` — the pitch, the players, the ball, pointer
  control, and the logic for who simulates what (host vs. client).
- `src/network/network.js` — the P2P connection: shared room, host
  election, and the two message channels (`input` and `state`).

## How the network architecture works (summary)

- **Host**: runs the real physics (Matter.js), applies both players'
  inputs, and broadcasts the resulting state (ball and player positions)
  to the opponent about 20 times per second.
- **Client**: doesn't simulate its own physics — it only sends its input
  (which direction it wants to move) and draws whatever the host tells
  it, smoothing movement through interpolation so it doesn't look jumpy.
- Who becomes host is decided by comparing the two peers' IDs (the lower
  one wins) — it's deterministic, so both browsers always reach the same
  conclusion without explicitly negotiating anything.

## Built with

Runtime dependencies:

- **[Phaser 3](https://phaser.io/)** (MIT) — the game framework: canvas
  rendering, the scene/update loop, pointer input and the text objects the
  on-pitch names are drawn with. It bundles
  **[Matter.js](https://brm.io/matter-js/)** (MIT) as its physics engine,
  which is what actually simulates the ball and the players.
- **[Trystero](https://github.com/dmotz/trystero)** (MIT) — the WebRTC
  peer-to-peer layer: room joining, peer discovery and the data channels
  the `input`/`state` messages travel over, so two players connect
  directly without this project running a game server of its own.
- **[nes.css](https://nostalgic-css.github.io/NES.css/)** (MIT) — the
  retro pixel UI kit the HUD, menus and squad editor are built out of.

Build and test tooling:

- **[Vite](https://vite.dev/)** (MIT) — dev server and production bundler.
- **[Playwright](https://playwright.dev/)** (Apache-2.0) — drives a real
  browser for the end-to-end suite in `tests/`.

Exact pinned versions live in `package.json` and `package-lock.json`.

## Data and assets

- **Fonts** — [Press Start 2P](https://fonts.google.com/specimen/Press+Start+2P),
  [Pixelify Sans](https://fonts.google.com/specimen/Pixelify+Sans) and
  [Jersey 10](https://fonts.google.com/specimen/Jersey+10), loaded from
  Google Fonts under the
  [SIL Open Font License 1.1](https://openfontlicense.org/).
- **Player and team data** (`roster.json`, `teams.json`) — derived from
  the [`AlejandroSuarezCampos/InazumaElevenAPI`](https://github.com/AlejandroSuarezCampos/InazumaElevenAPI)
  project and its own upstream source, `zukan.inazuma.jp` (the
  franchise's official character database). What was taken, what was
  deliberately left alone, and how it was cleaned and recomputed is
  documented in [`CHANGELOG.md`](./CHANGELOG.md). That data is not
  covered by this project's license — see below.

## Everything else

Every feature added, data source processed, bug fixed, and design
decision made along the way — plus the current known limitations and
suggested next steps — lives in [`CHANGELOG.md`](./CHANGELOG.md).

## License

The code in this repository is released under the
[MIT License](./LICENSE) — copyright (c) 2026 Langoyo. Fork it, modify
it, build something else out of it; just keep the copyright notice.

That covers this project's **own source code**. It deliberately does not
extend to:

- The third-party libraries listed above, each of which keeps its own
  license.
- The fonts, which are under the SIL Open Font License.
- **Inazuma Eleven itself.** This is an unofficial, non-commercial fan
  prototype, not affiliated with, authorized by or endorsed by Level-5.
  Character names, team names and the statistics derived from them
  remain the property of their respective owners. None of that is this
  project's to license, and the MIT grant above doesn't attempt to. If
  you fork this or deploy it somewhere, that side of it is yours to
  think about.
