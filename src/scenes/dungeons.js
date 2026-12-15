// The dungeons, one line each. A dungeon is this line, a Tiled map in /maps and a content file
// in /content; the scene itself is shared (Dungeon.js, which builds on WorldScene.js).
//
//   area        the content area (sheet) number, 1 to 7: the village gate with this number leads here
//   key         the Phaser scene name (also stored in saves: never rename it)
//   file        the content file (content/<file>.json)
//   map         the map (maps/<map>.tmj)
//   tileset     the tileset's name inside the map; its picture is assets/tiles/<tileset>.png
//   music       a song id from content/music.json
//   dark        draw darkness around the player (the lantern's light)
//   lightAfter  with dark: the story flag that switches the lights on for good (Dungeon 3's brightness)
//   intro       { node, unless }: said on arrival until the "unless" flag is set
//   opensAfter  the story flag that opens this dungeon's gate in the village (none = open from the start).
//               Teachers can open every gate at once in the teacher corner.
//
// To add a dungeon: add its line here, its map and content file, its gate's "dialogue" node in
// content/hub.json (with travel:<key>:from_village), and its place name ("area<N>.place") in ui.json.

export const DUNGEONS = [
  { area: 2, key: 'Dungeon2', file: 'area2', map: 'area2', tileset: 'dungeon', music: 'temple', dark: true, intro: { node: 'lumi_intro', unless: 'met_lumi' } },
  { area: 7, key: 'Dungeon7', file: 'area7', map: 'area7', tileset: 'foundry', music: 'foundry', intro: { node: 'tink_intro', unless: 'met_tink' }, opensAfter: 'area2_done' },
  { area: 1, key: 'Dungeon1', file: 'area1', map: 'area1', tileset: 'arcade', music: 'arcade', intro: { node: 'wren_intro', unless: 'met_wren' }, opensAfter: 'area7_done' },
  { area: 6, key: 'Dungeon6', file: 'area6', map: 'area6', tileset: 'lighthouse', music: 'lighthouse', intro: { node: 'marisol_intro', unless: 'met_marisol' }, opensAfter: 'area1_done' },
  { area: 5, key: 'Dungeon5', file: 'area5', map: 'area5', tileset: 'treehouse', music: 'treehouse', intro: { node: 'hazel_intro', unless: 'met_hazel' }, opensAfter: 'area6_done' },
  { area: 4, key: 'Dungeon4', file: 'area4', map: 'area4', tileset: 'archive', music: 'archive', intro: { node: 'oona_intro', unless: 'met_oona' }, opensAfter: 'area5_done' },
  { area: 3, key: 'Dungeon3', file: 'area3', map: 'area3', tileset: 'workshop', music: 'workshop', dark: true, lightAfter: 'glove_bright', intro: { node: 'nadia_intro', unless: 'met_nadia' }, opensAfter: 'area4_done' },
];

/** The texture key a tileset picture is loaded under. */
export const tilesKey = (tileset) => tileset + '-tiles';

export function dungeonFor(area) {
  return DUNGEONS.find((d) => d.area === Number(area)) || null;
}

/** Is the village gate for this area open? flags = the save's story flags; settings = device settings. */
export function gateOpen(area, flags = {}, settings = {}) {
  const d = dungeonFor(area);
  if (!d) return false;
  if (!d.opensAfter || settings.allGates) return true;
  return !!flags[d.opensAfter];
}
