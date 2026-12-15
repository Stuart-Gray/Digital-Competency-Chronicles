// World: what every walkable place shares (the village and each dungeon).
// Walking, talking, signs, gates, doors, chests, key stones, the lantern, saving,
// the pause menu and the journal. A place is a Tiled map plus a content file.
//
// Map objects (layer "objects"), see docs/content-schema.md:
//   spawn    a place to start (name it, e.g. "from_village")
//   npc      a person: npc (id in content), sprite (row in npcs.png)
//   sign     something to read: dialogue (node id)
//   gate     a gate to a content area: area, dialogue (node when open), closedDialogue, openTile, closedTile.
//            It is open when src/scenes/dungeons.js says so (gateOpen).
//   talk     talking here talks to the target (across a counter)
//   door     a door on the map: flag (opens when set; "a,b" = all of them), w, h, dialogue (when closed).
//            With ring: true it is a notification bell (Dungeon 1): while closed it rings, and a
//            player walking nearby is gently pulled toward it (not with Reduce motion).
//   chest    flag (set when opened), dialogue (node with a "give:" action)
//   keystone a floor stone: group, order (1, 2, 3...), flag (set when the group is done)
//   trace    a glowing trace only the lantern shows: fx (frame in fx.png)
//   exit     walking onto it travels: to (scene), spawn (spawn name there)
//   deco     changes a tile when a flag is set: tile, layer, ifFlag
//   critter  an animal: kind (row in critters.png), move (roam, swim, flutter, still), range (tiles)
// A person (npc) can also have route ("U2,R3": up 2 tiles, then right 3) and walkFlag: when the
// flag is set, they walk that route and stay at its end (Bolt the robot in Dungeon 7).
// Any object can have ifFlag / ifNotFlag (only there when a flag is / is not set)
// and lantern (only seen and used in lantern light; a string names another item that reveals it,
// like "search_lens" in Dungeon 4). Signs and critters can have "dialogues"
// (a list of nodes, said in turn) and "label" (a name from the content file's "labels").

import { buildMap } from './world.js';
import * as layer from '../ui/textLayer.js';
import * as input from '../systems/input.js';
import * as dialogue from '../systems/dialogue.js';
import * as puzzle from '../systems/puzzle.js';
import * as content from '../systems/content.js';
import * as achievements from '../systems/achievements.js';
import * as menus from '../ui/menus.js';
import { fxStyle } from '../ui/art.js';
import { findPath, nearestFree, key } from '../systems/pathfind.js';
import { t, ui, forTier, getTier } from '../systems/i18n.js';
import { state, saveNow, playerName } from '../systems/state.js';
import * as music from '../systems/music.js';
import * as a11y from '../systems/a11y.js';
import * as avatar from '../systems/avatar.js';
import * as quests from '../systems/quests.js';
import * as progress from '../systems/progress.js';
import * as reflect from '../systems/reflect.js';
import { journalExtras } from '../ui/teacherLayer.js';
import { gateOpen } from './dungeons.js';

const SPEED = 72;
const BELL_REACH = 56;   // a ringing bell pulls a walking player within this many pixels (3.5 tiles)
const BELL_PULL = 24;    // how hard, in pixels per second (walking is 72, so the player can always walk away)
const FACING = { down: [0, 1], up: [0, -1], left: [-1, 0], right: [1, 0] };
const T = 16;
const LIGHT_SMALL = 30;   // light around the player without the lantern
const LIGHT_LANTERN = 64; // with the lantern; lantern-only things show inside this circle

/** Where an object is drawn and reached: wide or tall things (doors) use their bottom-middle tile. */
function center(o) {
  return { x: o.x + ((o.props.w || 1) - 1) * T / 2, y: o.y + ((o.props.h || 1) - 1) * T };
}

export default class World extends Phaser.Scene {
  /**
   * opts = { file: content file, map: tilemap key, tileset: [name in map, texture key],
   *          place: ui string for the HUD, dark: draw darkness and light (lightAfter: a flag that
   *          switches the lights on), music: song id from content/music.json }
   */
  constructor(key, opts) {
    super(key);
    this.opts = opts;
  }

  init(data) {
    this.arrival = data || {};
    // Phaser reuses one scene object for every visit, so per-visit state must be reset here.
    // (Leaving the village set travelling = true, and it stayed true when the player came back.)
    this.travelling = false;
    this.target = null;
    this.onExit = null;
    this.onStone = undefined;
    this.path = null;
    this.dragging = false;
    this.critters = [];
    this.bells = null; // ringing bells (Dungeon 1), found again on each visit
    this.bellHeard = null;
  }

  get FILE() { return this.opts.file; }

  create() {
    const slot = state.slot;
    music.play(this.opts.music);
    const { map, ground, structures, objects } = buildMap(this, this.opts.map, this.opts.tileset);
    this.map = map;
    this.layers = { ground, structures };
    this.physics.world.setBounds(0, 0, map.widthInPixels, map.heightInPixels);
    this.objects = objects;

    // ----- player -----
    const loc = slot.location || {};
    let start = null;
    if (this.arrival.spawn) start = objects.find((o) => o.type === 'spawn' && o.name === this.arrival.spawn);
    if (!start && loc.scene === this.scene.key && loc.x != null) start = { x: loc.x, y: loc.y, props: { facing: loc.facing } };
    if (!start) start = objects.find((o) => o.type === 'spawn');
    // The hero is painted from the player's own look (src/systems/avatar.js).
    this.avatar = avatar.ANIM;
    avatar.applyTexture(this, avatar.lookOf(slot));
    this.facing = (start.props && start.props.facing) || loc.facing || 'down';
    this.player = this.physics.add.sprite(start.x, start.y, avatar.TEXTURE, 0);
    this.player.body.setSize(10, 7).setOffset(3, 9);
    this.player.setCollideWorldBounds(true);
    this.player.anims.play(`hero${this.avatar}-idle-${this.facing}`);
    this.physics.add.collider(this.player, [ground, structures]);

    // ----- people and things -----
    this.interactables = [];
    this.npcGroup = this.physics.add.staticGroup();
    for (const o of objects) {
      if (o.type === 'npc') {
        // "sheet" picks the sprite sheet: npcs.png (default) or villagers.png
        const sheet = o.props.sheet || 'npcs';
        const s = this.npcGroup.create(o.x, o.y, sheet, o.props.sprite * 2);
        s.body.setSize(12, 10).setOffset(2, 6);
        s.refreshBody();
        s.anims.play(`${sheet === 'npcs' ? 'npc' : sheet}${o.props.sprite}-idle`);
        s.setDepth(o.y);
        o.sprite = s;
        if (o.props.route && this.flagOn(o.props.walkFlag)) { o.walked = true; this.moveTo(o, this.routeEnd(o)); }
      } else if (o.type === 'critter') {
        this.makeCritter(o);
      } else if (o.type === 'trace' || (o.props.fx != null && o.type !== 'keystone')) {
        const c = center(o);
        o.sprite = this.add.image(c.x, c.y, 'fx', o.props.fx).setDepth(o.type === 'trace' ? 1 : c.y + 8);
      }
      if (['npc', 'sign', 'gate', 'talk', 'door', 'chest'].includes(o.type)) this.interactables.push(o);
      if (o.type === 'critter' && (o.props.dialogue || o.props.dialogues)) this.interactables.push(o);
    }
    this.physics.add.collider(this.player, this.npcGroup);
    this.keystones = objects.filter((o) => o.type === 'keystone');
    this.exits = objects.filter((o) => o.type === 'exit');
    this.onExit = this.exitAt(this.player.x, this.player.y); // don't leave right after arriving

    // ----- light -----
    if (this.opts.dark) this.makeDarkness();
    if (this.opts.shimmer) this.makeShimmer(this.opts.shimmer);

    // ----- camera -----
    const cam = this.cameras.main;
    cam.setBounds(0, 0, map.widthInPixels, map.heightInPixels);
    cam.startFollow(this.player, true, 0.2, 0.2);
    if (!a11y.reducedMotion()) cam.fadeIn(300);

    // ----- HTML layer: HUD and touch -----
    this.buildHud();
    this.applyTouch();

    // ----- tap or click to move (touch screens, mice and trackpads) -----
    this.input.on('pointerdown', this.onPointerDown, this);
    this.input.on('pointermove', this.onPointerMove, this);
    this.input.on('pointerup', this.onPointerUp, this);

    // ----- input -----
    this.offAction = input.on('action', () => this.onAction());
    this.offCancel = input.on('cancel', () => { if (!layer.isBusy()) this.openPause(); });
    this.offLook = input.on('look', () => { if (!layer.isBusy() && !this.travelling) this.openLook(); });
    this.lastTarget = null;
    this.events.once('shutdown', () => this.cleanup());

    // ----- saving -----
    this.savePosition();
    this.saveTimer = this.time.addEvent({ delay: 15000, loop: true, callback: () => this.savePosition() });
    this.onHide = () => { if (document.visibilityState === 'hidden') this.savePosition(); };
    document.addEventListener('visibilitychange', this.onHide);
    window.addEventListener('pagehide', this.onHide);

    this.refresh();
    this.busyUntil = 0;

    // ----- test hooks (no personal data) -----
    window.DCC.debug.scene = this.scene.key;
    window.DCC.debug.goTo = (name) => this.debugGoTo(name);
    window.DCC.debug.slot = () => JSON.parse(JSON.stringify(state.slot));
    window.DCC.debug.flags = () => ({ ...state.slot.flags });
    window.DCC.debug.walkTo = (name) => this.debugWalkTo(name);
    window.DCC.debug.pos = () => ({ x: Math.round(this.player.x), y: Math.round(this.player.y) });
    window.DCC.debug.screenOf = (name) => this.debugScreenOf(name);
    window.DCC.debug.walking = () => !!this.path;
    window.DCC.debug.marks = () => this.objects.filter((o) => o.mark && o.mark.visible).map((o) => o.name);
    window.DCC.debug.here = () => this.objects.filter((o) => o.active && o.name).map((o) => o.name);
    window.DCC.debug.critters = () => this.critters.filter((c) => c.sprite.visible).length;
    window.DCC.debug.dark = () => !!(this.dark && this.dark.visible); // is the darkness drawn?
    window.DCC.debug.settled = () => !this.arrivalDue && !this.arriving && !layer.isBusy(); // no arrival scene is on its way

    this.onArrive();
  }

  /** Subclasses: what happens when the player arrives (first-visit talks, achievements). */
  onArrive() {}

  cleanup() {
    this.offAction && this.offAction();
    this.offCancel && this.offCancel();
    this.offLook && this.offLook();
    document.removeEventListener('visibilitychange', this.onHide);
    window.removeEventListener('pagehide', this.onHide);
    this.input.off('pointerdown', this.onPointerDown, this);
    this.input.off('pointermove', this.onPointerMove, this);
    this.input.off('pointerup', this.onPointerUp, this);
    this.clearPath();
    layer.placeMarker(null);
  }

  /** The on-screen arrow pad is an option (Settings); tapping where to go always works. */
  applyTouch() {
    if (state.settings.arrowPad) {
      layer.showTouch({ up: ui('touch.up'), down: ui('touch.down'), left: ui('touch.left'), right: ui('touch.right'), action: ui('touch.action') });
    } else {
      layer.hideTouch();
    }
  }

  buildHud() {
    const slot = state.slot;
    const items = (slot.items || []).map((id) => this.itemDef(id)).filter((d) => d && d.fx != null && d.hud !== false);
    layer.setHud([
      layer.el('span', { class: 'place' }, ui(this.opts.place)),
      layer.el('span', { class: 'hud-right' },
        items.length ? layer.el('span', { class: 'hud-items', 'aria-label': ui('journal.items') },
          items.map((d) => layer.el('span', { class: 'fx', title: t(d.name), style: fxStyle(d.fx) }))) : null,
        layer.el('button', { class: 'small', 'data-test': 'look', 'aria-label': ui('look.open'), 'aria-keyshortcuts': 'L', onclick: () => this.openLook() }, ui('look.button')),
        layer.el('button', { class: 'small', 'data-test': 'menu', 'aria-label': ui('pause.open'), 'aria-keyshortcuts': 'Escape', onclick: () => this.openPause() }, '☰ ' + ui('pause.menu'))),
    ]);
  }

  savePosition() {
    const slot = state.slot;
    if (!slot || !this.player) return;
    slot.location = { scene: this.scene.key, x: Math.round(this.player.x), y: Math.round(this.player.y), facing: this.facing };
    saveNow();
  }

  // ---------- flags, conditions and the things that depend on them ----------
  flagOn(spec) {
    if (!spec) return true;
    return String(spec).split(',').every((f) => state.slot.flags[f.trim()]);
  }

  present(o) {
    const p = o.props;
    if (p.ifFlag && !this.flagOn(p.ifFlag)) return false;
    if (p.ifNotFlag && this.flagOn(p.ifNotFlag)) return false;
    return true;
  }

  /** Does the player hold the lantern (or another item that reveals things, like the Search Lens)? */
  hasLantern(item = 'lantern') { return (state.slot.items || []).includes(item); }

  /** Inside the lantern's light right now? "lantern": true = the lantern; "lantern": "search_lens" = that item. */
  lit(o) {
    if (!o.props.lantern) return true;
    if (!this.hasLantern(typeof o.props.lantern === 'string' ? o.props.lantern : 'lantern')) return false;
    const c = center(o);
    return Math.hypot(c.x - this.player.x, c.y - this.player.y) < LIGHT_LANTERN - 6;
  }

  /** Re-applies every flag-dependent thing: doors, chests, people, decorations. */
  refresh() {
    const S = this.layers.structures, G = this.layers.ground;
    for (const o of this.objects) {
      const here = this.present(o);
      o.active = here;
      if (o.sprite) {
        o.sprite.setVisible(here && !o.props.lantern);
        if (o.sprite.body) o.sprite.body.enable = here;
      }
      const tx = Math.floor(o.x / T), ty = Math.floor(o.y / T);
      if (o.type === 'door') {
        const open = this.flagOn(o.props.flag);
        o.active = here && !open;
        const w = o.props.w || 1, h = o.props.h || 1;
        for (let dy = 0; dy < h; dy++) {
          for (let dx = 0; dx < w; dx++) {
            const closedTile = dy === h - 1 ? (o.props.closed ?? 6) : (o.props.closedTop ?? 3);
            this.setTile(S, tx + dx, ty + dy, open ? (o.props.openTile ?? 7) : closedTile);
          }
        }
      } else if (o.type === 'chest') {
        this.setTile(S, tx, ty, here ? (state.slot.flags[o.props.flag] ? (o.props.openTile ?? 16) : (o.props.closedTile ?? 15)) : -1);
      } else if (o.type === 'keystone') {
        const pressed = this.flagOn(o.props.flag) || (this.pressed && this.pressed[o.props.group] && this.pressed[o.props.group].includes(o));
        this.setTile(G, tx, ty, pressed ? 11 : 10);
      } else if (o.type === 'gate' && o.props.openTile != null) {
        this.setTile(S, tx, ty, this.gateIsOpen(o) ? o.props.openTile : o.props.closedTile);
      } else if (o.type === 'deco' && here) {
        this.setTile(o.props.layer === 'ground' ? G : S, tx, ty, o.props.tile);
      }
      if (o.type === 'npc') this.setQuestMark(o, here && !!quests.openFor(state.slot, o.props.npc));
      if (o.type === 'npc' && o.props.route && !o.walked && here && this.flagOn(o.props.walkFlag)) { o.walked = true; this.walkRoute(o); }
    }
    this.buildHud();
  }

  /** A small bubble over a villager who could use a hand. It goes away once they are helped. */
  setQuestMark(o, on) {
    if (on && !o.mark) {
      o.mark = this.add.image(o.x, o.y - 15, 'fx', 13).setDepth(o.y + 1);
      if (!a11y.reducedMotion()) this.tweens.add({ targets: o.mark, y: o.y - 17, duration: 600, yoyo: true, repeat: -1, ease: 'Sine.easeInOut' });
    } else if (!on && o.mark) {
      this.tweens.killTweensOf(o.mark);
      o.mark.destroy();
      o.mark = null;
    }
  }

  /** Is this village gate open? (src/scenes/dungeons.js: by badge, or every gate when a teacher opens them). */
  gateIsOpen(o) {
    return gateOpen(o.props.area, state.slot.flags, state.settings);
  }

  // ---------- people who walk a route when a flag is set (Bolt the robot) ----------
  /** The tile at the end of an npc's route, e.g. "U2,R3" from where they start. */
  routeEnd(o) {
    let tx = Math.floor(o.x / T), ty = Math.floor(o.y / T);
    for (const [dx, dy, n] of this.routeLegs(o)) { tx += dx * n; ty += dy * n; }
    return { tx, ty };
  }

  routeLegs(o) {
    const D = { U: [0, -1], D: [0, 1], L: [-1, 0], R: [1, 0] };
    return String(o.props.route).split(',').map((leg) => leg.trim()).filter(Boolean)
      .map((leg) => [...(D[leg[0].toUpperCase()] || [0, 0]), Number(leg.slice(1)) || 1]);
  }

  /** Puts an npc on a tile at once (its picture, its body and where it can be talked to). */
  moveTo(o, { tx, ty }) {
    o.x = tx * T + T / 2; o.y = ty * T + T / 2;
    if (o.sprite) { o.sprite.setPosition(o.x, o.y).setDepth(o.y); if (o.sprite.body) o.sprite.refreshBody(); }
  }

  /** Walks an npc along its route, one leg at a time (all at once with reduced motion). */
  walkRoute(o) {
    const end = this.routeEnd(o);
    if (!o.sprite || a11y.reducedMotion()) { this.moveTo(o, end); this.unstick(); return; }
    if (o.sprite.body) o.sprite.body.enable = false;
    let tx = Math.floor(o.x / T), ty = Math.floor(o.y / T);
    const points = this.routeLegs(o).map(([dx, dy, n]) => { tx += dx * n; ty += dy * n; return { x: tx * T + T / 2, y: ty * T + T / 2, n }; });
    this.tweens.chain({
      targets: o.sprite,
      tweens: points.map((pt) => ({ x: pt.x, y: pt.y, duration: 260 * pt.n, onUpdate: () => o.sprite.setDepth(o.sprite.y) })),
      onComplete: () => {
        if (o.sprite.body) o.sprite.body.enable = true;
        this.moveTo(o, end);
        this.unstick();
      },
    });
    o.x = end.tx * T + T / 2; o.y = end.ty * T + T / 2; // talk to them where they are going
  }

  // ---------- ringing bells (Dungeon 1) ----------
  // A door with "ring" is a notification bell: it blocks the way while it rings, a note pops out
  // of it now and then, and a player who walks nearby is pulled a little toward it, the way a
  // notification pulls attention. It is silenced (opened) by its flag, like any door.
  /** Rings the bells on screen; returns the pull on a walking player (none with Reduce motion). */
  updateBells(time, walking) {
    if (!this.bells) this.bells = this.objects.filter((o) => o.type === 'door' && o.props.ring);
    const pull = { x: 0, y: 0 };
    if (!this.bells.length) return pull;
    const view = this.cameras.main.worldView;
    let near = null, nearD = BELL_REACH;
    for (const o of this.bells) {
      if (!o.active) continue; // silenced, or not here
      const c = center(o);
      if (!o.nextRing || time >= o.nextRing) {
        o.nextRing = time + 1600 + Math.floor(Math.random() * 600);
        if (Phaser.Geom.Rectangle.Contains(view, c.x, c.y)) this.ringBell(c);
      }
      const dist = Phaser.Math.Distance.Between(c.x, c.y, this.player.x, this.player.y);
      if (dist < nearD) { near = { o, c, dist }; nearD = dist; }
    }
    // Screen readers hear it once each time the player comes close to a ringing bell.
    if (near && this.bellHeard !== near.o) layer.announce(ui('world.bellRings'));
    this.bellHeard = near ? near.o : null;
    if (near && walking && near.dist > 12 && !a11y.reducedMotion()) {
      pull.x = ((near.c.x - this.player.x) / near.dist) * BELL_PULL;
      pull.y = ((near.c.y - this.player.y) / near.dist) * BELL_PULL;
    }
    return pull;
  }

  /** A note pops out of a ringing bell (it just appears and fades with Reduce motion). */
  ringBell(c) {
    const s = this.add.image(c.x + (Math.random() < 0.5 ? -6 : 6), c.y - 12, 'fx', 26).setDepth(c.y + 20);
    if (a11y.reducedMotion()) { this.time.delayedCall(700, () => s.destroy()); return; }
    this.tweens.add({ targets: s, y: c.y - 24, alpha: 0, duration: 900, ease: 'Sine.easeOut', onComplete: () => s.destroy() });
  }

  // ---------- animals and other small life ----------
  makeCritter(o) {
    const k = o.props.kind || 0;
    const s = this.add.sprite(o.x, o.y, 'critters', k * 4);
    o.alt = !!o.props.frames; // a second colour: uses the "move" frames all the time
    s.anims.play(`critter${k}-${o.alt ? 'move' : 'rest'}`);
    s.setDepth(o.props.move === 'flutter' ? 9000 : o.props.move === 'swim' ? 1 : o.y);
    o.sprite = s;
    o.home = { x: o.x, y: o.y };
    o.nextMove = this.time.now + 500 + Math.random() * 2500;
    this.critters.push(o);
  }

  updateCritters(time) {
    if (!this.critters.length || a11y.reducedMotion()) return; // reduced motion: animals stay where they are
    const busy = layer.isBusy();
    let blocked = null;
    for (const o of this.critters) {
      const s = o.sprite;
      if (o.moving) { o.x = s.x; o.y = s.y; if (o.props.move !== 'flutter' && o.props.move !== 'swim') s.setDepth(s.y); continue; }
      if (busy || o.active === false || o.props.move === 'still' || !o.props.move || time < o.nextMove) continue;
      const range = (o.props.range || 2) * T;
      let to = null;
      if (o.props.move === 'flutter') {
        to = { x: o.home.x + (Math.random() * 2 - 1) * range, y: o.home.y + (Math.random() * 2 - 1) * range };
      } else {
        blocked = blocked || this.blocker();
        const [ptx, pty] = this.tileOfPlayer();
        const dirs = Phaser.Utils.Array.Shuffle([[1, 0], [-1, 0], [0, 1], [0, -1]]);
        for (const [dx, dy] of dirs) {
          const x = o.x + dx * T, y = o.y + dy * T;
          if (Math.abs(x - o.home.x) > range || Math.abs(y - o.home.y) > range) continue;
          const tx = Math.floor(x / T), ty = Math.floor(y / T);
          if (o.props.move === 'swim') {
            const tile = this.layers.ground.getTileAt(tx, ty);
            if (!tile || !this.waterTiles || !this.waterTiles.has(tile.index)) continue;
          } else if (blocked(tx, ty) || (tx === ptx && ty === pty)) continue;
          to = { x, y };
          break;
        }
      }
      if (!to) { o.nextMove = time + 1500; continue; }
      o.moving = true;
      s.setFlipX(to.x < s.x);
      const k = o.props.kind || 0;
      s.anims.play(`critter${k}-move`, true);
      const slow = o.props.move === 'swim' ? 1400 : o.props.move === 'flutter' ? 1100 : 600;
      this.tweens.add({
        targets: s, x: to.x, y: to.y, duration: slow * Math.max(0.6, Math.hypot(to.x - s.x, to.y - s.y) / T),
        ease: o.props.move === 'flutter' ? 'Sine.easeInOut' : 'Linear',
        onComplete: () => {
          o.moving = false;
          o.x = s.x; o.y = s.y;
          if (!o.alt) s.anims.play(`critter${k}-rest`, true);
          o.nextMove = this.time.now + (o.props.move === 'flutter' ? 300 : 1200) + Math.random() * 3000;
        },
      });
    }
  }

  /** Water that shimmers: every so often the water tiles swap between two pictures. */
  makeShimmer([a, b]) {
    this.waterTiles = new Set([a + 1, b + 1]); // tile indexes as the map stores them
    const tiles = this.layers.ground.filterTiles((t) => t.index === a + 1);
    if (a11y.reducedMotion()) return;
    let flip = false;
    this.time.addEvent({
      delay: 900, loop: true,
      callback: () => {
        if (a11y.reducedMotion()) return;
        flip = !flip;
        for (const t of tiles) t.index = ((t.x + t.y) % 2 === 0) === flip ? b + 1 : a + 1;
      },
    });
  }

  setTile(tl, tx, ty, index) {
    if (index < 0) { tl.removeTileAt(tx, ty); return; }
    const tile = tl.putTileAt(index + 1, tx, ty); // +1: Tiled gids start at 1
    // Colliding comes from the tileset's "collides" property.
    const props = tl.tileset[0].getTileProperties(index + 1);
    if (tile) tile.setCollision(!!(props && props.collides));
  }

  // ---------- darkness and the lantern's light ----------
  makeDarkness() {
    const { width, height } = this.scale;
    const make = (key, r, shade = 0.82) => {
      if (this.textures.exists(key)) return;
      const w = width * 2, h = height * 2;
      const tex = this.textures.createCanvas(key, w, h);
      const ctx = tex.getContext();
      ctx.fillStyle = `rgba(10,8,20,${shade})`;
      ctx.fillRect(0, 0, w, h);
      const g = ctx.createRadialGradient(w / 2, h / 2, r * 0.35, w / 2, h / 2, r);
      g.addColorStop(0, 'rgba(0,0,0,1)');
      g.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.globalCompositeOperation = 'destination-out';
      ctx.fillStyle = g;
      ctx.beginPath(); ctx.arc(w / 2, h / 2, r, 0, Math.PI * 2); ctx.fill();
      tex.refresh();
    };
    make('dark-small', LIGHT_SMALL);
    make('dark-lantern', LIGHT_LANTERN);
    // High contrast: the dark is lighter so walls and paths can be seen (the lantern still
    // decides what glowing traces show).
    make('dark-small-hc', LIGHT_SMALL, 0.6);
    make('dark-lantern-hc', LIGHT_LANTERN, 0.6);
    this.dark = this.add.image(0, 0, 'dark-small').setScrollFactor(0).setDepth(10000);
    // A warm tint inside the lantern circle
    this.glow = this.add.circle(0, 0, LIGHT_LANTERN - 8, 0xffe680, 0.08).setDepth(9999).setVisible(false);
  }

  updateLight() {
    // lightAfter: once that flag is set the lights are on, so the darkness goes (Dungeon 3)
    if (this.dark && this.opts.lightAfter) {
      const on = !!state.slot.flags[this.opts.lightAfter];
      this.dark.setVisible(!on);
      if (on) this.glow.setVisible(false);
    }
    if (this.dark && this.dark.visible) {
      const lantern = this.hasLantern();
      this.dark.setTexture((lantern ? 'dark-lantern' : 'dark-small') + (a11y.highContrast() ? '-hc' : ''));
      const cam = this.cameras.main;
      this.dark.setPosition(this.player.x - cam.worldView.x, this.player.y - cam.worldView.y);
      this.glow.setVisible(lantern).setPosition(this.player.x, this.player.y);
    }
    // Things only the lantern shows (also in daylight, like the duck tracks in the village)
    for (const o of this.objects) {
      if (!o.props.lantern || !o.sprite) continue;
      const show = o.active && this.lit(o);
      o.sprite.setVisible(show);
      if (show) o.sprite.setAlpha(a11y.reducedMotion() ? 1 : 0.75 + 0.25 * Math.sin(this.time.now / 250));
    }
  }

  // ---------- each frame ----------
  update(time, delta) {
    const p = this.player;
    if (!p || !p.body) return;
    this.updateLight();
    this.updateBubble();
    this.updateCritters(time);
    const talking = layer.isBusy(); // quest bubbles step aside for speech bubbles and cards
    for (const o of this.objects) if (o.mark) o.mark.setVisible(!talking);
    // Thinking time: a reflection question opens once the game has been calm for a moment.
    reflect.tick(time, { slot: state.slot, enabled: state.settings.reflections !== false, busy: layer.isBusy() || this.travelling, save: saveNow, after: () => this.buildHud() });
    if (layer.isBusy() || this.travelling) {
      p.setVelocity(0, 0);
      p.anims.play(`hero${this.avatar}-idle-${this.facing}`, true);
      layer.placeMarker(null);
      if (this.path) this.clearPath();
      return;
    }
    let d = input.dir();
    if (d.x || d.y) {
      if (this.path) this.clearPath(); // the keyboard or arrow pad always wins over a tap
      const n = d.x && d.y ? Math.SQRT1_2 : 1;
      d = { x: d.x * n, y: d.y * n };
    } else if (this.path) {
      d = this.followPath(time, delta || 16);
    }
    const pull = this.updateBells(time, !!(d.x || d.y));
    p.setVelocity(d.x * SPEED + pull.x, d.y * SPEED + pull.y);
    if (d.x || d.y) {
      this.facing = Math.abs(d.x) > Math.abs(d.y) + 0.01 ? (d.x < 0 ? 'left' : 'right') : (d.y < 0 ? 'up' : 'down');
      p.anims.play(`hero${this.avatar}-walk-${this.facing}`, true);
    } else {
      p.anims.play(`hero${this.avatar}-idle-${this.facing}`, true);
    }
    p.setDepth(p.y);

    this.checkFloor();

    this.target = this.findTarget();
    if (this.target !== this.lastTarget) {
      // Screen readers hear what is in front of the hero (the "!" that sighted players see).
      this.lastTarget = this.target;
      if (this.target) layer.announce(ui('look.inFront', { name: this.labelOf(this.target) }));
    }
    if (this.target) {
      const cam = this.cameras.main;
      const tgt = center(this.target.type === 'talk' ? this.interactables.find((o) => o.name === this.target.props.target) : this.target);
      layer.placeMarker(tgt.x - cam.worldView.x, tgt.y - 9 - cam.worldView.y);
    } else {
      layer.placeMarker(null);
    }
  }

  // ---------- tap or click to move ----------
  // A tap on the ground walks there, around walls and people. A tap on a person or a thing
  // walks up to it and talks or looks. Holding and sliding a finger keeps walking toward it.

  worldPoint(pointer) {
    return this.cameras.main.getWorldPoint(pointer.x, pointer.y);
  }

  onPointerDown(pointer) {
    if (layer.isBusy() || this.travelling) return;
    const w = this.worldPoint(pointer);
    this.dragging = true;
    this.dragFrom = { x: pointer.x, y: pointer.y };
    this.dragAt = this.time.now;
    const p = this.player;
    // Tapping yourself acts on what is just in front (like the A button).
    if (Math.abs(w.x - p.x) <= 8 && w.y >= p.y - 9 && w.y <= p.y + 9) {
      this.clearPath();
      if (this.target) this.interact(this.target);
      return;
    }
    const o = this.objectAt(w.x, w.y);
    if (o) this.walkToObject(o);
    else this.walkToPoint(w.x, w.y);
  }

  onPointerMove(pointer) {
    if (!this.dragging || !pointer.isDown || layer.isBusy() || this.travelling) return;
    if (Math.hypot(pointer.x - this.dragFrom.x, pointer.y - this.dragFrom.y) < 8) return;
    if (this.time.now - this.dragAt < 150) return;
    this.dragAt = this.time.now;
    const w = this.worldPoint(pointer);
    this.walkToPoint(w.x, w.y, { quiet: true });
  }

  onPointerUp() { this.dragging = false; }

  tileOfPlayer() { return [Math.floor(this.player.x / T), Math.floor((this.player.y + 4) / T)]; }

  /** If something has just appeared where the player stands (a building, a new neighbour), step aside. */
  unstick() {
    const blocked = this.blocker();
    const [tx, ty] = this.tileOfPlayer();
    if (!blocked(tx, ty)) return;
    const free = nearestFree(tx, ty, blocked, 6);
    if (!free.length) return;
    const far = ([x, y]) => Math.abs(x - tx) + Math.abs(y - ty);
    const [fx, fy] = free.sort((m, n) => far(m) - far(n))[0];
    this.clearPath();
    this.player.setPosition(fx * T + T / 2, fy * T + T / 2 - 4);
  }

  /** Tiles taken by an object (doors can be wide or tall). */
  objectTiles(o) {
    const tx = Math.floor(o.x / T), ty = Math.floor(o.y / T), out = [];
    for (let dy = 0; dy < (o.props.h || 1); dy++) for (let dx = 0; dx < (o.props.w || 1); dx++) out.push([tx + dx, ty + dy]);
    return out;
  }

  /** A blocked() test for this moment: walls, water, closed doors, people, and exits we are not aiming for. */
  blocker() {
    const people = new Set();
    for (const o of this.objects) {
      if (o.type === 'npc' && o.active !== false && o.sprite && o.sprite.body && o.sprite.body.enable) people.add(key(Math.floor(o.x / T), Math.floor(o.y / T)));
    }
    const exits = new Set(this.exits.filter((e) => this.present(e)).map((e) => key(Math.floor(e.x / T), Math.floor(e.y / T))));
    const W = this.map.width, H = this.map.height;
    return (tx, ty, { allowExits } = {}) => {
      if (tx < 0 || ty < 0 || tx >= W || ty >= H) return true;
      const k = key(tx, ty);
      if (people.has(k)) return true;
      if (!allowExits && exits.has(k)) return true;
      for (const l of [this.layers.ground, this.layers.structures]) {
        const tile = l.getTileAt(tx, ty);
        if (tile && tile.collides) return true;
      }
      return false;
    };
  }

  /** Key stones waiting to be pressed are walked around when there is another way. */
  stoneCost() {
    const live = new Set(this.keystones.filter((k) => this.present(k) && !this.flagOn(k.props.flag)).map((k) => key(Math.floor(k.x / T), Math.floor(k.y / T))));
    return (tx, ty) => (live.has(key(tx, ty)) ? 25 : 0);
  }

  /** The person or thing under a tap, if any (only what the player could talk to or look at). */
  objectAt(wx, wy) {
    let best = null, bestD = Infinity;
    for (const o of this.interactables) {
      if (o.active === false || !this.lit(o)) continue;
      const x0 = Math.floor(o.x / T) * T, y0 = Math.floor(o.y / T) * T;
      const x1 = x0 + (o.props.w || 1) * T, y1 = y0 + (o.props.h || 1) * T;
      const pad = 3, top = o.type === 'npc' ? 6 : 0;
      if (wx < x0 - pad || wx > x1 + pad || wy < y0 - pad - top || wy > y1 + pad) continue;
      const d = Math.hypot(wx - (x0 + x1) / 2, wy - (y0 + y1) / 2);
      if (d < bestD) { best = o; bestD = d; }
    }
    return best;
  }

  walkToPoint(wx, wy, { quiet = false } = {}) {
    const blocked = this.blocker();
    const tx = Math.floor(wx / T), ty = Math.floor(wy / T);
    // Exits are only walked onto when that is where the player tapped.
    const isBlocked = (x, y) => blocked(x, y, { allowExits: x === tx && y === ty });
    const goals = new Set(nearestFree(tx, ty, isBlocked).map(([x, y]) => key(x, y)));
    const path = findPath({ width: this.map.width, height: this.map.height, start: this.tileOfPlayer(), goals, blocked: isBlocked, extraCost: this.stoneCost() });
    if (!path) { if (!quiet) this.tapMark(wx, wy, false); return; }
    this.startPath(path, null);
    if (!quiet || !this.destMark) this.tapMark(wx, wy, true);
  }

  walkToObject(o) {
    const blocked = this.blocker();
    // Stand next to it, facing it. People behind a counter can be reached across it (talk spots).
    const targets = [o, ...this.interactables.filter((x) => x.type === 'talk' && x.active !== false && x.props.target === o.name)];
    const goals = new Map();
    const SIDES = [[0, 1, 'up'], [0, -1, 'down'], [-1, 0, 'right'], [1, 0, 'left']];
    for (const t of targets) {
      const tiles = this.objectTiles(t);
      const inside = new Set(tiles.map(([x, y]) => key(x, y)));
      for (const [x, y] of tiles) {
        for (const [dx, dy, facing] of SIDES) {
          const k = key(x + dx, y + dy);
          if (!inside.has(k) && !goals.has(k) && !blocked(x + dx, y + dy)) goals.set(k, facing);
        }
      }
    }
    const path = findPath({ width: this.map.width, height: this.map.height, start: this.tileOfPlayer(), goals: new Set(goals.keys()), blocked, extraCost: this.stoneCost() });
    if (!path) { const c = center(o); this.tapMark(c.x, c.y, false); return; }
    const end = path.length ? path[path.length - 1] : this.tileOfPlayer();
    this.clearPath();
    if (!path.length) { this.arrive(o, goals.get(key(end[0], end[1]))); return; }
    this.startPath(path, { o, facing: goals.get(key(end[0], end[1])) });
  }

  startPath(path, then) {
    this.clearPath();
    if (!path.length) return;
    this.path = path;
    this.pathI = 0;
    this.pathThen = then;
    this.pathBest = Infinity;
    this.pathStuckSince = this.time.now;
  }

  clearPath() {
    this.path = null;
    this.pathThen = null;
    if (this.destMark) { this.destMark.destroy(); this.destMark = null; }
    if (this.player && this.player.body) this.player.setVelocity(0, 0);
  }

  /** The direction to walk this frame to follow the route, or {0,0} when done or stuck. */
  followPath(time, delta) {
    const p = this.player;
    const step = Math.max(1.5, (SPEED * delta) / 1000);
    for (;;) {
      const [tx, ty] = this.path[this.pathI];
      const gx = tx * T + 8, gy = ty * T + 4; // feet on the middle of the tile
      const dx = gx - p.x, dy = gy - p.y, dist = Math.hypot(dx, dy);
      if (dist <= step) {
        this.pathI++;
        this.pathBest = Infinity;
        this.pathStuckSince = time;
        if (this.pathI >= this.path.length) {
          p.body.reset(gx, gy);
          const then = this.pathThen;
          this.clearPath();
          if (then) this.arrive(then.o, then.facing);
          return { x: 0, y: 0 };
        }
        continue;
      }
      // Bumped into something that moved in the way: give up quietly.
      if (dist < this.pathBest - 0.25) { this.pathBest = dist; this.pathStuckSince = time; }
      else if (time - this.pathStuckSince > 600) { this.clearPath(); return { x: 0, y: 0 }; }
      return { x: dx / dist, y: dy / dist };
    }
  }

  /** Walked up to a person or thing: face it and talk or look. */
  arrive(o, facing) {
    if (facing) this.facing = facing;
    this.player.anims.play(`hero${this.avatar}-idle-${this.facing}`, true);
    if (o && o.active !== false && this.lit(o) && !layer.isBusy() && !this.travelling) this.interact(o);
  }

  /** A small ring where the player tapped: steady while walking there, a quick red flash if there is no way. */
  tapMark(x, y, ok) {
    if (this.destMark) { this.destMark.destroy(); this.destMark = null; }
    const still = a11y.reducedMotion();
    const w = a11y.highContrast() ? 2.5 : 1.5;
    if (ok) {
      const ring = this.add.circle(x, y, 5).setStrokeStyle(w, 0xffffff, 0.95).setDepth(2);
      this.destMark = ring;
      if (!still) this.tweens.add({ targets: ring, scale: 0.6, duration: 450, yoyo: true, repeat: -1 });
    } else {
      // No way there: a red X, so the shape says it as well as the colour.
      const g = this.add.graphics({ x, y }).setDepth(2);
      g.lineStyle(w, 0xff6b6b, 1);
      g.lineBetween(-4, -4, 4, 4); g.lineBetween(-4, 4, 4, -4);
      if (still) this.time.delayedCall(600, () => g.destroy());
      else this.tweens.add({ targets: g, scale: 1.6, alpha: 0, duration: 500, onComplete: () => g.destroy() });
      layer.announce(ui('look.noWay'));
    }
  }

  /** A speech bubble over whoever is talking, so players can see which character it is. */
  updateBubble() {
    const who = layer.currentSpeaker();
    const s = who && this.speakerSprite(who);
    if (!s) { layer.placeBubble(null); return; }
    const cam = this.cameras.main;
    const x = s.x - cam.worldView.x, y = s.y - 10 - cam.worldView.y;
    if (x < 0 || x > cam.width || y < 0 || y > cam.height) { layer.placeBubble(null); return; }
    layer.placeBubble(x, y);
  }

  /** The sprite of an npc in this place (the nearest one, if the map has them twice). */
  speakerSprite(npcId) {
    let best = null, bestD = Infinity;
    for (const o of this.objects) {
      if (o.type !== 'npc' || o.props.npc !== npcId || !o.sprite || !o.sprite.visible || !this.present(o)) continue;
      const d = Phaser.Math.Distance.Between(o.x, o.y, this.player.x, this.player.y);
      if (d < bestD) { best = o.sprite; bestD = d; }
    }
    return best;
  }

  /** Key stones and exits react to where the player's feet are. */
  checkFloor() {
    const fx = this.player.x, fy = this.player.y + 5;
    const ex = this.exitAt(fx, fy - 5);
    if (ex && ex !== this.onExit && this.present(ex)) { this.onExit = ex; this.travel(ex.props.to, ex.props.spawn); return; }
    if (!ex) this.onExit = null;

    const tx = Math.floor(fx / T), ty = Math.floor(fy / T);
    const stone = this.keystones.find((k) => Math.floor(k.x / T) === tx && Math.floor(k.y / T) === ty);
    if (stone !== this.onStone) {
      this.onStone = stone;
      if (stone) this.stepOnStone(stone);
    }
  }

  exitAt(x, y) {
    const tx = Math.floor(x / T), ty = Math.floor((y + 5) / T);
    return this.exits.find((e) => Math.floor(e.x / T) === tx && Math.floor(e.y / T) === ty);
  }

  async stepOnStone(stone) {
    const p = stone.props;
    if (!this.present(stone) || this.flagOn(p.flag)) return;
    this.pressed = this.pressed || {};
    const list = this.pressed[p.group] = this.pressed[p.group] || [];
    if (list.includes(stone)) return;
    list.push(stone);
    const group = this.keystones.filter((k) => k.props.group === p.group);
    const right = list.every((k, i) => k.props.order === i + 1);
    this.refresh();
    if (!right) {
      // Gently pop the stones back up; nothing is lost.
      this.pressed[p.group] = [];
      this.time.delayedCall(350, () => this.refresh());
      if (p.resetDialogue) await this.talk(p.resetDialogue);
    } else if (list.length === group.length) {
      state.slot.flags[p.flag] = true;
      saveNow();
      if (!a11y.reducedMotion()) this.cameras.main.shake(250, 0.004);
      this.refresh();
      if (p.doneDialogue) await this.talk(p.doneDialogue);
    }
  }

  /** The thing just in front of the player, if any. */
  findTarget() {
    const [fx, fy] = FACING[this.facing];
    const probeX = this.player.x + fx * 12;
    const probeY = this.player.y + 4 + fy * 12;
    let best = null, bestD = 11;
    for (const o of this.interactables) {
      if (o.active === false || !this.lit(o)) continue;
      // Wide things (doors) can be reached anywhere along them.
      const { x: ox, y: oy } = center(o);
      const dist = Math.hypot(ox - probeX, oy - probeY);
      if (dist < bestD + ((o.props.w || 1) - 1) * 8) { best = o; bestD = dist; }
    }
    return best;
  }

  onAction() {
    if (layer.isBusy() || !this.target || this.travelling) return;
    this.interact(this.target);
  }

  async interact(o) {
    const slot = state.slot;
    if (o.type === 'talk') o = this.interactables.find((x) => x.name === o.props.target && x.active !== false);
    if (!o) return;
    if (o.type === 'npc') {
      const id = o.props.npc;
      slot.flags['talked_' + id] = true;
      await this.talk(dialogue.nodeFor(this.FILE, id, slot.flags));
      this.afterTalk(id);
    } else if (o.type === 'sign' || o.type === 'door' || o.type === 'critter') {
      await this.talk(this.nodeOf(o));
    } else if (o.type === 'gate') {
      const area = content.get('ui').areas[String(o.props.area)];
      const open = this.gateIsOpen(o);
      await this.talk(open ? (o.props.dialogue || 'gate_open') : (o.props.closedDialogue || 'gate_closed'), { area: t(area.title) });
    } else if (o.type === 'chest') {
      if (slot.flags[o.props.flag]) await this.say(ui('world.chestEmpty'));
      else {
        slot.flags[o.props.flag] = true;
        this.refresh();
        this.sparkle(o.x, o.y - 8);
        await this.talk(o.props.dialogue);
      }
    }
    this.refresh();
    saveNow();
  }

  /** The node a sign or animal says now. A "dialogues" list is said in turn, one per visit. */
  nodeOf(o) {
    if (!o.props.dialogues) return o.props.dialogue;
    const list = String(o.props.dialogues).split(',').map((x) => x.trim());
    const turns = this.turns = this.turns || {};
    const i = turns[o.props.dialogues] || 0;
    turns[o.props.dialogues] = (i + 1) % list.length;
    return list[i];
  }

  /** Subclasses can react after talking to someone. */
  afterTalk() {}

  async say(text) {
    await layer.say({ text });
    layer.closeDialogue();
  }

  talk(node, vars = {}) {
    if (!node) return Promise.resolve();
    input.clearHeld();
    return dialogue.run(this.FILE, node, {
      flags: state.slot.flags,
      vars: { name: playerName(), ...vars },
      startPuzzle: (id) => this.startPuzzle(id),
      give: (id) => this.give(id),
      achieve: (id) => { achievements.unlock(state.slot, id); saveNow(); },
      quest: (id) => this.completeQuest(id),
      travel: (scene, spawn) => this.travel(scene, spawn),
      changed: () => this.refresh(),
    });
  }

  // ---------- side quests: villagers who could use a hand ----------
  completeQuest(id) {
    const slot = state.slot;
    if (!quests.complete(slot, id)) return;
    const q = quests.defs()[id];
    layer.toast(ui('quests.done'), t(q.title));
    this.sparkle(this.player.x, this.player.y - 14);
    achievements.unlock(slot, 'good_helper');
    if (quests.allDone(slot)) achievements.unlock(slot, 'village_friend');
    saveNow();
  }

  // ---------- items, pieces and badges ----------
  itemDef(id) {
    for (const f of content.CONTENT_FILES) {
      const items = content.get(f) && content.get(f).items;
      if (items && items[id]) return items[id];
    }
    return null;
  }

  give(id) {
    const slot = state.slot;
    slot.items = slot.items || [];
    if (slot.items.includes(id)) return;
    const def = this.itemDef(id);
    if (!def) { console.error('Unknown item', id); return; }
    slot.items.push(id);
    slot.flags['got_' + id] = true;
    layer.toast(ui(def.kind === 'badge' ? 'journal.gotBadge' : def.kind === 'piece' ? 'journal.gotPiece' : 'journal.gotItem'), t(def.name));
    this.sparkle(this.player.x, this.player.y - 14);
    if (def.achievement) achievements.unlock(slot, def.achievement);
    // A wing finished without any hint earns a quiet extra achievement.
    if (def.wing && def.wing.every((fam) => this.puzzleDone(fam) && this.puzzleHints(fam) === 0)) achievements.unlock(slot, 'clear_thinker');
    saveNow();
    this.buildHud();
  }

  sparkle(x, y) {
    const s = this.add.image(x, y, 'fx', 5).setDepth(20000);
    if (a11y.reducedMotion()) this.tweens.add({ targets: s, alpha: 0, delay: 500, duration: 300, onComplete: () => s.destroy() });
    else this.tweens.add({ targets: s, y: y - 10, alpha: 0, scale: 2, duration: 700, onComplete: () => s.destroy() });
  }

  findPuzzle(ref) {
    return (content.get(this.FILE).puzzles || []).find((x) => (x.id === ref || x.family === ref) && forTier(x, getTier()));
  }

  puzzleDone(ref) { const p = this.findPuzzle(ref); return !!(p && state.slot.puzzles[p.id]); }
  puzzleHints(ref) { const p = this.findPuzzle(ref); return p && state.slot.puzzles[p.id] ? state.slot.puzzles[p.id].hints : 0; }

  /** Opens a puzzle by id or family (the version for the player's cycle) and records the result. */
  async startPuzzle(ref) {
    const slot = state.slot;
    const p = this.findPuzzle(ref);
    if (!p) { console.error('No puzzle for', ref, getTier()); return null; }
    const result = await puzzle.open(p);
    // Keeps the result on the save (and the hints, quietly, for the teacher view).
    progress.recordPuzzle(slot, p, result);
    if (result.solved) {
      if (p.flag) slot.flags[p.flag] = true;
      if (p.achievement) achievements.unlock(slot, p.achievement);
      saveNow();
      this.refresh();
    } else {
      saveNow();
    }
    return result;
  }

  // ---------- travel between places ----------
  travel(scene, spawn) {
    if (this.travelling) return;
    this.travelling = true;
    const slot = state.slot;
    slot.location = { scene, spawn, x: null, y: null, facing: 'down' };
    saveNow();
    layer.closeDialogue();
    layer.placeMarker(null);
    input.clearHeld();
    this.fadeThen(300, () => this.scene.start(scene, { spawn }));
  }

  /** Fades out, then goes on. With reduced motion there is no fade, just a short pause. */
  fadeThen(ms, fn) {
    if (a11y.reducedMotion()) { this.time.delayedCall(60, fn); return; }
    this.cameras.main.fadeOut(ms);
    this.cameras.main.once('camerafadeoutcomplete', fn);
  }

  // ---------- look around: a list of what is nearby (screen readers, switches, anyone) ----------

  /** A short name for a person, thing or path, from content. */
  labelOf(o) {
    if (!o) return '';
    if (o.type === 'talk') return this.labelOf(this.interactables.find((x) => x.name === o.props.target));
    if (o.type === 'npc') {
      const npc = (content.get(this.FILE).npcs || {})[o.props.npc];
      const name = npc ? t(npc.name) : ui('look.person');
      // Said in words too, for players who do not see the bubble over a villager's head
      return quests.openFor(state.slot, o.props.npc) ? ui('quests.needsHelp', { name }) : name;
    }
    const named = o.props.label && (content.get(this.FILE).labels || {})[o.props.label];
    if (named) return t(named);
    if (o.type === 'gate') {
      const area = content.get('ui').areas[String(o.props.area)];
      return ui('look.gate', { area: area ? t(area.title) : '' });
    }
    if (o.type === 'exit') {
      const sc = this.scene.get(o.props.to);
      const place = sc && sc.opts ? ui(sc.opts.place) : '';
      return ui('look.exit', { place });
    }
    if (o.type === 'chest') return ui(state.slot.flags[o.props.flag] ? 'look.chestOpen' : 'look.chest');
    if (o.type === 'keystone') return ui('look.keystone');
    if (o.type === 'door') return ui('look.door');
    return ui('look.sign');
  }

  /** "up and to the left, close" from the hero to a point. */
  whereIs(x, y) {
    const dx = (x - this.player.x) / T, dy = (y - this.player.y - 4) / T;
    const dist = Math.hypot(dx, dy);
    const v = dy < -0.7 ? 'up' : dy > 0.7 ? 'down' : '';
    const h = dx < -0.7 ? 'left' : dx > 0.7 ? 'right' : '';
    const dir = ui('look.dir.' + (v && h ? v + h[0].toUpperCase() + h.slice(1) : v || h || 'here'));
    const how = ui(dist <= 2.5 ? 'look.close' : dist <= 7 ? 'look.near' : 'look.far');
    return ui('look.where', { dir, how });
  }

  /** People, things and paths the hero could go to now, nearest first. */
  nearby() {
    const view = this.cameras.main.worldView;
    const pad = T * 4;
    const inView = (c) => c.x > view.x - pad && c.x < view.right + pad && c.y > view.y - pad && c.y < view.bottom + pad;
    const out = [];
    for (const o of this.interactables) {
      if (o.type === 'talk' || o.active === false || !this.lit(o)) continue;
      const c = center(o);
      if (inView(c)) out.push({ o, c, label: this.labelOf(o) });
    }
    for (const o of [...this.exits, ...this.keystones]) {
      if (!this.present(o) || (o.type === 'keystone' && this.flagOn(o.props.flag))) continue;
      const c = { x: o.x, y: o.y };
      if (inView(c)) out.push({ o, c, label: this.labelOf(o), walk: true });
    }
    out.forEach((it) => { it.d = Math.hypot(it.c.x - this.player.x, it.c.y - this.player.y); });
    return out.sort((a, b) => a.d - b.d).slice(0, 10);
  }

  openLook() {
    if (layer.isBusy()) return;
    input.clearHeld();
    this.clearPath();
    const close = () => layer.hidePanel();
    const facing = ui('look.face.' + this.facing);
    const items = this.nearby();
    const front = this.target ? ui('look.inFront', { name: this.labelOf(this.target) }) : '';
    const summary = [ui('look.youAre', { place: ui(this.opts.place) }), facing, front].filter(Boolean).join(' ');
    layer.showPanel(layer.el('section', { class: 'card look', 'aria-label': ui('look.title') },
      layer.el('h2', {}, ui('look.title')),
      layer.el('p', { class: 'help' }, summary),
      items.length
        ? layer.el('div', { class: 'options' }, items.map((it) => layer.el('button', {
          'data-test': 'look-item',
          onclick: () => {
            close();
            if (it.walk) this.walkToPoint(it.c.x, it.c.y);
            else this.walkToObject(it.o);
          },
        }, layer.el('strong', {}, it.label), layer.el('span', {}, ' · ' + this.whereIs(it.c.x, it.c.y)))))
        : layer.el('p', {}, ui('look.nothing')),
      layer.el('p', { class: 'help' }, ui('look.help')),
      layer.el('div', { class: 'actions' }, layer.el('button', { class: 'primary', onclick: close }, ui('common.back')))), { onCancel: close });
    layer.announce(summary);
  }

  // ---------- pause menu and journal ----------
  openPause() {
    if (layer.isBusy()) return;
    input.clearHeld();
    const close = () => layer.hidePanel();
    layer.showPanel(layer.el('section', { class: 'card', 'aria-label': ui('pause.menu') },
      layer.el('h2', {}, ui('pause.menu')),
      layer.el('div', { class: 'menu' },
        layer.el('button', { class: 'primary', onclick: close }, ui('pause.resume')),
        layer.el('button', { 'data-test': 'journal', onclick: () => this.openJournal() }, ui('journal.title')),
        layer.el('button', { 'data-test': 'change-look', onclick: () => this.changeLook() }, avatar.text('changeMyLook')),
        layer.el('button', { onclick: () => menus.settingsPanel(() => { this.buildHud(); this.applyTouch(); this.openPausePanelAgain(); }) }, ui('title.settings')),
        layer.el('button', { 'data-test': 'quit', onclick: () => this.quitToTitle() }, ui('pause.quit')))), { onCancel: close });
  }

  openPausePanelAgain() { layer.hidePanel(); this.openPause(); }

  /** The avatar maker, from the pause menu. The hero changes on the spot. */
  changeLook() {
    const slot = state.slot;
    const back = () => { layer.hideScreen(); this.openPause(); };
    layer.hidePanel();
    menus.lookScreen(avatar.lookOf(slot), (look) => {
      slot.look = look;
      saveNow();
      avatar.applyTexture(this, look);
      back();
    }, back);
  }

  openJournal() {
    const slot = state.slot;
    const got = achievements.listUnlocked(slot);
    const items = (slot.items || []).map((id) => ({ id, ...this.itemDef(id) })).filter((d) => d.name);
    const back = () => this.openPausePanelAgain();
    layer.showPanel(layer.el('section', { class: 'card journal', 'aria-label': ui('journal.title') },
      layer.el('h2', {}, ui('journal.title')),
      layer.el('div', { class: 'row', style: { justifyContent: 'flex-start' } },
        avatar.node(avatar.lookOf(slot)),
        layer.el('strong', {}, playerName()),
        layer.el('span', {}, slot.tier === 'E3' ? ui('cycle.c3') : ui('cycle.c2'))),
      items.length ? [
        layer.el('h3', {}, ui('journal.items')),
        layer.el('ul', { class: 'list items' }, items.map((d) => layer.el('li', {},
          layer.el('span', { class: 'fx', style: fxStyle(d.fx) }), layer.el('span', {}, layer.el('strong', {}, t(d.name)), ' · ', t(d.desc))))),
      ] : null,
      this.journalQuests(),
      layer.el('h3', {}, ui('journal.achievements')),
      got.length
        ? layer.el('ul', { class: 'list' }, got.map((a) => layer.el('li', {}, layer.el('strong', {}, t(a.name)), ' · ', t(a.desc))))
        : layer.el('p', {}, ui('journal.empty')),
      journalExtras({ slot, save: saveNow, reopen: () => this.openJournal() }),
      layer.el('div', { class: 'actions' }, layer.el('button', { class: 'primary', onclick: back }, ui('common.back')))), { onCancel: back });
  }

  /** The journal's list of villagers the player has helped (only what is done, never what is not). */
  journalQuests() {
    const done = quests.listDone(state.slot);
    if (!done.length) return null;
    const npcs = content.get('hub').npcs || {};
    return [
      layer.el('h3', {}, ui('quests.journal')),
      layer.el('ul', { class: 'list', 'data-test': 'journal-quests' }, done.map((q) => layer.el('li', {},
        layer.el('strong', {}, t(q.title)), npcs[q.giver] ? ' · ' + ui('quests.helped', { name: t(npcs[q.giver].name) }) : ''))),
    ];
  }

  quitToTitle() {
    this.savePosition();
    layer.hidePanel();
    layer.placeMarker(null);
    layer.hideTouch();
    this.fadeThen(250, () => this.scene.start('Title'));
  }

  // ---------- test helpers: stand in front of a named object, facing it ----------
  debugGoTo(name) {
    const o = this.objects.find((x) => x.name === name && x.active !== false) || this.objects.find((x) => x.name === name);
    if (!o) return false;
    const c = center(o);
    const spots = [[0, 16, 'up'], [0, -16, 'down'], [-16, 0, 'right'], [16, 0, 'left']];
    for (const [dx, dy, facing] of spots) {
      const x = c.x + dx, y = c.y + dy - 4;
      if (this.isFree(x, y + 4)) {
        this.player.setPosition(x, y);
        this.facing = facing;
        this.onStone = undefined;
        return true;
      }
    }
    return false;
  }

  /** Where a named object is on the page (CSS pixels), for tapping it in tests. */
  debugScreenOf(name) {
    const o = this.objects.find((x) => x.name === name && x.active !== false);
    if (!o) return null;
    const cam = this.cameras.main;
    const c = center(o);
    const r = this.game.canvas.getBoundingClientRect();
    return { x: r.left + ((c.x - cam.worldView.x) / cam.width) * r.width, y: r.top + ((c.y - cam.worldView.y) / cam.height) * r.height };
  }

  /** Puts the player right on top of an object (key stones, exits). */
  debugWalkTo(name) {
    const o = this.objects.find((x) => x.name === name);
    if (!o) return false;
    this.player.setPosition(o.x, o.y - 5);
    return true;
  }

  isFree(x, y) {
    return [this.layers.ground, this.layers.structures].every((l) => {
      const tile = l.getTileAtWorldXY(x, y);
      return !tile || !tile.collides;
    });
  }
}
