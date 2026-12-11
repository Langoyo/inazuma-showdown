// The pitches a match can be played on. Either drawn by the game
// (`theme`, see PITCH_THEMES in gfx/pixelArt.js; the non-classic themes take
// their colours from the pitches on the DS games' 2D maps), or a top-down
// render of a stadium's 3D model (`image`, under public/fields/, cropped to
// touchline × goal line plus the run-off, the game's goals drawn on top).
//
// All the stadium models share one field layout, with a real-sized penalty
// box: `box` is its width and depth as a fraction of the field's, so the box
// fouls are judged against is the one painted on the ground. The drawn
// pitches use the game's own, smaller box.
const STADIUM_BOX = { w: 0.589, h: 0.155 };
// The DS stadiums' painted boxes, measured on their textures.
const DS_BOX = { w: 0.578, h: 0.154 };
const DS_BOX_S = { w: 0.55, h: 0.155 };
// The basketball court's key, which is what its fouls go by.
const COURT_KEY = { w: 0.34, h: 0.19 };

export const FIELDS = [
  { id: 'classic', name: 'Classic', theme: 'classic' },
  { id: 'raimon', name: 'Raimon Junior High', image: '/fields/raimon.png', box: STADIUM_BOX },
  { id: 'royal', name: 'Royal Academy', image: '/fields/royal.png', box: STADIUM_BOX },
  { id: 'zeus', name: 'Zeus Stadium', image: '/fields/zeus.png', box: STADIUM_BOX },
  { id: 'shopping', name: 'Shopping District', image: '/fields/shopping.png', box: STADIUM_BOX },
  { id: 'genesis', name: 'Alius Academy', theme: 'genesis' },
  { id: 'fuji', name: 'Fuji Forest', theme: 'fuji' },
  { id: 'umbrella', name: 'Umbrella Junior High', theme: 'umbrella' },
  // From the DS game's own match stadiums: each pitch's quarter texture
  // (model/obj/mv_nsbtx) mirrored four ways onto our layout, the surround in
  // its run-off colour. Names from the game's own field table
  // (logic/en/fieldinf.dat). Their painted penalty box is the one fouls go by.
  ...[
    ['mv02', 'Raimon Pitch 2', DS_BOX], ['mv08', 'Wild Pitch', DS_BOX_S], ['mv09', 'Brainwashing Pitch', DS_BOX],
    ['mv10', 'Otaku Pitch', DS_BOX], ['mv11', 'Shuriken Pitch', DS_BOX], ['mv12', 'Farm Pitch', DS_BOX],
    ['mv13', 'Kirkwood Pitch', DS_BOX], ['mv14', 'Warehouse Pitch', DS_BOX_S], ['mv06', 'Friendly Ground', DS_BOX],
    ['mv60', 'Basketball Court', COURT_KEY], ['mv81', 'Flash Facility: Steel', DS_BOX],
    ['mv85', 'Flash Facility: Wood', DS_BOX], ['mv89', 'Flash Facility: Rock', DS_BOX],
  ].map(([mv, name, box]) => ({ id: `ds-${mv}`, name, repaint: true, image: `/fields/ds_${mv}.png`, box, ...(mv === 'mv60' && { court: 'basketball' }), ...(mv === 'mv11' && { runoff: 'flowers' }) })),
  // The same from Inazuma Eleven 2's stadiums (its field table only has
  // Japanese names, so these are English renderings of them).
  ...[
    ['mv15', 'New Raimon Pitch', DS_BOX],
    ['mv16', 'Umbrella Pitch', DS_BOX],
    ['mv17', 'Deer Park Pitch', DS_BOX],
    ['mv18', 'Alpine Pitch', DS_BOX],
    ['mv19', 'Cloister Divinity Pitch', DS_BOX],
    ['mv20', 'Royal Redux Pitch', DS_BOX],
    ['mv22', 'Fauxshore Pitch', DS_BOX],
    ['mv23', 'Mary Times Pitch', DS_BOX],
    ['mv25', 'TV Tower Rooftop', DS_BOX],
    ['mv26', 'Alius Stone Chamber', DS_BOX],
    ['mv27', 'Star Apostle Pitch', DS_BOX],
    ['mv28', 'Amusement Park Pitch', DS_BOX],
    ['mv70', 'Forest Clearing', DS_BOX],
    ['mv43', 'Training Hall: Horse 1', DS_BOX],
    ['mv44', 'Training Hall: Pumpkin 1', DS_BOX],
    ['mv45', 'Training Hall: Tea 1', DS_BOX],
    ['mv46', 'Training Hall: Horse 2', DS_BOX],
    ['mv47', 'Training Hall: Pumpkin 2', DS_BOX],
    ['mv48', 'Training Hall: Tea 2', DS_BOX],
  ].map(([mv, name, box]) => ({ id: `ds2-${mv}`, name, repaint: true, image: `/fields/ds2_${mv}.png`, box, ...(mv === 'mv70' && { runoff: 'stones' }) })),
  // And from Inazuma Eleven 3's (most of its pitches are the first two games').
  ...[
    ['mv03', 'Garshield Pitch', DS_BOX],
    ['mv07', 'Wildcat Stadium', DS_BOX],
    ['mv83', 'Training Hall: Boss', DS_BOX_S],
    ['mv84', 'Extra Training Hall', DS_BOX_S],
  ].map(([mv, name, box]) => ({ id: `ds3-${mv}`, name, repaint: true, image: `/fields/ds3_${mv}.png`, box })),
];

export const DEFAULT_FIELD = 'classic';

/** The field with this id, or the classic pitch for anything unknown. */
export function fieldById(id) {
  return FIELDS.find((f) => f.id === id) || FIELDS[0];
}
