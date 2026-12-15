// One scene for every dungeon. Each one is a line in dungeons.js, a map and a content file;
// walking, talking, doors, chests, puzzles and the rest are shared (WorldScene.js).

import World from './WorldScene.js';
import { state } from '../systems/state.js';
import { tilesKey } from './dungeons.js';

export function makeDungeon(d) {
  return class Dungeon extends World {
    constructor() {
      super(d.key, {
        file: d.file, map: d.map, tileset: [d.tileset, tilesKey(d.tileset)], place: `area${d.area}.place`,
        dark: !!d.dark, lightAfter: d.lightAfter, music: d.music, area: d.area,
      });
    }

    onArrive() {
      const intro = d.intro;
      if (intro && !state.slot.flags[intro.unless]) this.time.delayedCall(450, () => this.talk(intro.node));
    }
  };
}
