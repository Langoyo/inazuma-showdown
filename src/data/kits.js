// Team kits and emblems from Inazuma Eleven: Victory Road.
//
// kits.json: for each team (and "Team|GO" where the GO era wears another
// kit), the home and away kits and both keeper kits, each as
// { shirt, sleeves, shorts, socks } colours. They were read off the Inazuma
// Eleven Wiki's uniform previews (scripts in the CHANGELOG entry), so they're
// the games' colours, not guesses.
// emblems.json: team → its emblem image under public/emblems/.
//
// A squad wears the kits of the team most of its starting XI comes from;
// a colour the player picks by hand gives a plain kit in that colour.
import KITS from './kits.json';
import EMBLEMS from './emblems.json';
// Every distinct emblem in the DS game (data_iz/pic2d/team/en/po_e), most of
// them for teams we don't have: offered in the emblem picker as 'ds:NNN'.
import DS_EMBLEMS from './ds-emblems.json';

const int = (h) => { const n = parseInt(String(h || '').replace('#', ''), 16); return Number.isNaN(n) ? null : n; };
const toInts = (k) => k && { shirt: int(k.shirt), sleeves: int(k.sleeves), shorts: int(k.shorts), socks: int(k.socks) };

/** The shorts colour of a plain kit (the old sprite's dark shorts). */
export const PLAIN_SHORTS = 0x2b2d42;

/** Era variant first ("Raimon|GO" for a GO-era squad), then the team itself. */
const variantKey = (table, team, game) => (team && game?.startsWith('GO') && table[`${team}|GO`] ? `${team}|GO` : team);

/** The team's kits as integer colours, or null if the games' kits for it
 *  aren't known: { home, away, homeGK, awayGK }. */
export function teamKits(team, game) {
  const k = KITS[variantKey(KITS, team, game)];
  return k ? { home: toInts(k.home), away: toInts(k.away), homeGK: toInts(k.homeGK), awayGK: toInts(k.awayGK) } : null;
}

/** Every team with known kits, as { key, team, go } (key may carry |GO,
 *  the GO era's own kit). */
export function allKitTeams() {
  return Object.keys(KITS).map((key) => ({ key, team: key.split('|')[0], go: key.endsWith('|GO') }));
}

/** A team's kits by its key (as allKitTeams gives it), or null. */
export const kitsByKey = (key) => (key && KITS[key] ? teamKits(key.split('|')[0], key.endsWith('|GO') ? 'GO' : null) : null);

/** The team's emblem image URL, or null. */
export function teamEmblem(team, game) {
  return (team && EMBLEMS[variantKey(EMBLEMS, team, game)]) || null;
}

/** Every team that has an emblem, as { key, team, url } (key may carry |GO). */
export function allEmblems() {
  return [
    ...Object.entries(EMBLEMS).map(([key, url]) => ({ key, team: key.split('|')[0], url })),
    ...DS_EMBLEMS.map((n) => ({ key: dsKey(n), team: `DS #${n}`, url: dsUrl(n), ds: true })),
  ];
}
const pad3 = (n) => String(n).padStart(3, '0');
const dsKey = (n) => `ds:${pad3(n)}`;
const dsUrl = (n) => `/emblems/ds/all/${pad3(n)}.png`;

/** An emblem URL by its key (as allEmblems gives it). */
export const emblemByKey = (key) => {
  if (!key) return null;
  const ds = /^ds:(\d{3})$/.exec(key);
  return ds ? (DS_EMBLEMS.includes(+ds[1]) ? dsUrl(+ds[1]) : null) : (EMBLEMS[key] || null);
};

/** A one-colour kit: shirt, sleeves and socks in `color`, dark shorts. */
export function plainKit(color) {
  return { shirt: color, sleeves: color, shorts: PLAIN_SHORTS, socks: color };
}

/** A keeper's version of a plain kit: the same, darker (as keepers always were). */
export function plainKeeperKit(color, shade) {
  const c = shade(color, 0.35);
  return { shirt: c, sleeves: c, shorts: PLAIN_SHORTS, socks: c };
}
