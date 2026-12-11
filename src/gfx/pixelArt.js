// Pixel-art textures for the match, painted in code at load time: the
// footballers (with their run cycle), the ball, the pitch and goals, and the
// little markers/rings the effects use. Nothing here touches game state —
// GameScene calls ensurePixelTextures(scene, layout) once and then just
// refers to the texture keys below.
//
// One art pixel is ART_SCALE world pixels; the sprites are drawn with
// setScale(ART_SCALE) and Phaser's pixelArt mode keeps them crisp.

export const ART_SCALE = 2;

// ---- footballer ------------------------------------------------------------
// 12×17, drawn after the DS games' players: a big head (half the height), a
// short body, dark outlines and two-tone shading. Like the games, players
// face eight ways: five views are drawn (DIRS) and the left-hand ones are
// the right-hand views mirrored. Every texture holds one frame per view and
// step of the run cycle, named "<view>_<step>" (playerFrame).
// Layers, all cut from the same maps so they line up:
//   base    — outline, skin (s/S), eyes (e), mouth (m), boots (b/B)
//   shirt   — the jersey (k/K above the shorts)
//   sleeves — v/V
//   shorts  — w/W
//   socks   — k/K below the shorts
//   hair    — one of HAIR_STYLES, with its own outline (so each style has
//             its own silhouette), white/grey tinted with the player's hair colour
// The kit layers are white with shading, tinted per team kit (see
// src/data/kits.json and GameScene._paintPlayer).
export const PLAYER_W = 12, PLAYER_H = 17;
export const PLAYER_FRAMES = ['idle', 'run1', 'run2', 'run3'];
// The run cycle plays run1 → run2 → run3 → run2.
export const RUN_CYCLE = ['run1', 'run2', 'run3', 'run2'];
// The five drawn views: towards the camera (d), the front diagonal (dr),
// side on (r), the back diagonal (ur) and away from the camera (u).
export const DIRS = ['d', 'dr', 'r', 'ur', 'u'];
/** A texture frame: one view at one step of the run cycle. */
export const playerFrame = (dir, step) => `${dir}_${step}`;

// Rows 0–8 are the head; the jersey runs from row 9 to the shorts.
const HEAD_ROWS = 9, JERSEY_END = 13;
// Heads (rows 0–8) per view; the back diagonal shows the back of the head.
const FACES = {
  dr: [
    '............',
    '............',
    '...oooooo...',
    '..osssssso..',
    '.osssssssso.',
    '.osssesseso.',
    '.oSssesseso.',
    '..oSsssssso.',
    '...ooSssoo..',
  ],
  d: [
    '............',
    '............',
    '...oooooo...',
    '..osssssso..',
    '.osssssssso.',
    '.ossessesso.',
    '.oSsessesSo.',
    '..osssssso..',
    '...ooSSoo...',
  ],
  r: [
    '............',
    '............',
    '...oooooo...',
    '..osssssso..',
    '..osssssssso',
    '..osssssseso',
    '..oSssssseso',
    '...oSsssssso',
    '....ooSssoo.',
  ],
  u: [
    '............',
    '............',
    '...oooooo...',
    '..osssssso..',
    '.osssssssso.',
    '.osssssssso.',
    '.oSssssssSo.',
    '..oSssssSo..',
    '...oossoo...',
  ],
};
FACES.ur = FACES.u;
// Bodies (rows 9–16): side-on for the side and diagonal views, square-on
// (feet alternating) for the front and back.
const BODIES = {
  side: {
    idle: [
      '..okkkkkko..',
      '.ovkkkkkkvo.',
      '.osKkkkkkso.',
      '..oKKKKKKo..',
      '..owwwwwwo..',
      '..owWooWwo..',
      '...oko.oko..',
      '..oBbo.oBbo.',
    ],
    run1: [
      '..okkkkkkvo.',
      '.ovkkkkkkso.',
      'osKkkkkkko..',
      '..oKKKKKKo..',
      '..owwwwwwo..',
      '.owWo.owwo..',
      '.oko...okoo.',
      '.oBbo...obb.',
    ],
    run2: [
      '..okkkkkko..',
      '..ovkkkkko..',
      '..osKkkkko..',
      '..oKKKKKKo..',
      '..owwwwwwo..',
      '...owwwwo...',
      '....okoko...',
      '....obobbo..',
    ],
    run3: [
      '.sokkkkkko..',
      '.ovkkkkkkvo.',
      '..okkkkkkso.',
      '..oKKKKKKo..',
      '..owwwwwwo..',
      '..owwo.owWo.',
      '.oko....oko.',
      'oBbo....oBbo',
    ],
  },
  vert: {
    idle: [
      '..okkkkkko..',
      '.ovkkkkkkvo.',
      '.osKkkkkKso.',
      '..oKKKKKKo..',
      '..owwwwwwo..',
      '..owWooWwo..',
      '..oko..oko..',
      '.oBbo..oBbo.',
    ],
    run1: [
      '..okkkkkko..',
      '.ovkkkkkkvo.',
      '.osKkkkkKso.',
      '..oKKKKKKo..',
      '..owwwwwwo..',
      '..owWooWwo..',
      '..oko..obbo.',
      '.oBbo.......',
    ],
    run2: [
      '..okkkkkko..',
      '.ovkkkkkkvo.',
      '.osKkkkkKso.',
      '..oKKKKKKo..',
      '..owwwwwwo..',
      '..owWooWwo..',
      '..oko..oko..',
      '.oBbo..oBbo.',
    ],
    run3: [
      '..okkkkkko..',
      '.ovkkkkkkvo.',
      '.osKkkkkKso.',
      '..oKKKKKKo..',
      '..owwwwwwo..',
      '..owWooWwo..',
      '.obbo..oko..',
      '.......oBbo.',
    ],
  },
};
const DIR_BODY = { d: 'vert', u: 'vert', dr: 'side', r: 'side', ur: 'side' };
const PLAYER_MAPS = Object.fromEntries(DIRS.flatMap((d) => PLAYER_FRAMES.map((f) => [playerFrame(d, f), [...FACES[d], ...BODIES[DIR_BODY[d]][f]]])));
// Spiky, long and short, each in every view. Which one a player gets comes
// from their id (GameScene._applyHair), so a team is not eleven copies of
// one haircut.
const HAIR_STYLES = [
  {
    dr: [
      '...o.o.o....',
      '..ohohohoo..',
      '.ohhLhhhhhoo',
      'ohhLhhhhhhho',
      'ohhhhhhhhhho',
      'oHhhhh.hh.o.',
      'oHHh........',
      '.oHo........',
      '..o.........',
    ],
    d: [
      '...o.oo.o...',
      '..ohohhoho..',
      '.ohhLhhhhho.',
      'ohhLhhhhhhho',
      'ohhhhhhhhhho',
      'oHh......hHo',
      'oHH......HHo',
      '.oo......oo.',
    ],
    u: [
      '...o.oo.o...',
      '..ohohhoho..',
      '.ohhLhhhhho.',
      'ohhLhhhhhhho',
      'ohhhhhhhhhho',
      'ohhhhhhhhhho',
      'oHhhhhhhhhHo',
      '.oHHhhhhHHo.',
      '..ooHHHHoo..',
    ],
    ur: [
      '...o.o.o....',
      '..ohohohoo..',
      '.ohhLhhhhhoo',
      'ohhLhhhhhhho',
      'ohhhhhhhhhho',
      'ohhhhhhhhho.',
      'oHhhhhhhho..',
      '.oHHhhhHo...',
      '..ooHHoo....',
    ],
    r: [
      '...o.o.o....',
      '..ohohohoo..',
      '.ohhLhhhhhoo',
      'ohhLhhhhhhho',
      'ohhhhhhhhho.',
      'oHhhhhh.....',
      'oHHhhh......',
      '.oHHo.......',
      '..oo........',
    ],
  },
  {
    dr: [
      '............',
      '...oooooo...',
      '..ohhhhhhoo.',
      '.ohhLLhhhhho',
      '.ohLhhhhhhho',
      'ohhhhhh.hho.',
      'oHhhh.......',
      'oHHho.......',
      'oHHo........',
      'ooo.........',
    ],
    d: [
      '............',
      '...oooooo...',
      '..ohhhhhho..',
      '.ohhLLhhhho.',
      '.ohLhhhhhho.',
      'ohh......hho',
      'oHh......hHo',
      'oHHo....oHHo',
      'oHo......oHo',
      'oo........oo',
    ],
    u: [
      '............',
      '...oooooo...',
      '..ohhhhhho..',
      '.ohhLLhhhho.',
      '.ohLhhhhhho.',
      'ohhhhhhhhhho',
      'oHhhhhhhhhHo',
      'oHHhhhhhhHHo',
      'oHHhhhhhhHHo',
      'ooHHHHHHHHoo',
    ],
    ur: [
      '............',
      '...oooooo...',
      '..ohhhhhhoo.',
      '.ohhLLhhhhho',
      '.ohLhhhhhhho',
      'ohhhhhhhhho.',
      'oHhhhhhhho..',
      'oHHhhhhho...',
      'oHHhhhho....',
      'ooHHHHoo....',
    ],
    r: [
      '............',
      '...oooooo...',
      '..ohhhhhhoo.',
      '.ohhLLhhhhho',
      '.ohLhhhhhho.',
      'ohhhhhh.....',
      'oHhhhh......',
      'oHHhho......',
      'oHHho.......',
      'oooo........',
    ],
  },
  {
    dr: [
      '............',
      '............',
      '...oooooo...',
      '..ohhhLhhoo.',
      '.ohhLhhhhho.',
      '.oHhhhh.hho.',
      '.oHh........',
      '..o.........',
      '............',
    ],
    d: [
      '............',
      '............',
      '...oooooo...',
      '..ohhhLhho..',
      '.ohhLhhhhho.',
      '.oHh....hHo.',
      '.oH......Ho.',
      '..o......o..',
      '............',
    ],
    u: [
      '............',
      '............',
      '...oooooo...',
      '..ohhhLhho..',
      '.ohhLhhhhho.',
      '.oHhhhhhhHo.',
      '.oHHhhhhHHo.',
      '..oHHHHHHo..',
      '...oooooo...',
    ],
    ur: [
      '............',
      '............',
      '...oooooo...',
      '..ohhhLhhoo.',
      '.ohhLhhhhho.',
      '.oHhhhhhho..',
      '.oHHhhhho...',
      '..oHHHHo....',
      '...oooo.....',
    ],
    r: [
      '............',
      '............',
      '...oooooo...',
      '..ohhhLhhoo.',
      '.ohhLhhhhho.',
      '.oHhhhh.....',
      '.oHHh.......',
      '..oo........',
      '............',
    ],
  },
];
export const HAIR_STYLE_COUNT = HAIR_STYLES.length;
// A buzzcut: stubble hugging the skull, the face and ears left clear. Used
// by the kit previews (so the kit is what you look at), not in matches.
const BUZZ_HAIR = {
  d: ['............', '............', '...oooooo...', '..ohHhhHho..', '.ohHhhhhHho.', '.oH......Ho.'],
  dr: ['............', '............', '...oooooo...', '..ohHhhHho..', '.ohHhhhhhho.', '.oHh........'],
  r: ['............', '............', '...oooooo...', '..ohHhhHho..', '..ohhhhhhhho', '..oHhh......', '..oHh.......'],
  u: ['............', '............', '...oooooo...', '..ohHhhHho..', '.ohHhhhhHho.', '.oHhHhhHhHo.', '.oHhhhhhhHo.', '..oHhhhhHo..'],
};
BUZZ_HAIR.ur = BUZZ_HAIR.u;
const BASE_PAL = {
  o: '#1a1a2e', s: '#f6c9a0', S: '#d99a72', e: '#1e1e28', m: '#b0604a', b: '#2a2a2a', B: '#555555', g: '#c6ff4a',
};
// Tinted layers: light, shaded, and (hair only) a highlight brighter than the base.
const TINT_PAL = { k: '#ffffff', K: '#b4b4b4', h: '#d8d8d8', H: '#8f8f8f', L: '#ffffff' };

export const TEX = {
  plBase: 'px-pl-base', plKeeper: 'px-pl-keeper', plHair: 'px-pl-hair', plHairBuzz: 'px-pl-hair-buzz',
  plShirt: 'px-pl-shirt', plSleeves: 'px-pl-sleeves', plShorts: 'px-pl-shorts', plSocks: 'px-pl-socks',
  ball: 'px-ball', shadow: 'px-shadow', ring: 'px-ring', ellipse: 'px-ellipse', arrow: 'px-arrow',
  drop: 'px-drop', pitch: 'px-pitch',
};
/** The texture key of hair style `i` (0 is TEX.plHair itself). */
export const hairTexture = (i) => (i ? `${TEX.plHair}-${i}` : TEX.plHair);

/** A canvas texture holding `frames` (name → string rows) side by side, each
 *  drawn through `pick(char, row)` → a CSS colour or null for transparent. */
function sheet(scene, key, frames, pick) {
  if (scene.textures.exists(key)) return;
  const names = Object.keys(frames);
  const w = frames[names[0]][0].length, h = frames[names[0]].length;
  const tex = scene.textures.createCanvas(key, w * names.length, h);
  const ctx = tex.getContext();
  names.forEach((name, i) => {
    frames[name].forEach((row, y) => [...row].forEach((c, x) => {
      const col = pick(c, y);
      if (col) { ctx.fillStyle = col; ctx.fillRect(i * w + x, y, 1, 1); }
    }));
    tex.add(name, 0, i * w, 0, w, h);
  });
  tex.refresh();
}

const isJersey = (c, y) => (c === 'k' || c === 'K') && y < JERSEY_END;
const isSock = (c, y) => (c === 'k' || c === 'K') && y >= JERSEY_END;
const shadeOf = (c) => (c === c.toUpperCase() ? TINT_PAL.K : TINT_PAL.k);

function makePlayers(scene) {
  const base = (c) => BASE_PAL[c] && c !== 'g' ? BASE_PAL[c] : null;
  sheet(scene, TEX.plBase, PLAYER_MAPS, base);
  // Keepers: the same body with gloves on (the hands, below the head).
  sheet(scene, TEX.plKeeper, PLAYER_MAPS, (c, y) => (c === 's' && y >= HEAD_ROWS ? BASE_PAL.g : base(c)));
  sheet(scene, TEX.plShirt, PLAYER_MAPS, (c, y) => (isJersey(c, y) ? shadeOf(c) : null));
  sheet(scene, TEX.plSleeves, PLAYER_MAPS, (c) => (c === 'v' || c === 'V' ? shadeOf(c) : null));
  sheet(scene, TEX.plShorts, PLAYER_MAPS, (c) => (c === 'w' || c === 'W' ? shadeOf(c) : null));
  sheet(scene, TEX.plSocks, PLAYER_MAPS, (c, y) => (isSock(c, y) ? shadeOf(c) : null));
  // Hair doesn't move with the run cycle: one picture per view.
  const pad = (rows) => [...rows, ...Array(PLAYER_H - rows.length).fill('.'.repeat(PLAYER_W))];
  const hairSheet = (key, views) => {
    const frames = Object.fromEntries(DIRS.flatMap((d) => PLAYER_FRAMES.map((f) => [playerFrame(d, f), pad(views[d])])));
    sheet(scene, key, frames, (c) => (c === 'o' ? BASE_PAL.o : TINT_PAL[c] && 'hHL'.includes(c) ? TINT_PAL[c] : null));
  };
  HAIR_STYLES.forEach((views, i) => hairSheet(hairTexture(i), views));
  hairSheet(TEX.plHairBuzz, BUZZ_HAIR);
}

// ---- ball --------------------------------------------------------------------
// 10×10, the classic black patches on white, four frames that roll the
// patches round so the ball spins as it moves.
export const BALL_N = 10, BALL_FRAMES = 4;
function makeBall(scene) {
  if (scene.textures.exists(TEX.ball)) return;
  const N = BALL_N, C = (N - 1) / 2, R = N / 2 - 0.2;
  const patches = [[0, 1], [4, 2], [8, 1], [2, 5], [6, 4], [10, 6], [0, 8], [4, 7], [8, 8]]; // (u, v) on a 12-wide band
  const tex = scene.textures.createCanvas(TEX.ball, N * BALL_FRAMES, N);
  const ctx = tex.getContext();
  for (let f = 0; f < BALL_FRAMES; f++) {
    for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
      const d = Math.hypot(x - C, y - C);
      if (d > R) continue;
      let col;
      if (d > R - 1.05) col = '#28282f';
      else {
        const u = (x + f * 3) % 12;
        const black = patches.some(([pu, pv]) => ((u - pu + 12) % 12) <= 1 && (y - pv === 0 || y - pv === 1));
        col = black ? '#222228' : (x + y > N + 1 ? '#e6e6e6' : '#ffffff');
      }
      ctx.fillStyle = col; ctx.fillRect(f * N + x, y, 1, 1);
    }
    tex.add(`b${f}`, 0, f * N, 0, N, N);
  }
  tex.refresh();
}

// ---- markers -------------------------------------------------------------------
/** Pixels of an ellipse outline (rx, ry in art px) centred in a w×h grid. */
function ellipsePixels(w, h, rx, ry) {
  const cx = (w - 1) / 2, cy = (h - 1) / 2, out = new Set();
  for (let a = 0; a < Math.PI * 2; a += 0.01) out.add(`${Math.round(cx + rx * Math.cos(a))},${Math.round(cy + ry * Math.sin(a))}`);
  return [...out].map((s) => s.split(',').map(Number));
}
function shape(scene, key, w, h, draw) {
  if (scene.textures.exists(key)) return;
  const tex = scene.textures.createCanvas(key, w, h);
  draw(tex.getContext());
  tex.refresh();
}
function makeMarkers(scene) {
  // A soft-edged shadow under each player and the ball.
  shape(scene, TEX.shadow, 8, 3, (ctx) => {
    ctx.fillStyle = 'rgba(0,0,0,0.35)';
    ctx.fillRect(1, 0, 6, 3); ctx.fillRect(0, 1, 8, 1);
  });
  // A white ring (tinted per use): technique and save bursts.
  shape(scene, TEX.ring, 16, 16, (ctx) => {
    ctx.fillStyle = '#ffffff';
    for (const [x, y] of ellipsePixels(16, 16, 7, 7)) ctx.fillRect(x, y, 1, 1);
  });
  // The flattened ring under the feet of the player you're steering.
  shape(scene, TEX.ellipse, 13, 5, (ctx) => {
    ctx.fillStyle = '#ffffff';
    for (const [x, y] of ellipsePixels(13, 5, 6, 2)) ctx.fillRect(x, y, 1, 1);
  });
  // The little arrow bobbing over the ball carrier (tinted gold).
  shape(scene, TEX.arrow, 7, 5, (ctx) => {
    const rows = ['ooooooo', 'oxxxxxo', '.oxxxo.', '..oxo..', '...o...'];
    rows.forEach((r, y) => [...r].forEach((c, x) => {
      if (c === '.') return;
      ctx.fillStyle = c === 'o' ? '#5a4500' : '#ffffff'; ctx.fillRect(x, y, 1, 1);
    }));
  });
  // A bead of sweat: shows over a tired player. o = outline, b = water, w = glint.
  shape(scene, TEX.drop, 5, 7, (ctx) => {
    const rows = ['..o..', '..o..', '.obo.', 'obbbo', 'obwbo', 'obbbo', '.ooo.'];
    const col = { o: '#1d3f8f', b: '#7fd0ff', w: '#ffffff' };
    rows.forEach((r, y) => [...r].forEach((c, x) => { if (c === '.') return; ctx.fillStyle = col[c]; ctx.fillRect(x, y, 1, 1); }));
  });
}

/** How each drawn pitch looks: field and apron band colours (light, dark),
 *  line colour, speckle strength and an optional painter for anything more
 *  (it gets fill(col,x,y,w,h), a seeded rnd(), the size W×H and the field's
 *  rows top..top+FH). The non-classic ones take their colours from the
 *  pitches on the DS games' 2D maps. */
const PITCH_THEMES = {
  classic: { field: ['#2f8f47', '#2a8342'], apron: ['#1e6633', '#1b5e2f'], line: '#f2f2f2', speckle: 0.10 },
  // Alius Academy's Genesis field: blue panels, a lighter X and a glow in the
  // middle, a dark frame with lights behind the goals.
  genesis: {
    field: ['#4890e0', '#4890e0'], apron: ['#284858', '#284858'], line: '#c8e8f0', speckle: 0.05,
    extra({ fill, W, H, top, FH }) {
      const cx = W / 2, cy = top + FH / 2;
      for (let y = top; y < top + FH; y++) for (let x = 0; x < W; x++) {
        const u = (x - cx) / (W / 2), v = (y - cy) / (FH / 2);
        const xArm = Math.abs(Math.abs(u) - Math.abs(v)) < 0.22 && Math.abs(v) > 0.1;
        const glow = u * u + v * v * 2.6 < 0.16;
        if (xArm || glow) fill(((x + y) & 1) && (xArm !== glow) && Math.abs(Math.abs(u) - Math.abs(v)) > 0.17 ? '#4890e0' : '#58b0d8', x, y);
      }
      // The frame's lights, a row of them across each end.
      for (const y of [6, H - 8]) for (let x = 10; x < W; x += 24) fill('#c8e8f0', x, y, 4, 2);
    },
  },
  // Fuji Forest: a sand clearing lit from above, darker sand at the ends.
  fuji: {
    field: ['#d0c880', '#ccc47c'], apron: ['#a89c5c', '#a1955a'], line: '#f0ecc8', speckle: 0.08,
    extra({ fill, rnd, W, H, top, FH }) {
      // A soft shade off the lit patch, darker toward the touchlines.
      for (let y = top; y < top + FH; y++) for (let x = 0; x < W; x++) {
        const e = Math.min(x, W - 1 - x) / W;
        if (e < 0.08 && rnd() < 0.5 + (0.08 - e) * 6) fill('#b8ae6a', x, y);
      }
      // Scattered stones on the apron.
      for (let i = 0; i < 40; i++) { const x = Math.floor(rnd() * W), y = rnd() < 0.5 ? Math.floor(rnd() * (top - 6)) : top + FH + 4 + Math.floor(rnd() * (top - 6)); fill('#403830', x, y, 3, 2); fill('#909050', x, y, 2, 1); }
    },
  },
  // Umbrella Junior High: a dirt pitch with teal grass behind the goals.
  umbrella: {
    field: ['#a09048', '#9d8d46'], apron: ['#007860', '#00705a'], line: '#d8d0c0', speckle: 0.09,
    extra({ fill, rnd, W, H, top, FH }) {
      // Tufts of lighter grass on the apron.
      for (let i = 0; i < 120; i++) { const x = Math.floor(rnd() * W), y = rnd() < 0.5 ? Math.floor(rnd() * (top - 2)) : top + FH + 2 + Math.floor(rnd() * (top - 4)); fill('#2a9a6e', x, y, 2, 1); fill('#2a9a6e', x + 1, y - 1, 1, 1); }
    },
  },
};

// ---- pitch & goals -----------------------------------------------------------------
/** The whole ground, run-off included, at half resolution: mown stripes, a
 *  light speckle, chunky white markings and the two goal nets. World layout
 *  in: { fieldW, fieldH, runoff, goalHalfWidth, goalDepth, paW, paH, margin }.
 *  `margin` (world px) of surround is added on every side, for the camera to
 *  see past the pitch; the image's top-left is world (-margin, -runoff-margin). */
function makePitch(scene, L, key = TEX.pitch, theme = PITCH_THEMES.classic) {
  if (scene.textures.exists(key)) return key;
  const A = ART_SCALE;
  const W = Math.round(L.fieldW / A), top = Math.round(L.runoff / A), FH = Math.round(L.fieldH / A);
  const H = FH + top * 2, M = Math.round((L.margin || 0) / A);
  const tex = scene.textures.createCanvas(key, W + 2 * M, H + 2 * M);
  const ctx = tex.getContext();
  const fill = (col, x, y, w = 1, h = 1) => { ctx.fillStyle = col; ctx.fillRect(x, y, w, h); };
  // The surround the camera can see past the touchlines and the run-off:
  // the apron's darker band colour, speckled. Then everything else is drawn
  // offset by it.
  if (M) {
    fill(theme.apron[1], 0, 0, W + 2 * M, H + 2 * M);
    let s2 = 7654321;
    const r2 = () => ((s2 = (s2 * 1103515245 + 12345) & 0x7fffffff) / 0x7fffffff);
    for (let i = 0; i < (W + 2 * M) * (H + 2 * M) * 0.03; i++) fill(r2() < 0.5 ? `rgba(255,255,255,${theme.speckle})` : `rgba(0,0,0,${theme.speckle})`, Math.floor(r2() * (W + 2 * M)), Math.floor(r2() * (H + 2 * M)));
    ctx.translate(M, M);
  }

  // Bands every 40 art px (80 world): mown stripes on grass, flat for themes
  // whose two colours match. The apron behind each goal has its own pair.
  const BAND = 40;
  for (let y = 0; y < H; y++) {
    const onField = y >= top && y < top + FH;
    const light = Math.floor((y - top + BAND * 100) / BAND) % 2 === 0;
    // Off the field (the run-off behind each goal) it's one flat colour,
    // the same as the surround past it, so the outside reads as one piece.
    if (!onField) { fill(theme.apron[1], 0, y, W, 1); continue; }
    fill(light ? theme.field[0] : theme.field[1], 0, y, W, 1);
  }
  // Seeded noise (the same every load), used by the speckle and the extras.
  let seed = 1234567;
  const rnd = () => ((seed = (seed * 1103515245 + 12345) & 0x7fffffff) / 0x7fffffff);
  if (theme.extra) theme.extra({ fill, rnd, W, H, top, FH, ctx, M });
  // A light speckle so the ground isn't flat.
  for (let i = 0; i < W * H * 0.03; i++) {
    const x = Math.floor(rnd() * W), y = Math.floor(rnd() * H);
    fill(rnd() < 0.5 ? `rgba(255,255,255,${theme.speckle})` : `rgba(0,0,0,${theme.speckle})`, x, y);
  }

  const LINE = theme.line;
  const hline = (x0, x1, y) => fill(LINE, x0, y - 1, x1 - x0, 2);
  const vline = (x, y0, y1) => fill(LINE, x - 1, y0, 2, y1 - y0);
  const rect = (x0, y0, x1, y1) => { hline(x0, x1, y0 + 1); hline(x0, x1, y1); vline(x0 + 1, y0, y1); vline(x1, y0, y1); };
  const arc = (cx, cy, r, keep = () => true) => {
    for (let a = 0; a < Math.PI * 2; a += 0.004) for (const rr of [r, r - 1]) {
      const x = Math.round(cx + rr * Math.cos(a)), y = Math.round(cy + rr * Math.sin(a));
      if (x >= 0 && x < W && keep(x, y)) fill(LINE, x, y);
    }
  };
  const y0 = top, y1 = top + FH, cx = W / 2;
  if (theme.court === 'basketball') paintCourt({ fill, hline, vline, rect, arc, LINE, W, L, y0, y1, cx, FH });
  else {
  // Touchlines and goal lines, halfway line, centre circle and spot.
  rect(0, y0 - 1, W - 1, y1);
  hline(0, W, y0 + FH / 2);
  arc(cx - 0.5, y0 + FH / 2 - 0.5, Math.round(60 / A));
  fill(LINE, cx - 2, y0 + FH / 2 - 2, 4, 4);
  // Penalty areas, goal areas, spots and the arcs outside the box.
  const paW = Math.round(L.paW / A), paH = Math.round(L.paH / A);
  const gaW = Math.round(L.goalHalfWidth * 4 / A), gaH = Math.round(60 / A);
  const spot = Math.round(120 / A), dR = Math.round(100 / A); // the "D": spot 11m, radius 9.15m, box 16.5m
  for (const [line, dir] of [[y0, 1], [y1, -1]]) {
    const far = line + dir * paH, gFar = line + dir * gaH;
    rect(cx - paW / 2, Math.min(line, far), cx + paW / 2, Math.max(line, far));
    rect(cx - gaW / 2, Math.min(line, gFar), cx + gaW / 2, Math.max(line, gFar));
    const sy = line + dir * spot;
    fill(LINE, cx - 1, sy - 1, 3, 3);
    arc(cx - 0.5, sy, dR, (x, y) => (dir > 0 ? y > far + 1 : y < far - 1));
  }
  // Corner arcs.
  for (const [ccx, ccy] of [[0, y0], [W, y0], [0, y1], [W, y1]]) arc(ccx, ccy, 5, (x, y) => y >= y0 && y <= y1);
  }

  paintGoals(ctx, L);
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  tex.refresh();
  return key;
}

/** Basketball markings on the pitch (for the DS games' basketball court):
 *  boundary, halfway line and centre circle, and at each end the key (the
 *  field's penalty box, so fouls go by what's painted) with its free-throw
 *  circle, the three-point line, and a hoop and backboard on the goal line. */
function paintCourt({ fill, hline, vline, rect, arc, LINE, W, L, y0, y1, cx, FH }) {
  const A = ART_SCALE;
  rect(0, y0 - 1, W - 1, y1);
  hline(0, W, y0 + FH / 2);
  arc(cx - 0.5, y0 + FH / 2 - 0.5, Math.round(70 / A));
  arc(cx - 0.5, y0 + FH / 2 - 0.5, Math.round(26 / A));
  const paW = Math.round(L.paW / A), paH = Math.round(L.paH / A);
  const r3 = Math.round(W * 0.42), side = Math.round(cx - r3 * 0.94), hoopR = 4;
  for (const [line, dir] of [[y0, 1], [y1, -1]]) {
    const far = line + dir * paH;
    rect(cx - paW / 2, Math.min(line, far), cx + paW / 2, Math.max(line, far));
    // Free-throw circle, solid outside the key.
    arc(cx - 0.5, far, Math.round(paW / 2), (x, y) => (dir > 0 ? y >= far : y <= far));
    // Three-point line: straight from the baseline, then the arc round the hoop.
    const hy = line + dir * Math.round(30 / A);
    const cut = hy + dir * Math.sqrt(Math.max(0, r3 * r3 - (cx - side) ** 2));
    vline(side, Math.min(line, cut), Math.max(line, cut));
    vline(W - side, Math.min(line, cut), Math.max(line, cut));
    arc(cx - 0.5, hy, r3, (x, y) => (dir > 0 ? y >= cut : y <= cut) && x >= side && x <= W - side);
    // Backboard and hoop.
    fill(LINE, cx - 12, line + dir * 6 - 1, 24, 2);
    arc(cx - 0.5, hy, hoopR, () => true);
  }
}

/** The two goal nets, drawn onto a pitch-sized canvas (art pixels): a net
 *  (lightened ground with a grid) inside chunky white posts, reaching back
 *  from each goal line into the run-off. Shared by the classic pitch and the
 *  stadium fields, so the goals are the same size wherever you play. */
function paintGoals(ctx, L) {
  const A = ART_SCALE;
  const W = Math.round(L.fieldW / A), top = Math.round(L.runoff / A), FH = Math.round(L.fieldH / A);
  const fill = (col, x, y, w = 1, h = 1) => { ctx.fillStyle = col; ctx.fillRect(x, y, w, h); };
  const y0 = top, y1 = top + FH, cx = W / 2;
  const gw = Math.round(L.goalHalfWidth * 2 / A), gd = Math.round(L.goalDepth / A);
  for (const [line, dir] of [[y0, -1], [y1, 1]]) {
    const gx0 = Math.round(cx - gw / 2), gy0 = dir < 0 ? line - gd : line, gy1 = dir < 0 ? line : line + gd;
    fill('rgba(255,255,255,0.16)', gx0, gy0, gw, gy1 - gy0);
    for (let x = gx0 + 4; x < gx0 + gw; x += 4) fill('rgba(255,255,255,0.28)', x, gy0, 1, gy1 - gy0);
    for (let y = gy0 + 4; y < gy1; y += 4) fill('rgba(255,255,255,0.28)', gx0, y, gw, 1);
    fill('#ffffff', gx0 - 2, gy0, 2, gy1 - gy0);          // posts
    fill('#ffffff', gx0 + gw, gy0, 2, gy1 - gy0);
    fill('#ffffff', gx0 - 2, dir < 0 ? gy0 : gy1 - 2, gw + 4, 2); // back of the net
    fill('#ffffff', gx0 - 2, line - 2, gw + 4, 3);       // the goal line itself, thicker
  }
}

/** A stadium field: `image` (a top-down render of the pitch, run-off and
 *  `L.margin` of surround on every side) with the game's own goals drawn on
 *  it, as texture `key`. Same size and placement as TEX.pitch. */
export function makeFieldTexture(scene, key, image, L) {
  if (scene.textures.exists(key)) return key;
  const A = ART_SCALE;
  const M = Math.round((L.margin || 0) / A);
  const W = Math.round(L.fieldW / A) + 2 * M, H = Math.round(L.fieldH / A) + Math.round(L.runoff / A) * 2 + 2 * M;
  const tex = scene.textures.createCanvas(key, W, H);
  const ctx = tex.getContext();
  ctx.imageSmoothingEnabled = false;
  ctx.drawImage(image, 0, 0, W, H);
  ctx.translate(M, M);
  paintGoals(ctx, L);
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  tex.refresh();
  return key;
}

const BAYER4 = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];

/** A DS stadium redrawn in our pixel art. `image` is its low-resolution
 *  render (same layout as makeFieldTexture's); from it we only take colour:
 *  the painted lines are dropped, the ground is averaged into 12-art-px cells,
 *  reduced to a 4-colour palette and laid back down with ordered dithering,
 *  so glows, stripes and patches survive but pixels are crisp. Then our own
 *  markings (in the field's line colour, with its penalty `box`) and goals
 *  go on top, and the run-off and surround are one flat colour. */
export function makeRepaintedField(scene, key, image, L, box, court, opts = {}) {
  if (scene.textures.exists(key)) return key;
  const A = ART_SCALE;
  const W = Math.round(L.fieldW / A), top = Math.round(L.runoff / A), FH = Math.round(L.fieldH / A);
  const M = Math.round((L.margin || 0) / A), TW = W + 2 * M, TH = FH + 2 * top + 2 * M;
  const c = document.createElement('canvas'); c.width = TW; c.height = TH;
  const cx = c.getContext('2d'); cx.imageSmoothingEnabled = false; cx.drawImage(image, 0, 0, TW, TH);
  const px = cx.getImageData(0, 0, TW, TH).data;
  const at = (x, y) => { const i = (y * TW + x) * 4; return [px[i], px[i + 1], px[i + 2]]; };
  const lum = (p) => p[0] * 0.3 + p[1] * 0.59 + p[2] * 0.11;
  const avg = (list) => { const s = [0, 0, 0]; for (const p of list) for (let k = 0; k < 3; k++) s[k] += p[k]; return s.map((v) => v / Math.max(1, list.length)); };
  const hex = (p) => '#' + p.map((v) => Math.round(Math.max(0, Math.min(255, v))).toString(16).padStart(2, '0')).join('');
  // Ground colour cells over the field, ignoring line pixels (well above the
  // cell's median brightness).
  const CELL = 20, CW = Math.ceil(W / CELL), CH = Math.ceil(FH / CELL), cells = [], lines = [];
  for (let j = 0; j < CH; j++) for (let i = 0; i < CW; i++) {
    const ps = [];
    for (let y = j * CELL; y < Math.min(FH, (j + 1) * CELL); y++) for (let x = i * CELL; x < Math.min(W, (i + 1) * CELL); x++) ps.push(at(M + x, M + top + y));
    // The darker half of the cell, so line pixels (and the soft halo the
    // upscaled render leaves round them) don't tint the ground.
    const byLum = ps.map((p) => [lum(p), p]).sort((a, b) => a[0] - b[0]), med = byLum[byLum.length >> 1][0];
    cells.push(avg(byLum.slice(byLum.length >> 3, (byLum.length * 5) >> 3).map((e) => e[1])));
    for (const [l, p] of byLum) if (l > med + 45) lines.push(p);
  }
  // Soften the cells (a few 3×3 blur passes) so the ground changes gently.
  for (let pass = 0; pass < 3; pass++) {
    const prev = cells.map((p) => [...p]);
    for (let j = 0; j < CH; j++) for (let i = 0; i < CW; i++) {
      const acc = [0, 0, 0]; let n = 0;
      for (let dj = -1; dj <= 1; dj++) for (let di = -1; di <= 1; di++) {
        const ii = i + di, jj = j + dj; if (ii < 0 || jj < 0 || ii >= CW || jj >= CH) continue;
        const q = prev[jj * CW + ii]; for (let k = 0; k < 3; k++) acc[k] += q[k]; n++;
      }
      cells[j * CW + i] = acc.map((v) => v / n);
    }
  }
  // Four-colour palette (k-means over the cells).
  const sorted = [...cells].sort((a, b) => lum(a) - lum(b));
  let pal = [0, 1, 2, 3].map((k) => sorted[Math.floor((k + 0.5) * sorted.length / 4)]);
  for (let it = 0; it < 8; it++) {
    const groups = pal.map(() => []);
    for (const p of cells) { let b = 0, bd = 1e9; pal.forEach((q, k) => { const d = (p[0] - q[0]) ** 2 + (p[1] - q[1]) ** 2 + (p[2] - q[2]) ** 2; if (d < bd) { bd = d; b = k; } }); groups[b].push(p); }
    pal = pal.map((q, k) => (groups[k].length ? avg(groups[k]) : q));
  }
  pal.sort((a, b) => lum(a) - lum(b));
  const palL = pal.map(lum);
  const cl = cells.map(lum), mean = cl.reduce((a, b) => a + b, 0) / cl.length;
  const plain = Math.sqrt(cl.reduce((a, b) => a + (b - mean) ** 2, 0) / cl.length) < 4 && !court;
  // The run-off's colour, for it and everything past it.
  const out = [];
  for (let y = M + 4; y < M + top - 4; y += 3) for (let x = M; x < M + W; x += 3) out.push(at(x, y));
  const apronRGB = avg(out), apron = hex(apronRGB);
  // Detail behind the goals (flower beds, stones…): the run-off bands cut
  // into 6-art-px cells. For a field marked `runoff`, they're repainted the same way
  // as the field (their own 4-colour palette, dithered); if not, the run-off
  // is the flat apron colour. Either way everything off the field then gets
  // a pixel static so it isn't dead flat.
  const RC = 6, RW = Math.ceil(W / RC), RH = Math.ceil(top / RC), rcells = [];
  for (const y0 of [0, top + FH]) for (let j = 0; j < RH; j++) for (let i = 0; i < RW; i++) {
    const ps = [];
    for (let y = j * RC; y < Math.min(top, (j + 1) * RC); y++) for (let x = i * RC; x < Math.min(W, (i + 1) * RC); x++) ps.push(at(M + x, M + y0 + y));
    // The darker part, so the goal line's halo doesn't show.
    const byL = ps.map((p) => [lum(p), p]).sort((a, b) => a[0] - b[0]);
    const cAvg = avg(byL.slice(0, Math.max(1, (byL.length * 5) >> 3)).map((e) => e[1]));
    // Fade into the flat surround toward the strip's sides and outer edge.
    const outer = y0 === 0 ? j : RH - 1 - j, edge = Math.min(i, RW - 1 - i, outer);
    const k2 = Math.min(1, edge / 3);
    rcells.push(cAvg.map((v, ch) => v * k2 + apronRGB[ch] * (1 - k2)));
  }
  
  const rsorted = [...rcells].sort((a, b) => lum(a) - lum(b));
  let rpal = [0, 1, 2, 3].map((k) => rsorted[Math.floor((k + 0.5) * rsorted.length / 4)]);
  for (let it = 0; it < 8; it++) {
    const groups = rpal.map(() => []);
    for (const p of rcells) { let b = 0, bd = 1e9; rpal.forEach((q, k) => { const d = (p[0] - q[0]) ** 2 + (p[1] - q[1]) ** 2 + (p[2] - q[2]) ** 2; if (d < bd) { bd = d; b = k; } }); groups[b].push(p); }
    rpal = rpal.map((q, k) => (groups[k].length ? avg(groups[k]) : q));
  }
  rpal.sort((a, b) => lum(a) - lum(b));
  const line = lines.length > 50 ? hex(avg(lines).map((v) => v * 0.6 + 255 * 0.4)) : '#f2f2f2';
  const cellAt = (i, j) => cells[Math.max(0, Math.min(CH - 1, j)) * CW + Math.max(0, Math.min(CW - 1, i))];
  const theme = {
    field: [hex(pal[1]), hex(pal[1])], apron: [apron, apron], line, speckle: 0, court,
    extra({ ctx, W: w, fill, rnd }) {
      // Bilinear colour from a cell grid, placed by brightness on a palette's
      // dark → light ramp and dithered between the two neighbours there:
      // continuous, so no jumps.
      const paint = (h, size, at2, pl, oy) => {
        const plL = pl.map(lum), img = ctx.createImageData(w, h), d = img.data;
        for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
          const fx = x / size - 0.5, fy = y / size - 0.5, i = Math.floor(fx), j = Math.floor(fy), u = fx - i, v = fy - j;
          const a = at2(i, j), b = at2(i + 1, j), e = at2(i, j + 1), f = at2(i + 1, j + 1);
          const l = lum([0, 1, 2].map((k) => (a[k] * (1 - u) + b[k] * u) * (1 - v) + (e[k] * (1 - u) + f[k] * u) * v));
          let k = 0; while (k < 2 && l > plL[k + 1]) k++;
          const t = Math.max(0, Math.min(1, (l - plL[k]) / Math.max(1e-6, plL[k + 1] - plL[k])));
          const q = pl[t * 16 > BAYER4[(y & 3) * 4 + (x & 3)] + 0.5 ? k + 1 : k];
          const o = (y * w + x) * 4; d[o] = q[0]; d[o + 1] = q[1]; d[o + 2] = q[2]; d[o + 3] = 255;
        }
        ctx.putImageData(img, M, M + oy);
      };
      paint(FH, CELL, cellAt, pal, top);
      // What a stadium has behind its goals, drawn in our own style with
      // colours taken from its texture (darkest → lightest of `rpal`).
      const hexP = rpal.map(hex);
      const ends = [[top - 1, -1], [top + FH, 1]]; // the row next to the goal line, and which way is away
      const gw = Math.round(L.goalHalfWidth * 2 / A) + 12, gx0 = Math.round(W / 2 - gw / 2);
      // Around the whole pitch: behind the goals and down both sides.
      const H2 = FH + 2 * top;
      if (opts.runoff === 'flowers') {
        // A trimmed hedge just outside the lines, then a bed of orange
        // flowers in rows past it. Behind the goals they stop either side
        // of the net; down the sides they run the full length.
        const hedge = (x, y, w2, h2, vert) => {
          fill('#2f6a24', x, y, w2, h2);
          if (vert) { fill('#4f9a38', x, y, 3, h2); for (let yy = y + 2; yy < y + h2 - 2; yy += 6) fill('#6fba48', x + 1, yy, 1, 3); }
          else { fill('#4f9a38', x, y, w2, 3); for (let xx = x + 2; xx < x + w2 - 2; xx += 6) fill('#6fba48', xx, y + 1, 3, 1); }
        };
        const bed = (x, y, w2, h2) => {
          fill('#5a3a20', x, y, w2, h2);
          fill('#3a2414', x, y, w2, 1); fill('#3a2414', x, y + h2 - 1, w2, 1); fill('#3a2414', x, y, 1, h2); fill('#3a2414', x + w2 - 1, y, 1, h2);
          for (let r = 0, yy = y + 3; yy < y + h2 - 5; r++, yy += 6) for (let xx = x + 3 + (r % 2) * 4; xx < x + w2 - 5; xx += 8) {
            fill('#2f6a24', xx + 1, yy + 4, 2, 1);
            fill('#f08850', xx, yy, 4, 4); fill('#ffb070', xx, yy, 2, 2); fill('#ffe070', xx + 1, yy + 1, 2, 2);
          }
        };
        const G = 6, HG = 9, BD = 20;
        // The frame: one hedge closing the far side of each end's beds, the
        // side hedges running between them.
        const farTop = top - (G + HG + 4 + BD + 4) - HG, farBot = top + FH + G + HG + 4 + BD + 4, fullH = farBot + HG - farTop;
        const sx = [-G - HG, W + G];
        for (const yy of [farTop, farBot]) hedge(sx[0], yy, W + 2 * (G + HG), HG, false);
        for (const hx of sx) hedge(hx, farTop, HG, fullH, true);
        // Down each side, two flower beds past the hedge.
        for (const [b1, b2] of [[-G - HG - 4 - BD, -G - HG - 8 - 2 * BD], [W + G + HG + 4, W + G + HG + 8 + BD]]) {
          bed(b1, farTop, BD, fullH); if (b2 > -M && b2 + BD < W + M) bed(b2, farTop, BD, fullH);
        }
        // Past the frame at each end, more beds across the full width.
        const bx0 = -G - HG - 8 - 2 * BD, bw = W + 2 * (G + HG + 8 + 2 * BD);
        for (let yy = farTop - 4 - BD; yy > -M - BD; yy -= BD + 4) bed(Math.max(-M + 4, bx0), yy, Math.min(bw, W + 2 * M - 8), BD);
        for (let yy = farBot + HG + 4; yy < H2 + M; yy += BD + 4) bed(Math.max(-M + 4, bx0), yy, Math.min(bw, W + 2 * M - 8), BD);
        // Behind each goal: a hedge by the goal line and a bed, either side of
        // the net.
        for (const [edge, dir] of ends) for (const [x0, x1] of [[-G, gx0 - 6], [gx0 + gw + 6, W + G]]) {
          const y = (dy, h) => (dir < 0 ? edge - dy - h + 1 : edge + dy);
          hedge(x0, y(G, HG), x1 - x0, HG, false);
          bed(x0, y(G + HG + 4, BD), x1 - x0, BD);
        }
      }
      if (opts.runoff === 'stones') {
        // Rocks of a few sizes scattered over everything off the field (none
        // on the lines or in the nets), boulders here and there.
        const rock = (x, yy, w2, h2) => {
          fill('rgba(0,0,0,0.22)', x + 1, yy + 2, w2, h2);
          fill('#7d6e4c', x, yy, w2, h2); fill('#a8986e', x + 1, yy, w2 - 2, Math.max(1, h2 >> 2)); fill('#5f5238', x, yy + h2 - 1, w2, 1);
        };
        const clear = (x, yy, w2, h2) => {
          if (x + w2 > -4 && x < W + 4 && yy + h2 > top - 4 && yy < top + FH + 4) return false; // the field
          const gd = Math.round(L.goalDepth / A) + 4;
          if (x + w2 > gx0 - 4 && x < gx0 + gw + 4 && ((yy + h2 > top - gd && yy < top) || (yy < top + FH + gd && yy + h2 > top + FH))) return false; // a net
          return true;
        };
        const area = (W + 2 * M) * (H2 + 2 * M) - W * FH;
        for (let i = 0; i < area / 900; i++) {
          const r = rnd(), w2 = r < 0.08 ? 16 : r < 0.35 ? 9 : 5, h2 = r < 0.08 ? 11 : r < 0.35 ? 6 : 4;
          const x = -M + Math.floor(rnd() * (W + 2 * M - w2)), yy = -M + Math.floor(rnd() * (H2 + 2 * M - h2));
          if (clear(x, yy, w2, h2)) rock(x, yy, w2, h2);
        }
      }
      // Pixel static on everything off the field: the surround and the
      // run-off.
      const TOT = W + 2 * M, sp = (x0, y0, ww, hh) => {
        for (let i = 0; i < ww * hh * 0.05; i++) fill(rnd() < 0.5 ? 'rgba(255,255,255,0.09)' : 'rgba(0,0,0,0.09)', x0 + Math.floor(rnd() * ww), y0 + Math.floor(rnd() * hh));
      };
      sp(-M, -M, TOT, M + top); sp(-M, top + FH, TOT, top + M);
      sp(-M, top, M, FH); sp(W, top, M, FH);
      // A plain ground (little change across it) gets the classic pitch's
      // detail: mown stripes every 40 art px and a light speckle, on the
      // field only so the outside stays flat.
      // The basketball court: a wooden floor, boards 6 art px wide with
      // staggered joints and a little grain.
      if (court) {
        for (let x = 0; x < w; x += 6) {
          fill('rgba(0,0,0,0.08)', x, top, 1, FH);
          for (let y = (x * 37) % 48; y < FH; y += 48) fill('rgba(0,0,0,0.10)', x, top + y, 6, 1);
        }
        for (let i = 0; i < w * FH * 0.02; i++) fill('rgba(255,255,255,0.06)', Math.floor(rnd() * w), top + Math.floor(rnd() * FH), 2, 1);
      }
      if (plain) {
        for (let y = 0; y < FH; y += 80) fill('rgba(0,0,0,0.07)', 0, top + y + 40, w, Math.min(40, FH - y - 40));
        for (let i = 0; i < w * FH * 0.03; i++) fill(rnd() < 0.5 ? 'rgba(255,255,255,0.10)' : 'rgba(0,0,0,0.10)', Math.floor(rnd() * w), top + Math.floor(rnd() * FH));
      }
    },
  };
  const L2 = box ? { ...L, paW: L.fieldW * box.w, paH: L.fieldH * box.h } : L;
  return makePitch(scene, L2, key, theme);
}

/** A drawn pitch in one of PITCH_THEMES, as texture `key`. */
export function makeThemedPitch(scene, key, theme, L) {
  return makePitch(scene, L, key, PITCH_THEMES[theme] || PITCH_THEMES.classic);
}

/** Every texture the match draws with, created once (later calls are no-ops). */
export function ensurePixelTextures(scene, layout) {
  makePlayers(scene);
  makeBall(scene);
  makeMarkers(scene);
  makePitch(scene, layout);
}

/** A colour shaded towards black by `f` (0..1) — keepers' darker kit. */
export function shade(color, f) {
  const r = (color >> 16) & 255, g = (color >> 8) & 255, b = color & 255;
  const k = 1 - f;
  return (Math.round(r * k) << 16) | (Math.round(g * k) << 8) | Math.round(b * k);
}
