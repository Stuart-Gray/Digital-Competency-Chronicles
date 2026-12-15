// The helper robot's little world, for "program" puzzles (Dungeon 7, the Robot Foundry).
// Pure logic with no browser code, so the game, the content checker (tools/validate.mjs) and
// the tests all run the very same robot.
//
// A grid is a list of rows, one character per cell:
//   S  where the robot starts      G  the goal (the robot must end its program here)
//   #  a crate (the robot bumps)   *  a gear to pick up on the way (every gear is needed)
//   .  floor
// A program is { main: [...], loop: { times, steps: [...] } } (the loop is optional). The steps
// are command names; "loop" in main runs the loop's steps "times" times.
//   up, down, left, right       move one cell that way (the robot turns to face it)
//   forward                     move one cell the way the robot faces
//   turnLeft, turnRight         turn on the spot

export const MOVES = ['up', 'down', 'left', 'right', 'forward'];
export const TURNS = ['turnLeft', 'turnRight'];
export const COMMANDS = [...MOVES, ...TURNS];
export const DIRS = { up: [0, -1], right: [1, 0], down: [0, 1], left: [-1, 0] };
const CLOCK = ['up', 'right', 'down', 'left'];
const MAX_STEPS = 200; // no program in a card comes close; this only stops a mistake from running forever

/** Reads a grid into { w, h, start, goal, crates: Set, gears: [] } (cells as "x,y"). */
export function parseGrid(rows) {
  const g = { w: 0, h: rows.length, start: null, goal: null, crates: new Set(), gears: [] };
  rows.forEach((row, y) => {
    g.w = Math.max(g.w, row.length);
    [...row].forEach((ch, x) => {
      const k = x + ',' + y;
      if (ch === 'S') g.start = { x, y };
      else if (ch === 'G') g.goal = { x, y };
      else if (ch === '#') g.crates.add(k);
      else if (ch === '*') g.gears.push(k);
    });
  });
  return g;
}

/** The program as one flat list of commands, the loop written out ("unrolled"). */
export function flatten(program) {
  const out = [];
  for (const step of (program && program.main) || []) {
    if (step === 'loop') {
      const loop = program.loop || { times: 0, steps: [] };
      for (let i = 0; i < (loop.times || 0); i++) out.push(...(loop.steps || []));
    } else out.push(step);
  }
  return out;
}

/**
 * Runs a program. Returns { frames, outcome, end, facing }.
 * frames: one per command, { x, y, facing, cmd, bump, gear } (where the robot is after it).
 * outcome: 'goal' (ended on the goal with every gear), 'gears' (on the goal, a gear missed),
 *          'wall' (bumped into a crate or the edge, and stopped there), 'short' (ended somewhere else),
 *          'empty' (no commands).
 */
export function run(rows, program, facing = 'right') {
  const g = parseGrid(rows);
  let { x, y } = g.start;
  let dir = facing;
  const got = new Set();
  const frames = [];
  const cmds = flatten(program).slice(0, MAX_STEPS);
  if (!cmds.length) return { frames, outcome: 'empty', end: { x, y }, facing: dir };
  for (const cmd of cmds) {
    if (TURNS.includes(cmd)) {
      const i = CLOCK.indexOf(dir);
      dir = CLOCK[(i + (cmd === 'turnRight' ? 1 : 3)) % 4];
      frames.push({ x, y, facing: dir, cmd });
      continue;
    }
    if (cmd !== 'forward') dir = cmd;
    const [dx, dy] = DIRS[dir] || [0, 0];
    const nx = x + dx, ny = y + dy;
    if (nx < 0 || ny < 0 || nx >= g.w || ny >= g.h || g.crates.has(nx + ',' + ny)) {
      frames.push({ x, y, facing: dir, cmd, bump: true });
      return { frames, outcome: 'wall', end: { x, y }, facing: dir, bumpAt: { x: nx, y: ny } };
    }
    x = nx; y = ny;
    const k = x + ',' + y;
    const gear = g.gears.includes(k) && !got.has(k);
    if (gear) got.add(k);
    frames.push({ x, y, facing: dir, cmd, gear });
  }
  const atGoal = g.goal && x === g.goal.x && y === g.goal.y;
  const outcome = atGoal ? (got.size === g.gears.length ? 'goal' : 'gears') : 'short';
  return { frames, outcome, end: { x, y }, facing: dir };
}

/** How many commands a program shows (each loop counts once, as one block). */
export function size(program) {
  return ((program && program.main) || []).length + (((program && program.loop) || {}).steps || []).length;
}

/** The places where two programs differ (main and loop steps, and the loop count). */
export function differences(a, b) {
  const out = [];
  const cmp = (x = [], y = [], where) => {
    for (let i = 0; i < Math.max(x.length, y.length); i++) if (x[i] !== y[i]) out.push(`${where}[${i}]`);
  };
  cmp(a.main, b.main, 'main');
  cmp((a.loop || {}).steps, (b.loop || {}).steps, 'loop');
  if (((a.loop || {}).times || 0) !== ((b.loop || {}).times || 0)) out.push('times');
  return out;
}
