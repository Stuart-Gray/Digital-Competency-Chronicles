// The "program" puzzle type: a small grid with a helper robot (Dungeon 7, the Robot Foundry).
// Sheet 7, element 7b: plan a sequence of instructions, predict what it does, find the wrong step.
//
//   mode "build"    the player builds the program from the commands, then runs it
//   mode "fix"      a program is given with one wrong step; tap it, then tap the right command
//   mode "predict"  a program is given; tap the square where the robot will stop
//
// The robot itself (grid, commands, loops) is src/systems/robot.js, shared with the checker and
// the tests. The data each mode needs is in docs/content-schema.md ("program").
//
// Like every card, this one is sized once when it opens (src/ui/cardFit.js): every slot of the
// program is drawn from the start (empty ones too), and every hint is reserved with api.reserve().

import * as layer from '../ui/textLayer.js';
import { t, ui } from './i18n.js';
import { iconStyle } from '../ui/art.js';
import * as robot from './robot.js';
import * as a11y from './a11y.js';

const el = layer.el;
const ICON = { up: 'up', down: 'down', left: 'left', right: 'right', forward: 'forward', turnLeft: 'turnleft', turnRight: 'turnright', loop: 'repeat' };
const icon = (name, cls = 'icon') => el('span', { class: cls, 'aria-hidden': 'true', style: iconStyle(name) });
const cmdName = (c) => ui('puzzle.program.cmd.' + c);
const copy = (prog) => ({ main: [...((prog && prog.main) || [])], loop: prog && prog.loop ? { times: prog.loop.times || 2, steps: [...(prog.loop.steps || [])] } : null });

/** How long each robot step takes, in ms (null = the normal speed). Tests set it to run quickly. */
export const timing = { step: null };

export function renderProgram(p, api) {
  const mode = p.mode || 'build';
  const grid = robot.parseGrid(p.grid);
  const facing0 = p.facing || 'right';
  const commands = p.commands || ['up', 'down', 'left', 'right'];
  const hasLoop = mode === 'build' ? !!p.loops : !!(p.program && p.program.loop);
  const mainSlots = mode === 'build' ? (p.slots || 8) : p.program.main.length;
  const loopSlots = mode === 'build' ? (p.loopSlots || 4) : hasLoop ? p.program.loop.steps.length : 0;
  let prog = mode === 'build' ? { main: [], loop: hasLoop ? { times: p.loopTimes || 2, steps: [] } : null } : copy(p.program);
  let target = 'main';   // the row new commands go into (build)
  let picked = null;     // the step chosen to change (fix): { row, i }
  let running = false;

  api.body.classList.add('prog');
  api.help(p.help ? t(p.help) : ui('puzzle.program.help.' + mode));
  const hintTexts = [p.hint, ...Object.values(p.hints || {})].map((h) => t(h)).filter(Boolean);
  api.reserve('hint', hintTexts);
  api.reserve('note', ui('puzzle.program.empty'), ui('puzzle.program.full'), ui('puzzle.program.pickStep'));

  // ---------- the floor ----------
  const cellSize = grid.h <= 4 && grid.w <= 6 ? 15 : grid.h <= 5 ? 13 : 11;
  const floor = el('div', { class: 'prog-grid', role: 'group', 'aria-label': ui('puzzle.program.grid') });
  floor.style.setProperty('--cols', grid.w);
  floor.style.setProperty('--rows', grid.h);
  floor.style.setProperty('--cell', `calc(var(--u) * ${cellSize})`);
  const cells = [];
  const what = (x, y) => {
    const k = x + ',' + y;
    if (grid.start.x === x && grid.start.y === y) return 'robot';
    if (grid.goal && grid.goal.x === x && grid.goal.y === y) return 'goal';
    if (grid.crates.has(k)) return 'crate';
    if (grid.gears.includes(k)) return 'gear';
    return 'floor';
  };
  for (let y = 0; y < grid.h; y++) {
    for (let x = 0; x < grid.w; x++) {
      const kind = what(x, y);
      const label = ui('puzzle.program.cell.where', { row: y + 1, col: x + 1, what: ui('puzzle.program.cell.' + kind) });
      const inner = kind === 'goal' ? icon('goal') : kind === 'crate' ? icon('crate') : kind === 'gear' ? icon('gear') : null;
      const attrs = { class: 'cell ' + kind, 'data-cell': `${x},${y}`, 'aria-label': label };
      const c = mode === 'predict' && kind !== 'crate'
        ? el('button', { ...attrs, onclick: () => guess(x, y, c) }, inner)
        : el('span', { ...attrs, role: 'img' }, inner);
      cells.push(c);
      floor.appendChild(c);
    }
  }
  const bot = el('span', { class: 'bot', 'aria-hidden': 'true' }, icon('robot'), el('span', { class: 'facing' }));
  floor.appendChild(bot);
  const cellAt = (x, y) => cells[y * grid.w + x];
  function place(x, y, facing) {
    bot.style.left = `calc(var(--cell) * ${x})`;
    bot.style.top = `calc(var(--cell) * ${y})`;
    bot.dataset.facing = facing;
  }
  function resetFloor() {
    place(grid.start.x, grid.start.y, facing0);
    bot.classList.remove('bumped');
    for (const c of cells) c.classList.remove('trail', 'got', 'bump');
  }
  resetFloor();
  const facingLine = commands.includes('forward') ? el('p', { class: 'prog-facing' }, icon(ICON.forward), ui('puzzle.program.facing.' + facing0)) : null;

  // ---------- the program ----------
  const side = el('div', { class: 'prog-side' });
  const mainRow = el('ol', { class: 'prog-row', 'aria-label': ui('puzzle.program.program') });
  const loopRow = hasLoop ? el('ol', { class: 'prog-row', 'aria-label': ui('puzzle.program.loop') }) : null;
  const timesLabel = el('span', { class: 'times' });
  const rowHead = (row, label, extra) => {
    const b = mode === 'build' && hasLoop
      ? el('button', { class: 'row-head small', 'data-row': row, 'aria-pressed': 'false', onclick: () => { target = row; draw(); } }, label)
      : el('h3', {}, label);
    return el('div', { class: 'prog-head' }, b, extra);
  };
  const mainHead = rowHead('main', ui('puzzle.program.program'));
  side.append(mainHead, mainRow);
  let loopHead = null;
  if (hasLoop) {
    const stepper = mode === 'build'
      ? el('span', { class: 'stepper' },
        el('button', { class: 'small', 'data-test': 'loop-fewer', 'aria-label': ui('puzzle.program.fewer'), onclick: () => setTimes(-1) }, '−'),
        timesLabel,
        el('button', { class: 'small', 'data-test': 'loop-more', 'aria-label': ui('puzzle.program.more'), onclick: () => setTimes(1) }, '+'))
      : timesLabel;
    loopHead = rowHead('loop', [icon(ICON.loop), ' ', ui('puzzle.program.loop')], stepper);
    side.append(loopHead, loopRow);
  }
  let palette = null;
  if (mode !== 'predict') {
    const list = [...commands, ...(mode === 'build' && hasLoop ? ['loop'] : [])];
    palette = el('div', { class: 'prog-palette', role: 'group', 'aria-label': ui('puzzle.program.commands') },
      list.map((c) => el('button', { class: 'cmd', 'data-cmd': c, onclick: () => add(c) }, icon(ICON[c]), el('span', {}, cmdName(c)))));
    side.appendChild(palette);
  }
  api.body.append(el('div', { class: 'prog-left' }, floor, facingLine), side);

  function setTimes(d) {
    if (running) return;
    prog.loop.times = Math.max(2, Math.min(6, prog.loop.times + d));
    changed();
  }

  function slot(row, i, step) {
    const n = i + 1;
    const label = step ? ui('puzzle.program.slot', { n, cmd: cmdName(step) }) : ui('puzzle.program.slotEmpty', { n });
    const isPicked = picked && picked.row === row && picked.i === i;
    const b = el('button', {
      class: 'step' + (step ? '' : ' empty') + (step === 'loop' ? ' is-loop' : ''),
      'data-slot': `${row}:${i}`, 'aria-label': label, 'aria-pressed': mode === 'fix' ? String(!!isPicked) : null,
      disabled: mode === 'predict' || (!step && mode !== 'build') ? true : null,
      onclick: () => tapSlot(row, i),
    }, step ? icon(ICON[step]) : el('span', { class: 'n' }, String(n)));
    return el('li', {}, b);
  }

  function draw() {
    mainRow.innerHTML = '';
    for (let i = 0; i < mainSlots; i++) mainRow.appendChild(slot('main', i, prog.main[i]));
    if (hasLoop) {
      loopRow.innerHTML = '';
      for (let i = 0; i < loopSlots; i++) loopRow.appendChild(slot('loop', i, prog.loop.steps[i]));
      timesLabel.textContent = ui('puzzle.program.repeat', { n: prog.loop.times });
    }
    for (const b of side.querySelectorAll('.row-head')) b.setAttribute('aria-pressed', String(b.dataset.row === target));
    mainHead.classList.toggle('target', mode === 'build' && hasLoop && target === 'main');
    if (loopHead) loopHead.classList.toggle('target', mode === 'build' && target === 'loop');
    if (palette) {
      const loopBtn = palette.querySelector('[data-cmd=loop]');
      if (loopBtn) loopBtn.disabled = target === 'loop';
    }
    if (runBtn) runBtn.disabled = running;
  }

  function changed() {
    api.clearFeedback();
    resetFloor();
    draw();
  }

  function rowOf(row) { return row === 'loop' ? prog.loop.steps : prog.main; }

  function add(c) {
    if (running) return;
    if (mode === 'fix') {
      if (!picked) { api.note(ui('puzzle.program.pickStep')); return; }
      rowOf(picked.row)[picked.i] = c;
      const b = side.querySelector(`[data-slot="${picked.row}:${picked.i}"]`);
      changed();
      const again = side.querySelector(`[data-slot="${picked.row}:${picked.i}"]`);
      setTimeout(() => (again || b) && (again || b).focus(), 20);
      return;
    }
    const row = c === 'loop' ? 'main' : target;
    const list = rowOf(row);
    if (list.length >= (row === 'loop' ? loopSlots : mainSlots)) { api.note(ui('puzzle.program.full')); return; }
    list.push(c);
    changed();
  }

  function tapSlot(row, i) {
    if (running) return;
    if (mode === 'build') {
      const list = rowOf(row);
      if (i >= list.length) { target = row; draw(); return; }
      list.splice(i, 1); // tap a command to take it back out
      changed();
      const b = side.querySelector(`[data-slot="${row}:${Math.min(i, Math.max(0, list.length - 1))}"]`);
      setTimeout(() => b && b.focus(), 20);
    } else if (mode === 'fix') {
      picked = picked && picked.row === row && picked.i === i ? null : { row, i };
      api.clearFeedback();
      draw();
      if (picked) setTimeout(() => { const b = palette.querySelector('button'); if (b) b.focus(); }, 20);
    }
  }

  // ---------- running ----------
  /** The commands in the order they run, each with the slot it comes from (to light it up). */
  function steps() {
    const out = [];
    prog.main.forEach((c, i) => {
      if (c !== 'loop') { out.push({ cmd: c, ref: `main:${i}` }); return; }
      for (let k = 0; k < (prog.loop ? prog.loop.times : 0); k++) prog.loop.steps.forEach((s, j) => out.push({ cmd: s, ref: `loop:${j}`, from: `main:${i}` }));
    });
    return out;
  }

  function animate(result, done) {
    const order = steps();
    running = true;
    draw();
    resetFloor();
    const lit = () => side.querySelectorAll('.step.now').forEach((b) => b.classList.remove('now'));
    const wait = timing.step != null ? timing.step : a11y.reducedMotion() ? 200 : 380;
    let i = 0;
    const said = [];
    const tick = () => {
      lit();
      if (i >= result.frames.length) {
        running = false;
        draw();
        said.push(ui('puzzle.program.say.stopped', { row: result.end.y + 1, col: result.end.x + 1 }));
        layer.announce(said.join(' '));
        done();
        return;
      }
      const f = result.frames[i];
      const s = order[i];
      if (s) for (const ref of [s.ref, s.from]) { const b = ref && side.querySelector(`[data-slot="${ref}"]`); if (b) b.classList.add('now'); }
      place(f.x, f.y, f.facing);
      cellAt(f.x, f.y).classList.add('trail');
      said.push(ui('puzzle.program.say.moved', { cmd: cmdName(f.cmd) }));
      if (f.gear) { cellAt(f.x, f.y).classList.add('got'); said.push(ui('puzzle.program.say.gear')); }
      if (f.bump) {
        bot.classList.add('bumped');
        const at = result.bumpAt;
        if (at && at.x >= 0 && at.y >= 0 && at.x < grid.w && at.y < grid.h) cellAt(at.x, at.y).classList.add('bump');
        said.push(ui('puzzle.program.say.bump'));
      }
      i++;
      setTimeout(tick, wait);
    };
    setTimeout(tick, 60);
  }

  function onRun() {
    if (running) return;
    if (!robot.flatten(prog).length) { api.note(ui('puzzle.program.empty')); return; }
    api.clearFeedback();
    const result = robot.run(p.grid, prog, facing0);
    animate(result, () => {
      if (result.outcome === 'goal') { if (palette) palette.querySelectorAll('button').forEach((b) => { b.disabled = true; }); finish(); return; }
      const h = (p.hints || {})[result.outcome] || p.hint;
      api.hint(t(h));
      setTimeout(() => runBtn && runBtn.focus(), 20);
    });
  }

  function finish() {
    runBtn && runBtn.remove();
    resetBtn && resetBtn.remove();
    side.querySelectorAll('button').forEach((b) => { b.disabled = true; });
    api.solved();
  }

  // Predict: the answer is where this very program ends.
  const answer = mode === 'predict' ? robot.run(p.grid, prog, facing0) : null;
  function guess(x, y, cellBtn) {
    if (running) return;
    if (answer.end.x === x && answer.end.y === y) {
      floor.querySelectorAll('button').forEach((b) => { b.disabled = true; });
      cellBtn.classList.add('picked');
      animate(answer, finish);
    } else {
      cellBtn.classList.add('tried');
      api.hint(t(p.hint));
    }
  }

  let runBtn = null, resetBtn = null;
  if (mode !== 'predict') {
    resetBtn = el('button', { class: 'small', 'data-test': 'program-reset', onclick: () => {
      if (running) return;
      prog = mode === 'build' ? { main: [], loop: hasLoop ? { times: p.loopTimes || 2, steps: [] } : null } : copy(p.program);
      picked = null;
      target = 'main';
      changed();
    } }, mode === 'build' ? ui('puzzle.program.clear') : ui('puzzle.program.reset'));
    runBtn = el('button', { class: 'primary', 'data-test': 'program-run', onclick: onRun }, '▶ ' + ui('puzzle.program.run'));
    api.actions.append(resetBtn, runBtn);
  }
  draw();
}
