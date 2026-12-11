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
  // its run-off colour. The game files carry no stadium names, so these
  // describe the ground. Their painted penalty box is the one fouls go by.
  ...[
    ['mv02', 'Green Ground', DS_BOX], ['mv06', 'Sand Ground', DS_BOX], ['mv08', 'Meadow', DS_BOX_S],
    ['mv10', 'Striped Lawn', DS_BOX], ['mv11', 'Sand-Edged Lawn', DS_BOX], ['mv12', 'Teal Turf', DS_BOX],
    ['mv14', 'Worn Dirt', DS_BOX_S], ['mv60', 'Basketball Court', DS_BOX_S], ['mv81', 'Floodlit Turf', DS_BOX],
    ['mv85', 'Stone Ground', DS_BOX], ['mv89', 'Teal Arena', DS_BOX],
  ].map(([mv, name, box]) => ({ id: `ds-${mv}`, name, image: `/fields/ds_${mv}.png`, box })),
];

export const DEFAULT_FIELD = 'classic';

/** The field with this id, or the classic pitch for anything unknown. */
export function fieldById(id) {
  return FIELDS.find((f) => f.id === id) || FIELDS[0];
}
