// Content checker. Pure JavaScript with no browser or Phaser code, so it runs in
// three places: the game (on load), tools/validate.html (in a browser) and
// tools/validate.mjs (on the command line and in the GitHub Pages workflow).
//
// Errors must be fixed. Warnings are advice (for example two puzzles of the same type in a row).

export const PUZZLE_TYPES = ['choice', 'sort', 'spot', 'sequence', 'match', 'predict', 'program', 'compose', 'cocreate', 'files', 'settings'];
export const KNOWN_TIERS = ['E2', 'E3', 'S1', 'S2', 'S3'];
import { parseLine } from './music.js';
import * as robot from './robot.js';
import { SETTING_KINDS } from './settingKinds.js';

export const ELEMENTS = ['1a', '1b', '1c', '2a', '2b', '2c', '3a', '3b', '4a', '4b', '5a', '6a', '6b', '7a', '7b'];
export const DIMENSIONS = Array.from({ length: 12 }, (_, i) => 'D' + (i + 1));
const LANGS = ['en', 'fr'];

function isText(v) {
  return v && typeof v === 'object' && !Array.isArray(v) && ('en' in v || 'fr' in v);
}

/** Walks every value; any {en, fr} object must have both languages filled in. */
function checkTexts(node, path, errors) {
  if (Array.isArray(node)) {
    node.forEach((v, i) => checkTexts(v, `${path}[${i}]`, errors));
  } else if (isText(node)) {
    for (const l of LANGS) {
      if (typeof node[l] !== 'string' || !node[l].trim()) errors.push(`${path}: missing "${l}" text`);
    }
  } else if (node && typeof node === 'object') {
    for (const [k, v] of Object.entries(node)) checkTexts(v, path ? `${path}.${k}` : k, errors);
  }
}

function checkTiers(item, where, errors) {
  if (item.tiers === undefined) return;
  if (!Array.isArray(item.tiers) || !item.tiers.length) {
    errors.push(`${where}: "tiers" must be a list like ["E2", "E3"]`);
    return;
  }
  for (const t of item.tiers) if (!KNOWN_TIERS.includes(t)) errors.push(`${where}: unknown tier "${t}"`);
}

function checkPuzzle(p, where, errors, npcIds) {
  if (!p.id) errors.push(`${where}: puzzle needs an "id"`);
  if (!ELEMENTS.includes(p.element)) errors.push(`${where}: "element" must be one of ${ELEMENTS.join(' ')} (got "${p.element}")`);
  if (!isText(p.application)) errors.push(`${where}: "application" (the sheet's student application, in en and fr) is required`);
  if (!PUZZLE_TYPES.includes(p.type)) errors.push(`${where}: unknown puzzle type "${p.type}"`);
  if (!isText(p.prompt)) errors.push(`${where}: "prompt" is required`);
  if (!isText(p.success)) errors.push(`${where}: "success" text is required`);
  checkTiers(p, where, errors);
  // Optional: the Framework dimensions a puzzle counts toward, when it is not just the sheet's own
  if (p.dcf !== undefined && (!Array.isArray(p.dcf) || p.dcf.some((d) => !DIMENSIONS.includes(d)))) errors.push(`${where}: "dcf" must be a list like ["D1"] (D1 to D12)`);

  if (p.type === 'sequence') {
    if (!Array.isArray(p.steps) || p.steps.length < 2) errors.push(`${where}: a sequence needs at least 2 "steps"`);
    else p.steps.forEach((s, i) => { if (!s.id || !isText(s.text)) errors.push(`${where}.steps[${i}]: needs "id" and "text"`); });
  }
  if (p.type === 'choice' || p.type === 'predict') {
    if (p.type === 'predict') {
      if (!Array.isArray(p.scene) || !p.scene.length) errors.push(`${where}: a predict puzzle needs a "scene" (a list of moments, each with "text")`);
      else p.scene.forEach((f, i) => { if (!isText(f.text)) errors.push(`${where}.scene[${i}]: needs "text"`); });
      if (!isText(p.question)) errors.push(`${where}: a predict puzzle needs a "question"`);
    }
    if (!Array.isArray(p.options) || p.options.length < 2 || p.options.length > 4) errors.push(`${where}: needs 2 to 4 "options"`);
    else {
      const right = p.options.filter((o) => o.correct).length;
      if (right !== 1) errors.push(`${where}: a choice needs exactly one option with "correct": true (found ${right})`);
      p.options.forEach((o, i) => {
        if (!isText(o.text)) errors.push(`${where}.options[${i}]: needs "text"`);
        if (!o.correct && !isText(o.hint)) errors.push(`${where}.options[${i}]: a wrong option needs a "hint" that helps the player try again`);
      });
    }
  }
  if (p.type === 'sort') {
    const bins = new Set((p.bins || []).map((b) => b.id));
    if (bins.size < 2 || bins.size > 3) errors.push(`${where}: a sort needs 2 or 3 "bins", each with an "id" and "text"`);
    if (!Array.isArray(p.items) || p.items.length < 2) errors.push(`${where}: a sort needs at least 2 "items"`);
    else p.items.forEach((it, i) => {
      const w = `${where}.items[${i}]`;
      const ok = Array.isArray(it.bin) ? it.bin : [it.bin];
      if (!it.id || !isText(it.text)) errors.push(`${w}: needs "id" and "text"`);
      if (!ok.length || ok.some((b) => !bins.has(b))) errors.push(`${w}: "bin" must name one of the bins (or a list of bins that are all right)`);
      if (ok.length < bins.size && !isText(it.hint)) errors.push(`${w}: needs a "hint" for when it goes in the wrong box`);
    });
  }
  if (p.type === 'match') {
    if (!Array.isArray(p.pairs) || p.pairs.length < 2) errors.push(`${where}: a match needs at least 2 "pairs"`);
    else p.pairs.forEach((pr, i) => {
      const w = `${where}.pairs[${i}]`;
      if (!pr.id || !pr.left || !isText(pr.left.text) || !pr.right || !isText(pr.right.text)) errors.push(`${w}: needs "id", "left.text" and "right.text"`);
      if (!isText(pr.hint)) errors.push(`${w}: needs a "hint" for a wrong pairing`);
    });
  }
  if (p.type === 'program') checkProgram(p, where, errors);
  if (p.type === 'compose') checkCompose(p, where, errors);
  if (p.type === 'cocreate') checkCocreate(p, where, errors, npcIds);
  if (p.type === 'files') checkFiles(p, where, errors);
  if (p.type === 'settings') checkSettings(p, where, errors);
  if (p.type === 'spot') {
    if (!p.picture) errors.push(`${where}: a spot puzzle needs a "picture"`);
    if (!isText(p.pictureAlt)) errors.push(`${where}: a spot puzzle needs "pictureAlt" (what the picture shows, for screen readers)`);
    const spots = p.spots || [];
    if (!spots.some((s) => s.clue)) errors.push(`${where}: a spot puzzle needs at least one spot with "clue": true`);
    spots.forEach((s, i) => {
      const w = `${where}.spots[${i}]`;
      if (!s.id || !isText(s.name)) errors.push(`${w}: needs "id" and "name"`);
      for (const k of ['x', 'y', 'w', 'h']) if (typeof s[k] !== 'number') errors.push(`${w}: "${k}" must be a number (percent of the picture)`);
      if (s.clue && !isText(s.why)) errors.push(`${w}: a clue needs "why" (what it gives away)`);
      if (!s.clue && !isText(s.hint)) errors.push(`${w}: a spot that is not a clue needs a "hint"`);
    });
  }
}

/** A robot puzzle (src/systems/robot.js): the grid must be sound and the puzzle solvable. */
function checkProgram(p, where, errors) {
  const mode = p.mode || 'build';
  if (!['build', 'fix', 'predict'].includes(mode)) { errors.push(`${where}: "mode" must be build, fix or predict`); return; }
  if (!Array.isArray(p.grid) || !p.grid.length || p.grid.some((r) => typeof r !== 'string')) { errors.push(`${where}: "grid" must be a list of rows (strings)`); return; }
  if (p.grid.some((r) => r.length !== p.grid[0].length)) errors.push(`${where}: every row of "grid" must be the same length`);
  if (p.grid.some((r) => /[^SG#*.]/.test(r))) errors.push(`${where}: "grid" can only use S G # * and .`);
  const g = robot.parseGrid(p.grid);
  if (!g.start) { errors.push(`${where}: "grid" needs an S (where the robot starts)`); return; }
  if (!g.goal && mode !== 'predict') errors.push(`${where}: "grid" needs a G (the goal)`);
  if (g.w > 7 || g.h > 6) errors.push(`${where}: "grid" is ${g.w} x ${g.h}; keep it to 7 x 6 so the card fits`);
  const commands = p.commands || ['up', 'down', 'left', 'right'];
  for (const c of commands) if (!robot.COMMANDS.includes(c)) errors.push(`${where}: unknown command "${c}" (use ${robot.COMMANDS.join(', ')})`);
  if (p.facing && !['up', 'down', 'left', 'right'].includes(p.facing)) errors.push(`${where}: "facing" must be up, down, left or right`);
  const okProgram = (prog, name) => {
    if (!prog || !Array.isArray(prog.main)) { errors.push(`${where}: "${name}" must be { "main": [...] } (and an optional "loop": { "times", "steps" })`); return false; }
    const all = [...prog.main, ...((prog.loop || {}).steps || [])];
    for (const c of all) if (c !== 'loop' && !robot.COMMANDS.includes(c)) { errors.push(`${where}: "${name}" uses unknown command "${c}"`); return false; }
    if (prog.main.includes('loop') && !(prog.loop && Array.isArray(prog.loop.steps) && prog.loop.times >= 2)) { errors.push(`${where}: "${name}" uses "loop" but has no "loop": { "times" (2 or more), "steps" }`); return false; }
    if (((prog.loop || {}).steps || []).includes('loop')) { errors.push(`${where}: a loop cannot hold another loop`); return false; }
    return true;
  };
  const facing = p.facing || 'right';
  if (mode === 'build') {
    if (!okProgram(p.solution, 'solution')) return;
    const r = robot.run(p.grid, p.solution, facing);
    if (r.outcome !== 'goal') errors.push(`${where}: "solution" does not reach the goal (${r.outcome})`);
    if (p.solution.main.length > (p.slots || 8)) errors.push(`${where}: "solution" needs more than "slots" (${p.slots || 8}) steps`);
    if (p.solution.loop && !p.loops) errors.push(`${where}: "solution" uses a loop but "loops" is not true`);
    if (p.solution.loop && p.solution.loop.steps.length > (p.loopSlots || 4)) errors.push(`${where}: the loop in "solution" is longer than "loopSlots"`);
    const extra = [...p.solution.main, ...((p.solution.loop || {}).steps || [])].filter((c) => c !== 'loop' && !commands.includes(c));
    if (extra.length) errors.push(`${where}: "solution" uses commands the player does not have: ${extra.join(', ')}`);
  } else {
    if (!okProgram(p.program, 'program')) return;
    const r = robot.run(p.grid, p.program, facing);
    if (mode === 'fix') {
      if (r.outcome === 'goal') errors.push(`${where}: in a fix puzzle the "program" must NOT reach the goal (it has a wrong step)`);
      if (!okProgram(p.solution, 'solution')) return;
      if (robot.run(p.grid, p.solution, facing).outcome !== 'goal') errors.push(`${where}: "solution" does not reach the goal`);
      const diff = robot.differences(p.program, p.solution);
      if (diff.length !== 1 || diff[0] === 'times') errors.push(`${where}: "solution" must change exactly one step of "program" (found ${diff.join(', ') || 'none'})`);
    }
    if (mode === 'predict' && r.outcome === 'wall') errors.push(`${where}: in a predict puzzle the robot should not bump into anything`);
  }
  if (!isText(p.hint) && !Object.values(p.hints || {}).some(isText)) errors.push(`${where}: a program puzzle needs a "hint" (or "hints" by outcome: wall, short, gears)`);
}

/** A message to build (src/systems/composePuzzle.js): rows of choices, each with a right answer. */
function checkCompose(p, where, errors) {
  const parts = p.parts;
  if (!Array.isArray(parts) || parts.length < 2) { errors.push(`${where}: a compose puzzle needs at least 2 "parts"`); return; }
  const ids = new Set();
  let choosable = 0;
  parts.forEach((part, i) => {
    const w = `${where}.parts[${i}]`;
    if (!part.id || !isText(part.label)) errors.push(`${w}: needs "id" and "label"`);
    if (ids.has(part.id)) errors.push(`${w}: "id" ${part.id} is used twice`);
    ids.add(part.id);
    if (!part.options) {
      if (!isText(part.text)) errors.push(`${w}: a part needs "options" to choose from, or "text" that is already written`);
      return;
    }
    choosable++;
    if (!Array.isArray(part.options) || part.options.length < 2 || part.options.length > 4) { errors.push(`${w}: give 2 to 4 "options"`); return; }
    if (!part.options.some((o) => o.correct)) errors.push(`${w}: at least one option needs "correct": true`);
    const oids = new Set();
    part.options.forEach((o, j) => {
      const ow = `${w}.options[${j}]`;
      if (!o.id || !isText(o.text)) errors.push(`${ow}: needs "id" and "text"`);
      if (oids.has(o.id)) errors.push(`${ow}: "id" ${o.id} is used twice in this part`);
      oids.add(o.id);
      if (!o.correct && !isText(o.hint)) errors.push(`${ow}: a wrong option needs a "hint"`);
    });
  });
  if (!choosable) errors.push(`${where}: at least one part needs "options" to choose from`);
}

/**
 * A device's quick settings (src/systems/settingsPuzzle.js): rows of choices, each with a right
 * answer; the device must not already be set right when the card opens.
 */
function checkSettings(p, where, errors) {
  const controls = p.controls;
  if (!Array.isArray(controls) || !controls.length) { errors.push(`${where}: a settings puzzle needs "controls"`); return; }
  if (p.device && !['laptop', 'tablet'].includes(p.device)) errors.push(`${where}: "device" must be laptop or tablet`);
  if (p.battery != null && !(Number.isInteger(p.battery) && p.battery >= 0 && p.battery <= 100)) errors.push(`${where}: "battery" must be a whole number from 0 to 100`);
  const ids = new Set();
  let wrongAtStart = 0;
  controls.forEach((c, i) => {
    const w = `${where}.controls[${i}]`;
    if (!c.id || !isText(c.label)) errors.push(`${w}: needs "id" and "label"`);
    if (ids.has(c.id)) errors.push(`${w}: "id" ${c.id} is used twice`);
    ids.add(c.id);
    if (c.kind && !SETTING_KINDS[c.kind]) errors.push(`${w}: "kind" must be one of ${Object.keys(SETTING_KINDS).join(', ')}`);
    if (!Array.isArray(c.options) || c.options.length < 2 || c.options.length > 4) { errors.push(`${w}: give 2 to 4 "options"`); return; }
    if (!c.options.some((o) => o.correct)) errors.push(`${w}: at least one option needs "correct": true`);
    if (c.options.filter((o) => o.start).length > 1) errors.push(`${w}: only one option can be the "start"`);
    const start = c.options.find((o) => o.start) || c.options[0];
    if (!start.correct) wrongAtStart++;
    const oids = new Set();
    c.options.forEach((o, j) => {
      const ow = `${w}.options[${j}]`;
      if (!o.id || !isText(o.text)) errors.push(`${ow}: needs "id" and "text"`);
      if (oids.has(o.id)) errors.push(`${ow}: "id" ${o.id} is used twice in this setting`);
      oids.add(o.id);
      if (c.kind && SETTING_KINDS[c.kind] && !SETTING_KINDS[c.kind].includes(o.value || o.id)) errors.push(`${ow}: "value" (or "id") must be one of ${SETTING_KINDS[c.kind].join(', ')} for a ${c.kind} setting`);
      if (!o.correct && !isText(o.hint)) errors.push(`${ow}: a wrong option needs a "hint"`);
    });
  });
  if (!wrongAtStart) errors.push(`${where}: every setting already starts on a right option, so there is nothing to change`);
}

/**
 * Work with teammates in a shared space (src/systems/cocreatePuzzle.js): pieces of the shared work,
 * and turns where a teammate does something and the player picks one answer.
 */
function checkCocreate(p, where, errors, npcIds) {
  const people = (id) => id === 'you' || !npcIds || npcIds.has(id);
  if (!isText(p.project)) errors.push(`${where}: a cocreate puzzle needs a "project" (the name of the shared work)`);
  if (p.look && !['story', 'map', 'film'].includes(p.look)) errors.push(`${where}: "look" must be story, map or film`);
  const team = p.team || [];
  if (!Array.isArray(team) || !team.length) errors.push(`${where}: a cocreate puzzle needs a "team" (the ids of the teammates, from "npcs")`);
  else team.forEach((id) => { if (id === 'you' || !people(id)) errors.push(`${where}: "team" has "${id}", which is not a person in "npcs"`); });
  const turns = p.turns;
  if (!Array.isArray(turns) || !turns.length || turns.length > 4) { errors.push(`${where}: a cocreate puzzle needs 1 to 4 "turns"`); return; }
  const moments = new Set(['start']);
  turns.forEach((turn, i) => {
    const w = `${where}.turns[${i}]`;
    moments.add(`move${i + 1}`); moments.add(`done${i + 1}`);
    if (!team.includes(turn.who)) errors.push(`${w}: "who" must be one of the "team"`);
    if (!isText(turn.move)) errors.push(`${w}: needs "move" (what the teammate does)`);
    if (i < turns.length - 1 && !isText(turn.reply)) errors.push(`${w}: needs a "reply" (how the teammate answers when the team adapts)`);
    const opts = turn.options;
    if (!Array.isArray(opts) || opts.length < 2 || opts.length > 4) { errors.push(`${w}: needs 2 to 4 "options"`); return; }
    const right = opts.filter((o) => o.correct).length;
    if (right !== 1) errors.push(`${w}: needs exactly one option with "correct": true (found ${right})`);
    const ids = new Set();
    opts.forEach((o, j) => {
      const ow = `${w}.options[${j}]`;
      if (!o.id || !isText(o.text)) errors.push(`${ow}: needs "id" and "text"`);
      if (ids.has(o.id)) errors.push(`${ow}: "id" ${o.id} is used twice in this turn`);
      ids.add(o.id);
      if (!o.correct && !isText(o.hint)) errors.push(`${ow}: a wrong option needs a "hint"`);
    });
  });
  const pieces = p.pieces;
  if (!Array.isArray(pieces) || !pieces.length) { errors.push(`${where}: a cocreate puzzle needs "pieces" (what is in the shared space)`); return; }
  const pids = new Set();
  pieces.forEach((pc, i) => {
    const w = `${where}.pieces[${i}]`;
    if (!pc.id || !isText(pc.text)) errors.push(`${w}: needs "id" and "text"`);
    if (pids.has(pc.id)) errors.push(`${w}: "id" ${pc.id} is used twice`);
    pids.add(pc.id);
    if (!people(pc.by) || (pc.by !== 'you' && !team.includes(pc.by))) errors.push(`${w}: "by" must be "you" or one of the "team"`);
    if (pc.kind && !['text', 'comment', 'suggest'].includes(pc.kind)) errors.push(`${w}: "kind" must be text, comment or suggest`);
    for (const k of ['show', 'erase', 'restore', 'hide']) if (pc[k] !== undefined && !moments.has(pc[k])) errors.push(`${w}: "${k}" must be start, or moveN / doneN for a turn N that exists (got "${pc[k]}")`);
  });
}

/**
 * A file window (src/systems/filesPuzzle.js): folders and files, and in each mode one right answer
 * the player can reach (a file to find, a word that finds it, or a name and a folder to save in).
 */
function checkFiles(p, where, errors) {
  const mode = p.mode || 'find';
  if (!['find', 'search', 'save'].includes(mode)) { errors.push(`${where}: "mode" must be find, search or save`); return; }
  const folders = p.folders || [];
  const files = p.files || [];
  if (!Array.isArray(folders) || !Array.isArray(files)) { errors.push(`${where}: "folders" and "files" must be lists`); return; }
  const fids = new Set();
  folders.forEach((f, i) => {
    const w = `${where}.folders[${i}]`;
    if (!f.id || !isText(f.name)) errors.push(`${w}: needs "id" and "name"`);
    if (fids.has(f.id)) errors.push(`${w}: folder "${f.id}" is listed twice`);
    fids.add(f.id);
  });
  folders.forEach((f, i) => {
    if (f.parent !== undefined && !fids.has(f.parent)) errors.push(`${where}.folders[${i}]: "parent" must be another folder's id (got "${f.parent}")`);
    // no folder may be inside itself
    const seen = new Set();
    for (let at = f; at && at.parent; at = folders.find((x) => x.id === at.parent)) {
      if (seen.has(at.id)) { errors.push(`${where}.folders[${i}]: folders go round in a circle`); break; }
      seen.add(at.id);
    }
  });
  const ids = new Set();
  files.forEach((f, i) => {
    const w = `${where}.files[${i}]`;
    if (!f.id || !isText(f.name)) errors.push(`${w}: needs "id" and "name"`);
    if (ids.has(f.id) || fids.has(f.id)) errors.push(`${w}: id "${f.id}" is used twice`);
    ids.add(f.id);
    if (f.in !== undefined && !fids.has(f.in)) errors.push(`${w}: "in" must be a folder's id (got "${f.in}")`);
  });
  const wrongFileHint = (f, w) => { if (f.id !== p.target && !isText(f.hint) && !isText(p.hint)) errors.push(`${w}: a file that is not the answer needs a "hint" (or give the puzzle a "hint")`); };
  if (mode === 'find') {
    if (!ids.has(p.target)) errors.push(`${where}: "target" must be the id of one of the "files"`);
    if (files.length < 2) errors.push(`${where}: a find puzzle needs at least 2 "files"`);
    files.forEach((f, i) => wrongFileHint(f, `${where}.files[${i}]`));
  }
  if (mode === 'search') {
    if (!ids.has(p.target)) errors.push(`${where}: "target" must be the id of one of the "files"`);
    const words = p.search;
    if (!Array.isArray(words) || words.length < 2 || words.length > 4) { errors.push(`${where}: a search puzzle needs 2 to 4 "search" words`); return; }
    let finds = 0;
    const shown = new Set();
    words.forEach((wd, i) => {
      const w = `${where}.search[${i}]`;
      if (!wd.id || !isText(wd.text)) errors.push(`${w}: needs "id" and "text"`);
      if (!Array.isArray(wd.results)) { errors.push(`${w}: needs "results" (a list of file ids, can be empty)`); return; }
      for (const r of wd.results) { if (!ids.has(r)) errors.push(`${w}: "results" has "${r}", which is not one of the "files"`); shown.add(r); }
      if (!isText(wd.hint)) { if (wd.results.includes(p.target)) finds++; else errors.push(`${w}: a word that does not find the file needs a "hint"`); }
    });
    if (!finds) errors.push(`${where}: at least one search word (with no "hint") must find the "target"`);
    files.forEach((f, i) => { if (shown.has(f.id)) wrongFileHint(f, `${where}.files[${i}]`); });
  }
  if (mode === 'save') {
    if (!fids.has(p.target)) errors.push(`${where}: "target" must be the id of the folder to save in`);
    const names = p.names;
    if (!Array.isArray(names) || names.length < 2 || names.length > 4) { errors.push(`${where}: a save puzzle needs 2 to 4 "names"`); return; }
    const right = names.filter((n) => n.correct).length;
    if (right !== 1) errors.push(`${where}: a save puzzle needs exactly one name with "correct": true (found ${right})`);
    names.forEach((n, i) => {
      const w = `${where}.names[${i}]`;
      if (!n.id || !isText(n.text)) errors.push(`${w}: needs "id" and "text"`);
      if (!n.correct && !isText(n.hint)) errors.push(`${w}: a wrong name needs a "hint"`);
    });
    folders.forEach((f, i) => { if (f.id !== p.target && !isText(f.hint) && !isText(p.folderHint)) errors.push(`${where}.folders[${i}]: a folder that is not the answer needs a "hint" (or give the puzzle a "folderHint")`); });
  }
}

const MUSIC_CHANNELS = ['pulse1', 'pulse2', 'triangle', 'noise'];

/** Songs in music.json: known channels, valid notes, and every bar the right length. */
function checkMusic(songs, name, errors) {
  for (const [id, song] of Object.entries(songs)) {
    const where = `${name}.songs.${id}`;
    if (!(song.bpm > 0)) errors.push(`${where}: "bpm" must be a number`);
    const barSteps = (song.stepsPerBeat || 2) * (song.beatsPerBar || 4);
    for (const ch of Object.keys(song.channels || {})) {
      if (!MUSIC_CHANNELS.includes(ch)) errors.push(`${where}: unknown channel "${ch}" (use ${MUSIC_CHANNELS.join(', ')})`);
    }
    if (!Array.isArray(song.order) || !song.order.length) { errors.push(`${where}: "order" must list its parts`); continue; }
    for (const p of song.order) if (!(song.parts || {})[p]) errors.push(`${where}: "order" names a missing part "${p}"`);
    for (const [pid, part] of Object.entries(song.parts || {})) {
      const lengths = new Set();
      for (const [ch, line] of Object.entries(part)) {
        const w = `${where}.parts.${pid}.${ch}`;
        if (!(song.channels || {})[ch]) errors.push(`${w}: no settings for this channel in "channels"`);
        try {
          String(line).split('|').forEach((bar, i) => {
            const n = parseLine(bar).steps;
            if (n !== barSteps) errors.push(`${w}: bar ${i + 1} is ${n} steps long, should be ${barSteps}`);
          });
          lengths.add(parseLine(line).steps);
        } catch (e) { errors.push(`${w}: ${e.message}`); }
      }
      if (lengths.size > 1) errors.push(`${where}.parts.${pid}: its channels are not the same length`);
    }
  }
}

/**
 * files: { ui: {...}, hub: {...}, area2: {...} } (parsed JSON)
 * returns { errors: [], warnings: [] }
 */
export function validateContent(files) {
  const errors = [];
  const warnings = [];
  const refs = []; // give: and achieve: actions, checked once every file is read

  for (const [name, data] of Object.entries(files)) {
    if (!data || typeof data !== 'object') { errors.push(`${name}: could not be read as JSON`); continue; }
    if (data.schemaVersion !== 1) errors.push(`${name}: "schemaVersion" must be 1`);
    checkTexts(data, name, errors);
    if (data.songs) checkMusic(data.songs, name, errors);

    const dialogue = data.dialogue || {};
    const puzzles = data.puzzles || [];
    const puzzleIds = new Set();
    const familyIds = new Set();

    puzzles.forEach((p, i) => {
      const where = `${name}.puzzles[${i}]${p.id ? ' (' + p.id + ')' : ''}`;
      checkPuzzle(p, where, errors, data.npcs ? new Set(Object.keys(data.npcs)) : null);
      if (puzzleIds.has(p.id)) errors.push(`${where}: duplicate puzzle id`);
      puzzleIds.add(p.id);
      if (p.family) familyIds.add(p.family);
    });

    // Variety rule: no two content puzzles in a row of the same type (per tier).
    // The final room's chain of tricks ("finale": true) is a chain of choices by design.
    for (const tier of ['E2', 'E3']) {
      const seq = puzzles.filter((p) => !p.finale && (!p.tiers || p.tiers.includes(tier)));
      for (let i = 1; i < seq.length; i++) {
        if (seq[i].type === seq[i - 1].type) {
          warnings.push(`${name}: ${seq[i - 1].id} and ${seq[i].id} are both "${seq[i].type}" puzzles in a row for ${tier}`);
        }
      }
    }

    // Each family needs a version for each tier it is written for, and no tier twice.
    for (const fam of familyIds) {
      const members = puzzles.filter((p) => p.family === fam);
      for (const tier of ['E2', 'E3']) {
        const n = members.filter((p) => !p.tiers || p.tiers.includes(tier)).length;
        if (n === 0) warnings.push(`${name}: puzzle family "${fam}" has no version for ${tier}`);
        if (n > 1) errors.push(`${name}: puzzle family "${fam}" has ${n} versions for ${tier}`);
      }
    }

    // A dialogue action can start a puzzle by its id or by its family (the version for the player's cycle).
    const puzzleRefs = new Set([...puzzleIds, ...familyIds]);

    // Dialogue: every link must point to something that exists.
    for (const [nodeId, lines] of Object.entries(dialogue)) {
      if (!Array.isArray(lines) || !lines.length) { errors.push(`${name}.dialogue.${nodeId}: must be a list of lines`); continue; }
      lines.forEach((line, i) => {
        const where = `${name}.dialogue.${nodeId}[${i}]`;
        if (!isText(line.text)) errors.push(`${where}: needs "text"`);
        if (line.speaker && data.npcs && !data.npcs[line.speaker]) errors.push(`${where}: unknown speaker "${line.speaker}"`);
        checkTiers(line, where, errors);
        for (const c of line.choices || []) {
          if (c.next && !dialogue[c.next]) errors.push(`${where}: choice goes to missing node "${c.next}"`);
          if (c.action) checkAction(c.action, where, puzzleRefs, dialogue, errors, data.quests);
        }
        if (line.action) checkAction(line.action, where, puzzleRefs, dialogue, errors, data.quests);
        for (const a of [line.action, ...(line.choices || []).map((c) => c.action)]) if (a) refs.push({ a, where });
      });
    }
    for (const [npcId, npc] of Object.entries(data.npcs || {})) {
      for (const d of npc.dialogue || []) {
        if (!dialogue[d.node]) errors.push(`${name}.npcs.${npcId}: dialogue node "${d.node}" does not exist`);
      }
    }
    // Side quests: a villager, the puzzles that make it up, and what it helps develop.
    for (const [qid, q] of Object.entries(data.quests || {})) {
      const where = `${name}.quests.${qid}`;
      if (!isText(q.title)) errors.push(`${where}: needs a "title"`);
      if (!q.flag) errors.push(`${where}: needs a "flag" (set when the quest is done)`);
      if (!data.npcs || !data.npcs[q.giver]) errors.push(`${where}: "giver" must be a person from "npcs" (got "${q.giver}")`);
      if (!DIMENSIONS.includes(q.dcf)) errors.push(`${where}: "dcf" must be a Framework dimension like "D1" or "D2"`);
      if (!Array.isArray(q.elements) || !q.elements.length || q.elements.some((e) => !ELEMENTS.includes(e))) errors.push(`${where}: "elements" must list element codes like ["3a"]`);
      if (!Array.isArray(q.families) || !q.families.length) errors.push(`${where}: "families" must list its puzzles`);
      else for (const f of q.families) if (!puzzleRefs.has(f)) errors.push(`${where}: puzzle "${f}" does not exist`);
    }
    // Scenes played when the player comes home after the village has grown
    (data.arrivals || []).forEach((a, i) => {
      if (!a.if || !a.seen || !dialogue[a.node]) errors.push(`${name}.arrivals[${i}]: needs "if", "seen" and a "node" that exists`);
      if (a.quest && !(data.quests || {})[a.quest]) errors.push(`${name}.arrivals[${i}]: missing quest "${a.quest}"`);
    });
  }
  checkReflections(files, errors, warnings);
  checkRegistry(files, errors, warnings);
  checkLengths(files, warnings);

  // Items and achievements named in dialogue must exist somewhere.
  const items = new Set(Object.values(files).flatMap((d) => Object.keys((d && d.items) || {})));
  const achievements = new Set(Object.keys((files.ui && files.ui.achievements) || {}));
  for (const { a, where } of refs) {
    const [kind, arg] = String(a).split(':');
    if (kind === 'give' && !items.has(arg)) errors.push(`${where}: gives unknown item "${arg}"`);
    if (kind === 'achieve' && files.ui && !achievements.has(arg)) errors.push(`${where}: unknown achievement "${arg}"`);
  }
  for (const d of Object.values(files)) {
    for (const [id, it] of Object.entries((d && d.items) || {})) {
      if (it.achievement && files.ui && !achievements.has(it.achievement)) errors.push(`item ${id}: unknown achievement "${it.achievement}"`);
    }
  }
  return { errors, warnings };
}

/**
 * Question cards are laid out to fit one screen without scrolling (src/ui/cardFit.js).
 * These limits are a little above the longest texts that are known to fit; anything longer
 * gets a warning here. The real check is `node tests/cards.mjs`, which opens every card.
 */
export const FIT_LIMITS = {
  prompt: 185, success: 210, hint: 140, why: 120,
  option: 100, optionCount: 4,
  sceneLine: 100, sceneCount: 4, question: 70,
  sortItem: 90, sortCount: 6, binCount: 3,
  matchSide: 95, pairCount: 5,
  step: 80, stepCount: 5,
  clueWhy: 120, clueCount: 3,
  partLabel: 24, partOption: 70, partCount: 6, partOptions: 3,
  piece: 80, pieceCount: 7, move: 110, turnOption: 80, turnOptions: 3, turnCount: 3,
  fileName: 40, folderCount: 6, filesPerFolder: 5, searchWord: 28, searchWords: 4, saveName: 34, saveText: 90,
  controlLabel: 22, controlOption: 24, controlCount: 4, controlOptions: 3, screen: 110,
};

function checkLengths(files, warnings) {
  const L = FIT_LIMITS;
  const tell = (where, what) => warnings.push(`${where}: ${what}. The card may need scrolling: check with "node tests/cards.mjs"`);
  const long = (where, what, text, max) => {
    if (!isText(text)) return;
    for (const l of LANGS) if (typeof text[l] === 'string' && text[l].length > max) tell(where, `${what} (${l}) is ${text[l].length} characters, more than ${max}`);
  };
  const many = (where, what, list, max) => { if (Array.isArray(list) && list.length > max) tell(where, `${list.length} ${what}, more than ${max}`); };
  for (const [name, data] of Object.entries(files)) {
    if (!data) continue;
    for (const p of data.puzzles || []) {
      const where = `${name}: puzzle ${p.id}`;
      long(where, 'prompt', p.prompt, L.prompt);
      long(where, 'success', p.success, L.success);
      long(where, 'hint', p.hint, L.hint);
      for (const h of Object.values(p.hints || {})) long(where, 'hint', h, L.hint);
      long(where, 'help line', p.help, L.hint);
      long(where, 'question', p.question, L.question);
      many(where, 'answers', p.options, L.optionCount);
      for (const o of p.options || []) { long(where, 'answer', o.text, L.option); long(where, 'hint', o.hint, L.hint); }
      many(where, 'scene lines', p.scene, L.sceneCount);
      for (const f of p.scene || []) long(where, 'scene line', f.text, L.sceneLine);
      many(where, 'items to sort', p.items, L.sortCount);
      many(where, 'boxes', p.bins, L.binCount);
      for (const it of p.items || []) { long(where, 'item', it.text, L.sortItem); long(where, 'hint', it.hint, L.hint); long(where, 'note', it.why, L.why); }
      many(where, 'message parts', p.parts, L.partCount);
      for (const part of p.parts || []) {
        long(where, 'part label', part.label, L.partLabel);
        long(where, 'written part', part.text, L.partOption * 2);
        many(where, `choices in part ${part.id}`, part.options, L.partOptions);
        for (const o of part.options || []) { long(where, 'choice', o.text, L.partOption); long(where, 'hint', o.hint, L.hint); }
      }
      many(where, 'turns', p.turns, L.turnCount);
      many(where, 'pieces in the shared space', p.pieces, L.pieceCount);
      for (const pc of p.pieces || []) long(where, 'piece', pc.text, L.piece);
      for (const turn of p.turns || []) {
        long(where, 'move', turn.move, L.move);
        long(where, 'reply', turn.reply, L.hint);
        many(where, 'answers in a turn', turn.options, L.turnOptions);
        for (const o of turn.options || []) { long(where, 'answer', o.text, L.turnOption); long(where, 'hint', o.hint, L.hint); }
      }
      if (p.type === 'files') {
        many(where, 'folders', p.folders, L.folderCount);
        for (const f of p.folders || []) { long(where, 'folder name', f.name, L.fileName); long(where, 'hint', f.hint, L.hint); }
        for (const f of p.files || []) { long(where, 'file name', f.name, L.fileName); long(where, 'hint', f.hint, L.hint); }
        const per = {};
        for (const f of p.files || []) per[f.in || ''] = (per[f.in || ''] || 0) + 1;
        for (const f of p.folders || []) per[f.parent || ''] = (per[f.parent || ''] || 0) + 1;
        for (const [k, n] of Object.entries(per)) if (n > L.filesPerFolder) tell(where, `${n} things in folder "${k || 'top'}", more than ${L.filesPerFolder}`);
        many(where, 'search words', p.search, L.searchWords);
        for (const w of p.search || []) { long(where, 'search word', w.text, L.searchWord); long(where, 'hint', w.hint, L.hint); many(where, `results for ${w.id}`, w.results, L.filesPerFolder); }
        many(where, 'names', p.names, L.optionCount);
        for (const n of p.names || []) { long(where, 'name', n.text, L.saveName); long(where, 'hint', n.hint, L.hint); }
        long(where, 'what is saved', p.save && p.save.text, L.saveText);
        long(where, 'hint', p.folderHint, L.hint);
      }
      if (p.type === 'settings') {
        many(where, 'settings', p.controls, L.controlCount);
        long(where, 'screen words', p.screen, L.screen);
        long(where, 'caption', p.caption, L.controlOption * 2);
        for (const c of p.controls || []) {
          long(where, 'setting name', c.label, L.controlLabel);
          many(where, `choices in setting ${c.id}`, c.options, L.controlOptions);
          for (const o of c.options || []) { long(where, 'choice', o.text, L.controlOption); long(where, 'hint', o.hint, L.hint); }
        }
      }
      many(where, 'pairs', p.pairs, L.pairCount);
      for (const pr of p.pairs || []) {
        long(where, 'left side', pr.left && pr.left.text, L.matchSide);
        long(where, 'right side', pr.right && pr.right.text, L.matchSide);
        long(where, 'hint', pr.hint, L.hint);
        long(where, 'note', pr.why, L.why);
      }
      many(where, 'steps', p.steps, L.stepCount);
      for (const st of p.steps || []) { long(where, 'step', st.text, L.step); long(where, 'hint', st.hint, L.hint); }
      many(where, 'clues', (p.spots || []).filter((x) => x.clue), L.clueCount);
      for (const sp of p.spots || []) { long(where, 'clue note', sp.why, L.clueWhy); long(where, 'hint', sp.hint, L.hint); }
    }
    for (const r of data.reflections || []) {
      const where = `${name}: reflection ${r.id}`;
      long(where, 'question', r.prompt, L.prompt);
      many(where, 'answers', r.options, L.optionCount);
      for (const o of r.options || []) long(where, 'answer', o.text, L.option);
    }
  }
}

function checkAction(action, where, puzzleIds, dialogue, errors, quests) {
  const [kind, arg] = String(action).split(':');
  if (kind === 'puzzle' && !puzzleIds.has(arg)) errors.push(`${where}: action starts missing puzzle "${arg}"`);
  else if (kind === 'goto' && !dialogue[arg]) errors.push(`${where}: action goes to missing node "${arg}"`);
  else if (kind === 'quest' && !(quests || {})[arg]) errors.push(`${where}: action finishes missing quest "${arg}"`);
  else if (!['puzzle', 'goto', 'set', 'unset', 'give', 'achieve', 'travel', 'quest'].includes(kind)) errors.push(`${where}: unknown action "${action}"`);
}

// ---------- teacher layer: reflections and the progress-code registry ----------

/** Thinking-time questions ("reflections" in a content file). Every answer is a good answer. */
function checkReflections(files, errors, warnings) {
  const seen = new Set();
  for (const [name, data] of Object.entries(files)) {
    const list = (data && data.reflections) || [];
    if (!Array.isArray(list)) { errors.push(`${name}.reflections: must be a list`); continue; }
    list.forEach((r, i) => {
      const where = `${name}.reflections[${i}]${r.id ? ' (' + r.id + ')' : ''}`;
      if (!r.id) errors.push(`${where}: needs an "id"`);
      if (seen.has(r.id)) errors.push(`${where}: duplicate reflection id`);
      seen.add(r.id);
      if (r.element !== undefined && !ELEMENTS.includes(r.element)) errors.push(`${where}: unknown element "${r.element}"`);
      if (r.element === undefined && data.area === undefined) errors.push(`${where}: needs an "element" (or put it in an area file to make it about the whole area)`);
      if (!r.after || typeof r.after !== 'string') errors.push(`${where}: needs "after" (the story flag that makes it show)`);
      if (!isText(r.prompt)) errors.push(`${where}: "prompt" is required`);
      if (r.speaker && data.npcs && !data.npcs[r.speaker]) errors.push(`${where}: unknown speaker "${r.speaker}"`);
      checkTiers(r, where, errors);
      if (!Array.isArray(r.options) || r.options.length < 2 || r.options.length > 4) errors.push(`${where}: needs 2 to 4 "options"`);
      else {
        const ids = new Set();
        r.options.forEach((o, j) => {
          if (!o.id || !isText(o.text)) errors.push(`${where}.options[${j}]: needs "id" and "text"`);
          if (ids.has(o.id)) errors.push(`${where}.options[${j}]: duplicate option id "${o.id}"`);
          ids.add(o.id);
          if (o.correct !== undefined || o.hint !== undefined) errors.push(`${where}.options[${j}]: a reflection has no right or wrong answer (remove "correct" and "hint")`);
        });
      }
    });
    const families = new Set(list.filter((r) => r.family).map((r) => r.family));
    for (const fam of families) {
      const members = list.filter((r) => r.family === fam);
      for (const tier of ['E2', 'E3']) {
        const n = members.filter((r) => !r.tiers || r.tiers.includes(tier)).length;
        if (n === 0) warnings.push(`${name}: reflection family "${fam}" has no version for ${tier}`);
        if (n > 1) errors.push(`${name}: reflection family "${fam}" has ${n} versions for ${tier}`);
      }
      if (new Set(members.map((r) => r.options && r.options.length)).size > 1) warnings.push(`${name}: the versions of reflection "${fam}" have different numbers of options`);
    }
  }
}

/**
 * content/progress.json lists, in a fixed order, everything a progress code stores.
 * Anything missing from it would be invisible to teachers, so that is an error.
 */
function checkRegistry(files, errors, warnings) {
  const reg = files.progress && files.progress.order;
  if (!reg) return;
  const all = Object.entries(files).filter(([, d]) => d && typeof d === 'object');
  const inContent = {
    puzzles: all.flatMap(([, d]) => (d.puzzles || []).map((p) => p.family || p.id)),
    reflections: all.flatMap(([, d]) => (Array.isArray(d.reflections) ? d.reflections : []).map((r) => r.family || r.id)),
    items: all.flatMap(([, d]) => Object.keys(d.items || {})),
    achievements: Object.keys((files.ui && files.ui.achievements) || {}),
  };
  // Files that are not loaded (the game does not load every file in every place) cannot be checked for leftovers.
  const complete = { puzzles: true, reflections: true, items: true, achievements: !!files.ui };
  for (const kind of Object.keys(inContent)) {
    const list = reg[kind];
    if (!Array.isArray(list)) { errors.push(`progress.order.${kind}: must be a list`); continue; }
    if (list.length > 250) errors.push(`progress.order.${kind}: too long for a progress code (250 at most)`);
    const dup = list.filter((x, i) => list.indexOf(x) !== i);
    if (dup.length) errors.push(`progress.order.${kind}: listed twice: ${[...new Set(dup)].join(', ')}`);
    const missing = [...new Set(inContent[kind])].filter((x) => x && !list.includes(x));
    if (missing.length) errors.push(`progress.order.${kind}: add at the END of the list (never reorder it): ${missing.join(', ')}`);
    if (complete[kind]) {
      const gone = list.filter((x) => !inContent[kind].includes(x));
      if (gone.length) warnings.push(`progress.order.${kind}: no longer in the content (leave them in the list, old codes still use their place): ${gone.join(', ')}`);
    }
  }
}
