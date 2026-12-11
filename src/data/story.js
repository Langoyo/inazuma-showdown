// Story mode: play one game's canonical run, rival by rival, in order —
// IE1's Football Frontier from the first practice match against Royal to
// the final against Zeus, and so on. Like tournament.js this is plain data
// in, plain data out (no DOM, no Phaser, no roster): GameScene turns a step
// into an actual opposing XI (see _storySteps / _setRivalToEntrant).
//
// Each step names a team as the roster spells it, in that run's game. A
// step may name the `field` (fields.js) it was played on in the game; the
// rest go on the player's own pick. A step whose team doesn't have enough named players in the roster (see
// STORY_MIN_PLAYERS) is left out when the run is resolved rather than
// fielding a team of strangers. The orders follow the games' stories as
// closely as the roster allows; reordering a run is just editing its list.

import { markProgressChanged } from './progress.js';

const STORY_KEY = 'inazuma-clone:story:v1';

/** A team needs this many of its own players to be a story opponent; any
 *  gap left in the XI is filled like a hand-built rival's (see
 *  _rivalSquadPayload). */
export const STORY_MIN_PLAYERS = 10;

export const STORY_RUNS = [
  {
    id: 'ie1', game: 'IE1', title: 'Football Frontier', hero: 'Raimon',
    steps: [
      { team: 'Royal Academy', note: 'The practice match that saved the club', field: 'raimon' },
      { team: 'Occult', note: 'Practice match', field: 'ds-mv02' },
      { team: 'Wild', note: 'Regional qualifiers, round 1', field: 'ds-mv08' },
      { team: 'Brainwashing', note: 'Regional qualifiers, round 2', field: 'ds-mv09' },
      { team: 'Otaku', note: 'Regional semi-final', field: 'ds-mv10' },
      { team: 'Royal Academy', note: 'Regional final', field: 'royal' },
      { team: 'Shuriken', note: 'Nationals, round 1', field: 'ds-mv11' },
      { team: 'Farm', note: 'Nationals, round 2', field: 'ds-mv12' },
      { team: 'Kirkwood', note: 'Nationals semi-final', field: 'ds-mv13' },
      { team: 'Zeus', note: 'Football Frontier final', field: 'zeus' },
    ],
  },
  {
    id: 'ie2', game: 'IE2', title: 'Alius Academy',
    steps: [
      { team: 'Gemini Storm', note: 'The invasion begins', field: 'raimon' },
      { team: 'Epsilon', note: 'Second Rank', field: 'ds2-mv19' },
      { team: 'Diamond Dust', note: 'Master Rank', field: 'ds2-mv18' },
      { team: 'Prominence', note: 'Master Rank', field: 'ds2-mv22' },
      { team: 'Chaos', note: 'Prominence and Diamond Dust combined', field: 'ds2-mv23' },
      { team: 'Dark Emperors', note: 'Old friends, Alius stones', field: 'ds2-mv26' },
      { team: 'Genesis', note: 'Alius Academy, the Genesis', field: 'ds2-mv27' },
    ],
  },
  {
    id: 'ie3', game: 'IE3', title: 'Football Frontier International',
    steps: [
      { team: 'Big Waves', note: 'Asia preliminaries', field: 'zeus' },
      { team: 'Desert Lions', note: 'Asia preliminaries', field: 'zeus' },
      { team: 'Fire Dragon', note: 'Asia final', field: 'zeus' },
      { team: "Queen's Knights", note: 'Liocott Island, group stage', field: 'ds3-mv07' },
      { team: 'The Kingdom', note: 'Group stage', field: 'ds3-mv07' },
      { team: 'Unicorn', note: 'Group stage', field: 'ds3-mv07' },
      { team: 'Orpheus', note: 'Group stage', field: 'ds3-mv07' },
      { team: 'The Empire', note: 'Semi-final', field: 'ds3-mv03' },
      { team: 'Little Gigantes', note: 'FFI final', field: 'ds3-mv07' },
    ],
  },
  {
    id: 'go1', game: 'GO1', title: 'Holy Road', hero: 'Raimon First Squad',
    steps: [
      { team: 'Prodigy Grammar', note: 'Under Fifth Sector rule' },
      { team: 'Almighty Faith', note: 'Holy Road qualifiers' },
      { team: 'Milky Way Charter', note: 'Holy Road qualifiers' },
      { team: 'Pirates Cove', note: 'Holy Road, round 1' },
      { team: 'Alpine', note: 'Holy Road, round 2', field: 'ds2-mv18' },
      { team: 'Kirkwood', note: 'Holy Road quarter-final', field: 'ds-mv13' },
      { team: 'Mirage', note: 'Holy Road semi-final' },
      { team: 'Dragon Link', note: 'Holy Road final' },
    ],
  },
  {
    id: 'go2', game: 'GO2', title: 'Chrono Stone', hero: 'Chrono Storm',
    steps: [
      { team: 'Protocol Omega', note: 'El Dorado strikes' },
      { team: 'Protocol Omega 2.0', note: 'Protocol Omega, upgraded' },
      { team: 'Protocol Omega 3.0', note: 'Protocol Omega, final form' },
      { team: 'Perfect Cascade', note: 'El Dorado\'s next squad' },
      { team: 'The Terracotta Army', note: 'Across the ages' },
      { team: "Zanark's Domain", note: 'Ragnarok' },
      { team: 'Zan', note: 'Ragnarok' },
      { team: 'Gihl', note: 'Ragnarok' },
      { team: 'Gahl', note: 'Ragnarok final' },
    ],
  },
  {
    id: 'go3', game: 'GO3', title: 'Galaxy', hero: 'Earth Eleven',
    steps: [
      { team: 'Big Waves', note: 'FFIV2 Asia preliminaries' },
      { team: 'Shamshir', note: 'Asia preliminaries' },
      { team: 'Muay Tigers', note: 'Asia preliminaries' },
      { team: 'Fire Dragon', note: 'Asia final' },
      { team: 'Naiadi Eleven', note: 'Grand Celesta Galaxy' },
      { team: 'Magmavia Eleven', note: 'Grand Celesta Galaxy' },
      { team: 'Silica Eleven', note: 'Grand Celesta Galaxy' },
      { team: 'Fertilia Eleven', note: 'Grand Celesta Galaxy' },
      { team: 'Supernova', note: 'Grand Celesta Galaxy' },
      { team: 'Big Bang', note: 'Grand Celesta Galaxy final' },
    ],
  },
];

export function getStoryRun(id) {
  return STORY_RUNS.find((r) => r.id === id) || null;
}

/** A fresh run: your locked-in squad (and half length) for every match. */
export function startStory(runId, mySquad, halfLengthS) {
  return { runId, step: 0, mySquad, halfLengthS, results: [], startedAt: Date.now(), completedAt: null };
}

/** One played step: a win moves the run on (finishing it after the last
 *  step), anything else leaves you on the same step to try again. Every
 *  attempt is kept in `results`. */
export function recordStoryResult(state, myGoals, oppGoals, totalSteps) {
  const won = myGoals > oppGoals;
  const step = won ? state.step + 1 : state.step;
  return {
    ...state,
    results: [...state.results, { step: state.step, myGoals, oppGoals, won }],
    step,
    completedAt: won && step >= totalSteps ? Date.now() : state.completedAt,
  };
}

export function saveStory(s) {
  try { localStorage.setItem(STORY_KEY, JSON.stringify(s)); } catch { /* storage unavailable */ }
  markProgressChanged();
}
export function loadStory() {
  try { return JSON.parse(localStorage.getItem(STORY_KEY) || 'null'); } catch { return null; }
}
export function clearStory() {
  try { localStorage.removeItem(STORY_KEY); } catch { /* storage unavailable */ }
  markProgressChanged();
}
