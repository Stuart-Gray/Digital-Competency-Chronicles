// Smoke test (developers only, not needed to play).
// Loads the game in a headless browser, once per language: picks a cycle, walks into the
// village, talks to Théo, solves both Fix-it puzzles (with one wrong try), and fails on any
// console error. Then plays all of Dungeon 2 (the Temple of Traces) for each cycle and
// language: every puzzle (one wrong try each), the hidden door, the key stones, the chests,
// the final room, a save-and-resume in the middle, and the trip home.
// Also checks the avatar maker: old saves, ready-made heroes, colours, Mix it up, keyboard use,
// and changing the look from the pause menu.
//
//   npm install --no-save playwright   (once)
//   node tests/smoke.mjs               (SHOTS=dir to save screenshots)
//
// If the CDN is unreachable, set PHASER_FILE=/path/to/phaser.min.js to serve Phaser locally.

import http from 'node:http';
import { readFile, mkdir } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import { join, extname, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const SHOTS = process.env.SHOTS || '';
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.tmj': 'application/json', '.png': 'image/png', '.woff2': 'font/woff2' };

const server = http.createServer(async (req, res) => {
  const path = decodeURIComponent(new URL(req.url, 'http://x').pathname);
  const file = join(root, path.endsWith('/') ? path + 'index.html' : path);
  if (!file.startsWith(root)) { res.writeHead(403).end(); return; }
  try {
    const body = await readFile(file);
    res.writeHead(200, { 'Content-Type': TYPES[extname(file)] || 'application/octet-stream' }).end(body);
  } catch (e) { res.writeHead(404).end('not found'); }
});
await new Promise((r) => server.listen(0, r));
const base = `http://127.0.0.1:${server.address().port}/`;
if (SHOTS) await mkdir(SHOTS, { recursive: true });

const hub = JSON.parse(await readFile(join(root, 'content/hub.json'), 'utf8'));
const area2 = JSON.parse(await readFile(join(root, 'content/area2.json'), 'utf8'));
const area7 = JSON.parse(await readFile(join(root, 'content/area7.json'), 'utf8'));
const area1 = JSON.parse(await readFile(join(root, 'content/area1.json'), 'utf8'));
const area6 = JSON.parse(await readFile(join(root, 'content/area6.json'), 'utf8'));
const area5 = JSON.parse(await readFile(join(root, 'content/area5.json'), 'utf8'));
const area4 = JSON.parse(await readFile(join(root, 'content/area4.json'), 'utf8'));
const area3 = JSON.parse(await readFile(join(root, 'content/area3.json'), 'utf8'));
const robot = await import('../src/systems/robot.js');
const browser = await chromium.launch();
let failures = 0;

async function newPage(lang, opts = {}) {
  const { settings, ...ctx } = opts;
  const context = await browser.newContext({ viewport: { width: 1280, height: 720 }, ...ctx });
  const page = await context.newPage();
  const problems = [];
  page.on('console', (m) => { if (m.type() === 'error' || m.text().startsWith('Missing UI string')) problems.push('console: ' + m.text()); });
  page.on('pageerror', (e) => problems.push('page error: ' + e.message));
  if (process.env.PHASER_FILE && existsSync(process.env.PHASER_FILE)) {
    await page.route('**/cdn.jsdelivr.net/npm/phaser@*/**', (route) => route.fulfill({ path: process.env.PHASER_FILE, contentType: 'text/javascript' }));
  }
  await page.addInitScript(([l, extra]) => {
    if (!sessionStorage.getItem('smoke')) {
      localStorage.clear();
      // Thinking-time cards are off here so they cannot open in the middle of a scripted walk;
      // tests/teacher.mjs tests them.
      localStorage.setItem('dcc.v1.settings', JSON.stringify({ lang: l, textSpeed: 'fast', reflections: false, ...extra }));
      sessionStorage.setItem('smoke', '1');
    }
  }, [lang, opts.settings || {}]);
  return { context, page, problems };
}

const shot = async (page, name) => { if (SHOTS) await page.screenshot({ path: join(SHOTS, name + '.png') }); };

async function talkThrough(page, max = 30) {
  // Press Space until the dialogue box closes or shows choices.
  for (let i = 0; i < max; i++) {
    const open = await page.locator('#dialogue').isVisible();
    if (!open) return 'closed';
    if (await page.locator('#dialogue .choices button').count()) return 'choices';
    await page.keyboard.press('Space');
    await page.waitForTimeout(120);
  }
  throw new Error('dialogue did not finish');
}

async function run(lang, tier) {
  const { context, page, problems } = await newPage(lang);
  const step = (s) => console.log(`  [${lang}/${tier}] ${s}`);
  try {
    await page.goto(base);
    await page.locator('[data-test=play]').waitFor({ timeout: 15000 });
    await page.waitForTimeout(600);
    await shot(page, `${lang}-1-title`);
    const htmlLang = await page.evaluate(() => document.documentElement.lang);
    if (!htmlLang.startsWith(lang)) throw new Error('page language is ' + htmlLang);

    await page.click('[data-test=play]');
    await page.click('[data-test=slot-0]');
    await page.click('[data-test=avatar-1]');
    await page.click('[data-test=look-done]');
    if (lang === 'en') await page.fill('[data-test=name]', 'Sam9!');
    await shot(page, `${lang}-2-name`);
    if (lang === 'en') {
      const v = await page.inputValue('[data-test=name]');
      if (v !== 'Sam') throw new Error('name filter kept non-letters: ' + v);
      await page.keyboard.press('Enter');
    } else {
      await page.click('[data-test=skip-name]');
    }
    await shot(page, `${lang}-3-cycle`);
    await page.click(`[data-test=cycle-${tier}]`);
    step('cycle chosen');

    await page.waitForFunction(() => window.DCC && window.DCC.debug.scene === 'Hub', null, { timeout: 10000 });
    await page.waitForFunction(() => window.DCC.music().playing === 'village', null, { timeout: 5000 });
    step('village music playing');
    await page.locator('#dialogue').waitFor({ timeout: 5000 });
    await page.waitForTimeout(300);
    await shot(page, `${lang}-4-welcome`);
    await talkThrough(page);
    step('welcome dialogue done');

    const ok = await page.evaluate(() => window.DCC.debug.goTo('fixer'));
    if (!ok) throw new Error('could not stand in front of Théo');
    await page.waitForTimeout(200);
    await shot(page, `${lang}-5-hub`);
    await page.keyboard.press('Space');
    await page.locator('#dialogue').waitFor();
    if ((await talkThrough(page)) !== 'choices') throw new Error('Théo did not offer a choice');
    await page.locator('#dialogue .choices button').first().click();
    step('puzzle 1 opened');

    // Sequence puzzle: one wrong try, then the right order.
    const seq = hub.puzzles.find((p) => p.family === 'fixer_steps' && p.tiers.includes(tier));
    await page.locator(`[data-puzzle=${seq.id}]`).waitFor();
    const order = seq.steps.map((s) => s.id);
    const wrong = [order[1], order[0], ...order.slice(2)];
    for (const id of wrong) await page.click(`[data-step=${id}]`);
    await page.click('[data-test=sequence-check]');
    await page.locator('.card .feedback').waitFor();
    await shot(page, `${lang}-6-hint`);
    const placed = await page.locator('[data-placed]').count();
    for (const id of order.slice(placed)) await page.click(`[data-step=${id}]`);
    await page.click('[data-test=sequence-check]');
    await page.locator('[data-test=puzzle-continue]').click();
    step('puzzle 1 solved after a hint');

    await page.locator('#dialogue').waitFor();
    await talkThrough(page);
    const choice = hub.puzzles.find((p) => p.family === 'fixer_first_try' && p.tiers.includes(tier));
    await page.locator(`[data-puzzle=${choice.id}]`).waitFor();
    await shot(page, `${lang}-7-choice`);
    await page.click('[data-correct=true]');
    await page.locator('[data-test=puzzle-continue]').click();
    await page.locator('#dialogue').waitFor();
    await talkThrough(page);
    step('puzzle 2 solved');

    const slot = await page.evaluate(() => window.DCC.debug.slot());
    if (!slot.puzzles[seq.id] || !slot.puzzles[choice.id]) throw new Error('puzzles not saved');
    if (slot.hints['4b'] !== 1) throw new Error('expected 1 hint on 4b, got ' + slot.hints['4b']);
    if (!slot.achievements.first_fix || !slot.flags.fixer_done) throw new Error('achievement or flag missing');
    if (slot.tier !== tier) throw new Error('tier not saved');

    // Side quests: at the start, two more villagers need a hand (Framework dimensions 1 and 2).
    const here = await page.evaluate(() => window.DCC.debug.here());
    for (const who of ['gus', 'noor']) if (!here.includes(who)) throw new Error(who + ' should live in the village from the start');
    for (const who of ['zoe', 'fern', 'sami', 'pip', 'bruno']) if (here.includes(who)) throw new Error(who + ' should not have moved in yet');
    const marks = await page.evaluate(() => window.DCC.debug.marks());
    if (marks.sort().join() !== 'gus,noor') throw new Error('expected "needs a hand" marks on Gus and Noor, got: ' + marks.join());
    if (!(await page.evaluate(() => window.DCC.debug.critters()))) throw new Error('no animals in the village');
    const solved = [];
    for (const who of ['gus', 'noor']) await talkTo(page, tier, who, solved, problems);
    const helped = await page.evaluate(() => window.DCC.debug.slot());
    for (const q of ['q_fixit', 'q_sound', 'q_kind']) if (!helped.quests[q]) throw new Error('side quest not recorded: ' + q);
    if (!helped.flags.q_sound_done || !helped.flags.q_kind_done) throw new Error('side quest flags missing');
    if (!helped.achievements.good_helper) throw new Error('missing achievement good_helper');
    if (helped.achievements.village_friend) throw new Error('village_friend came too early');
    if (helped.flags.quests_open) throw new Error('nobody should need help right now');
    if ((await page.evaluate(() => window.DCC.debug.marks())).length) throw new Error('"needs a hand" marks did not go away');
    await talkTo(page, tier, 'gus', solved, problems); // a thank-you line, no puzzle again
    if (solved.length !== 3) throw new Error('expected 3 side-quest puzzles, solved ' + solved.join());
    // The well says something new each time, then starts again.
    const wellLines = new Set();
    for (let i = 0; i < 4; i++) {
      await page.evaluate(() => window.DCC.debug.goTo('well'));
      await page.waitForTimeout(150);
      await page.keyboard.press('Space');
      await page.locator('#dialogue').waitFor();
      await page.waitForTimeout(700); // let the words finish appearing
      wellLines.add(await page.locator('#dialogue').innerText());
      await talkThrough(page);
    }
    if (wellLines.size !== 4) throw new Error('the well repeated itself: ' + wellLines.size + ' different lines');
    step('helped Gus and Noor');

    // Journal, then save and quit, then continue from the slot.
    await page.click('[data-test=menu]');
    await page.click('[data-test=journal]');
    await page.waitForTimeout(200);
    if ((await page.locator('[data-test=journal-quests] li').count()) !== 3) throw new Error('journal should list 3 people helped');
    await shot(page, `${lang}-8-journal`);
    await page.keyboard.press('Escape');
    await page.click('[data-test=quit]');
    await page.locator('[data-test=play]').waitFor();
    await page.click('[data-test=play]');
    await page.waitForTimeout(200);
    await shot(page, `${lang}-9-slots`);
    await page.click('[data-test=slot-0]');
    await page.waitForFunction(() => window.DCC.debug.scene === 'Hub');
    step('saved and resumed');

    if (problems.length) throw new Error(problems.join('\n'));
    console.log(`PASS ${lang}/${tier}`);
  } catch (e) {
    failures++;
    console.error(`FAIL ${lang}/${tier}: ${e.message}`);
    if (problems.length) console.error(problems.join('\n'));
    await shot(page, `${lang}-fail`);
  } finally {
    await context.close();
  }
}

async function touchCheck() {
  // A tablet-sized screen with touch: tap to move, tap a person to talk, no arrow pad unless asked for.
  const { context, page, problems } = await newPage('en', { viewport: { width: 1024, height: 768 }, hasTouch: true, isMobile: true });
  const tapAt = async (pt) => page.touchscreen.tap(Math.round(pt.x), Math.round(pt.y));
  const waitStill = () => page.waitForFunction(() => !window.DCC.debug.walking(), null, { timeout: 15000 });
  try {
    await page.goto(base);
    await page.locator('[data-test=play]').waitFor({ timeout: 15000 });
    await page.tap('[data-test=play]');
    await page.tap('[data-test=slot-0]');
    await page.tap('[data-test=avatar-2]');
    await page.tap('[data-test=look-done]');
    await page.tap('[data-test=skip-name]');
    await page.tap('[data-test=cycle-E2]');
    await page.waitForFunction(() => window.DCC && window.DCC.debug.scene === 'Hub');
    await page.locator('#dialogue').waitFor();
    // Tapping the dialogue box moves it along.
    for (let i = 0; i < 12 && await page.locator('#dialogue').isVisible(); i++) {
      await page.tap('#dialogue');
      await page.waitForTimeout(150);
    }
    if (await page.locator('#touch .act').isVisible()) throw new Error('arrow pad showing although it is off by default');

    // Tap the ground a few tiles to the left: the hero walks there.
    const before = await page.evaluate(() => window.DCC.debug.pos());
    const me = await page.evaluate(() => {
      const r = window.DCC.game.canvas.getBoundingClientRect();
      return { x: r.left + r.width / 2, y: r.top + r.height / 2, u: r.width / 320 };
    });
    await page.waitForTimeout(400); // let the camera settle on the hero
    await tapAt({ x: me.x - 48 * me.u, y: me.y });
    await page.waitForTimeout(200);
    await waitStill();
    const after = await page.evaluate(() => window.DCC.debug.pos());
    if (before.x - after.x < 30) throw new Error(`tap to move did not move the hero (${before.x} -> ${after.x})`);
    await shot(page, 'touch-walked');

    // Tap the guide: the hero walks up and they talk.
    await tapAt(await page.evaluate(() => window.DCC.debug.screenOf('guide')));
    await page.locator('#dialogue').waitFor({ timeout: 15000 });
    const speaker = await page.locator('#dialogue .speaker').textContent().catch(() => '');
    if (!speaker) throw new Error('tapping the guide did not start a talk');
    await shot(page, 'touch-talk');
    for (let i = 0; i < 12 && await page.locator('#dialogue').isVisible(); i++) {
      await page.tap('#dialogue');
      await page.waitForTimeout(150);
    }

    // Théo is behind the shop counter: tapping the counter walks up to it and talks to him across it.
    await tapAt(await page.evaluate(() => window.DCC.debug.screenOf('counter30')));
    await page.locator('#dialogue').waitFor({ timeout: 20000 });
    await shot(page, 'touch-counter');
    for (let i = 0; i < 20 && await page.locator('#dialogue').isVisible(); i++) {
      if (await page.locator('#dialogue .choices button').count()) { await page.tap('#dialogue .choices button >> nth=-1'); }
      else await page.tap('#dialogue');
      await page.waitForTimeout(150);
      if (await page.locator('#panel [data-puzzle]').isVisible()) { await page.tap('#panel button:has-text("later"), #panel button:has-text("Leave")').catch(() => {}); }
    }

    // The arrow pad can be turned on in Settings, and hides behind cards.
    if (await page.locator('#panel').isVisible()) await page.keyboard.press('Escape');
    await page.tap('[data-test=menu]');
    await page.tap('#panel button:has-text("Settings")');
    await page.tap('#panel [data-setting=arrowPad] [data-value=true]');
    await page.tap('#panel .actions button');
    await page.waitForTimeout(150);
    if (await page.locator('#touch .act').isVisible()) throw new Error('touch controls still showing over a card');
    await page.tap('#panel button.primary');
    await page.locator('#touch .act').waitFor({ timeout: 3000 });
    await shot(page, 'touch-pad');
    if (problems.length) throw new Error(problems.join('\n'));
    console.log('PASS touch');
  } catch (e) {
    failures++;
    console.error('FAIL touch: ' + e.message);
    await shot(page, 'touch-fail');
  } finally {
    await context.close();
  }
}

// ---------- accessibility options ----------
async function a11yCheck() {
  // The device asks for reduced motion, and has the voices a Windows 11 laptop has.
  const { context, page, problems } = await newPage('en', { reducedMotion: 'reduce' });
  await page.addInitScript(() => {
    const V = (name, lang) => ({ name, lang, default: false, localService: true, voiceURI: name });
    const list = [V('Microsoft David - English (United States)', 'en-US'), V('Microsoft Zira - English (United States)', 'en-US'),
      V('Microsoft Clara Online (Natural) - English (Canada)', 'en-CA'), V('Microsoft Liam Online (Natural) - English (Canada)', 'en-CA'),
      V('Microsoft Sylvie Online (Natural) - French (Canada)', 'fr-CA'), V('Microsoft Antoine Online (Natural) - French (Canada)', 'fr-CA')];
    if (window.speechSynthesis) window.speechSynthesis.getVoices = () => list;
  });
  const step = (s) => console.log(`  [a11y] ${s}`);
  const has = (cls) => page.evaluate((c) => document.body.classList.contains(c), cls);
  const pick = async (key, value) => {
    await page.click(`[data-setting=${key}] [data-value="${value}"]`);
    await page.waitForTimeout(80);
    const focused = await page.evaluate(() => document.activeElement && document.activeElement.closest('[data-setting]') && document.activeElement.closest('[data-setting]').dataset.setting);
    if (focused !== key) throw new Error(`focus left the ${key} setting after choosing it (now on ${focused})`);
  };
  try {
    await page.goto(base);
    await page.locator('[data-test=play]').waitFor({ timeout: 15000 });
    if (!(await has('rm'))) throw new Error('device reduced-motion setting not followed');
    step('follows the device reduced-motion setting');

    await page.click('[data-test=settings]');
    await pick('highContrast', 'true');
    if (!(await has('hc'))) throw new Error('high contrast class missing');
    await pick('reduceMotion', 'off');
    if (await has('rm')) throw new Error('reduce motion off did not override the device');
    await pick('reduceMotion', 'on');
    await pick('font', 'dyslexia');
    if (!(await has('font-dyslexia'))) throw new Error('dyslexia font class missing');
    await pick('textSize', 'larger');
    const scale = await page.evaluate(() => getComputedStyle(document.documentElement).getPropertyValue('--text-scale').trim());
    if (scale !== '1.5') throw new Error('text size not applied: ' + scale);
    await pick('readAloud', 'true');
    await pick('voice', 'female');
    let info = await page.locator('[data-test=voice-info]').textContent();
    if (!info.includes('Clara')) throw new Error('female English voice should be Clara, got: ' + info);
    await pick('voice', 'male');
    info = await page.locator('[data-test=voice-info]').textContent();
    if (!info.includes('Liam')) throw new Error('male English voice should be Liam, got: ' + info);
    await pick('lang', 'fr');
    info = await page.locator('[data-test=voice-info]').textContent();
    if (!info.includes('Antoine')) throw new Error('male French voice should be Antoine, got: ' + info);
    await pick('lang', 'en');
    await pick('walkMode', 'toggle');
    await shot(page, 'a11y-settings');
    const saved = await page.evaluate(() => JSON.parse(localStorage.getItem('dcc.v1.settings')));
    if (saved.voice !== 'male' || saved.textSize !== 'larger' || saved.walkMode !== 'toggle') throw new Error('settings not saved');
    await pick('textSize', 'normal');
    step('settings apply, save and keep focus');

    await page.click('#screen button.primary');
    await page.click('[data-test=play]');
    await page.click('[data-test=slot-0]');
    await page.click('[data-test=avatar-0]');
    await page.click('[data-test=look-done]');
    await page.click('[data-test=skip-name]');
    await page.click('[data-test=cycle-E2]');
    await page.waitForFunction(() => window.DCC && window.DCC.debug.scene === 'Hub', null, { timeout: 10000 });
    await page.locator('#dialogue').waitFor();
    await talkThrough(page);
    await shot(page, 'a11y-hub-contrast');

    // Toggle walking: one press starts, Space stops.
    await page.locator('#game canvas').focus().catch(() => {});
    await page.evaluate(() => document.activeElement && document.activeElement.blur());
    const p0 = await page.evaluate(() => window.DCC.debug.pos());
    await page.keyboard.press('ArrowDown');
    await page.waitForTimeout(500);
    const p1 = await page.evaluate(() => window.DCC.debug.pos());
    if (p1.y === p0.y) throw new Error('toggle walking did not keep walking after the key was let go');
    await page.keyboard.press('Space');
    await page.waitForTimeout(150);
    const p2 = await page.evaluate(() => window.DCC.debug.pos());
    await page.waitForTimeout(300);
    const p3 = await page.evaluate(() => window.DCC.debug.pos());
    if (p3.y !== p2.y) throw new Error('Space did not stop toggle walking');
    step('toggle walking starts and stops');

    // Look around: a list of nearby people and things; picking one walks there and talks.
    await page.keyboard.press('KeyL');
    await page.locator('.card.look').waitFor();
    await shot(page, 'a11y-look');
    const names = await page.locator('[data-test=look-item] strong').allTextContents();
    if (!names.includes('Ada')) throw new Error('Ada not in the look-around list: ' + names.join(', '));
    await page.locator('[data-test=look-item]', { hasText: 'Ada' }).click();
    await page.locator('#dialogue').waitFor({ timeout: 15000 });
    await talkThrough(page);
    step('look around lists Ada and walks to her');

    if (problems.length) throw new Error(problems.join('\n'));
    console.log('PASS a11y');
  } catch (e) {
    failures++;
    console.error('FAIL a11y: ' + e.message);
    if (problems.length) console.error(problems.join('\n'));
    await shot(page, 'a11y-fail');
  } finally {
    await context.close();
  }
}

// ---------- the avatar maker ----------
async function avatarCheck() {
  const { context, page, problems } = await newPage('en');
  // A save from before the avatar maker: it only knows "avatar: 2" (the third ready-made hero).
  await page.addInitScript(() => {
    if (sessionStorage.getItem('old-save')) return;
    sessionStorage.setItem('old-save', '1');
    const now = new Date().toISOString();
    localStorage.setItem('dcc.v1.slot1', JSON.stringify({ v: 1, name: 'Old', avatar: 2, tier: 'E2', lang: 'en', created: now, updated: now, sessions: [now],
      location: { scene: 'Hub', x: null, y: null, facing: 'down' }, flags: {}, puzzles: {}, hints: {}, achievements: {}, items: [] }));
  });
  const step = (s) => console.log(`  [avatar] ${s}`);
  const pressed = (test) => page.getAttribute(`[data-test=${test}]`, 'aria-pressed');
  const expectPressed = async (test) => { if ((await pressed(test)) !== 'true') throw new Error(test + ' should be chosen'); };
  const inked = (sel) => page.evaluate((q) => {
    const c = document.querySelector(q);
    const d = c.getContext('2d').getImageData(0, 0, c.width, c.height).data;
    let n = 0; for (let i = 3; i < d.length; i += 4) if (d[i]) n++;
    return n;
  }, sel);
  const slotLook = (i) => page.evaluate((n) => (JSON.parse(localStorage.getItem('dcc.v1.slot' + n)) || {}).look, i);
  try {
    await page.goto(base);
    await page.locator('[data-test=play]').waitFor({ timeout: 15000 });
    await page.click('[data-test=play]');

    // The old save still shows its hero, and "Change look" opens the maker on that same hero.
    if ((await inked('[data-test=slot-1] canvas')) < 60) throw new Error('old save has no hero picture');
    await page.click('[data-test=change-look-1]');
    await page.click('[data-test=look-tab-hair]');
    await expectPressed('look-hair-short');
    await expectPressed('look-hairColor-blonde');
    await page.click('[data-test=look-hairColor-blue]');
    await page.click('[data-test=look-done]');
    const old = await slotLook(1);
    if (!old || old.hairColor !== 'blue' || old.top !== 'green') throw new Error('old save was not upgraded: ' + JSON.stringify(old));
    step('a save from before the maker keeps its hero and can be restyled');

    // New adventurer: twelve ready-made heroes, each with a spoken description.
    await page.click('[data-test=slot-0]');
    const heroes = await page.$$eval('.hero-grid button', (list) => list.map((b) => b.getAttribute('aria-label') || ''));
    if (heroes.length !== 12 || heroes.some((l) => l.length < 20)) throw new Error('hero grid: ' + JSON.stringify(heroes));
    await shot(page, 'avatar-1-heroes');

    // Surprise me: a look by chance and a joke. Back returns to the heroes.
    await page.click('[data-test=avatar-surprise]');
    if (!(await page.textContent('[data-test=look-quip]')).trim()) throw new Error('no joke after Surprise me');
    await page.click('[data-test=look-back]');
    step('twelve heroes, Surprise me tells a joke');

    // The hero who uses a wheelchair. Focus starts on "Looks good!" so Enter is the quick way through.
    await page.click('[data-test=avatar-8]');
    const focus = await page.evaluate(() => new Promise((r) => setTimeout(() => r(document.activeElement && document.activeElement.getAttribute('data-test')), 120)));
    if (focus !== 'look-done') throw new Error('focus should start on Looks good!, not ' + focus);
    await expectPressed('look-body-chair');
    if ((await inked('[data-test=look-preview]')) < 60) throw new Error('the big hero was not drawn');

    // Every choice has a spoken label, and each row has exactly one choice marked.
    for (const tab of ['body', 'hair', 'clothes', 'extras']) {
      await page.click(`[data-test=look-tab-${tab}]`);
      const rows = await page.$$eval('.maker-row .swatches', (groups) => groups.map((g) => ({
        named: !!g.getAttribute('aria-labelledby'),
        labels: [...g.querySelectorAll('button')].every((b) => (b.getAttribute('aria-label') || '').includes(':')),
        chosen: g.querySelectorAll('button[aria-pressed="true"]').length,
      })));
      if (!rows.length || rows.some((r) => !r.named || !r.labels || r.chosen !== 1)) throw new Error(`${tab} tab: ${JSON.stringify(rows)}`);
    }
    step('all four tabs: labels and one choice per row');

    // Keyboard: Enter on a swatch chooses it and the focus stays on it.
    await page.click('[data-test=look-tab-clothes]');
    await page.focus('[data-test=look-top-pink]');
    await page.keyboard.press('Enter');
    await expectPressed('look-top-pink');
    if ((await page.evaluate(() => document.activeElement.getAttribute('data-test'))) !== 'look-top-pink') throw new Error('focus left the swatch');
    await page.keyboard.press('ArrowRight');
    if ((await page.evaluate(() => document.activeElement.getAttribute('data-test'))) !== 'look-top-white') throw new Error('arrow keys do not move along the swatches');
    step('keyboard choosing keeps its place');

    // Hijab: the hair tab explains itself, and Mix it up never takes away a hijab or a wheelchair.
    await page.click('[data-test=look-tab-extras]');
    await page.click('[data-test=look-hat-hijab]');
    await page.click('[data-test=look-tab-hair]');
    await page.locator('[data-test=look-note]').waitFor();
    const jokes = new Set();
    for (let i = 0; i < 6; i++) {
      await page.click('[data-test=look-mix]');
      jokes.add(await page.textContent('[data-test=look-quip]'));
    }
    if (jokes.size < 2) throw new Error('Mix it up keeps telling the same joke');
    await page.click('[data-test=look-tab-extras]');
    await expectPressed('look-hat-hijab');
    await page.click('[data-test=look-tab-body]');
    await expectPressed('look-body-chair');
    await shot(page, 'avatar-2-maker');
    step('Mix it up changes the look, tells jokes, keeps hijab and wheelchair');

    await page.click('[data-test=look-tab-clothes]');
    await page.click('[data-test=look-top-teal]');
    await page.click('[data-test=look-done]');
    await page.click('[data-test=skip-name]');
    await page.click('[data-test=cycle-E3]');
    await page.waitForFunction(() => window.DCC && window.DCC.debug.scene === 'Hub', null, { timeout: 10000 });
    const saved = await slotLook(0);
    const KINDS = ['body', 'eyes', 'glasses', 'hair', 'hairColor', 'hat', 'hatColor', 'outfit', 'skin', 'top', 'bottom'].sort();
    if (JSON.stringify(Object.keys(saved || {}).sort()) !== JSON.stringify(KINDS)) throw new Error('saved look has unexpected fields: ' + JSON.stringify(saved));
    if (saved.body !== 'chair' || saved.hat !== 'hijab' || saved.top !== 'teal') throw new Error('look not saved: ' + JSON.stringify(saved));
    if (!(await page.evaluate(() => window.DCC.game.textures.exists('hero-player')))) throw new Error('the hero was not painted for the game');
    step('the look is saved (ids only) and painted in the village');

    // Change the look from the pause menu while playing.
    await page.locator('#dialogue').waitFor({ timeout: 5000 });
    await talkThrough(page);
    await page.waitForTimeout(200);
    await page.keyboard.press('Escape');
    await page.click('[data-test=change-look]');
    await page.click('[data-test=look-tab-clothes]');
    await page.click('[data-test=look-outfit-jersey]');
    await page.click('[data-test=look-done]');
    await page.locator('[data-test=change-look]').waitFor();
    if ((await slotLook(0)).outfit !== 'jersey') throw new Error('look from the pause menu was not saved');
    await page.click('#panel button.primary');
    await page.waitForTimeout(200);
    await shot(page, 'avatar-3-village');
    step('pause menu: change my look');

    if (problems.length) throw new Error(problems.join('\n'));
    console.log('PASS avatar');
  } catch (e) {
    failures++;
    console.error('FAIL avatar: ' + e.message);
    if (problems.length) console.error(problems.join('\n'));
    await shot(page, 'avatar-fail');
  } finally {
    await context.close();
  }
}

// ---------- Dungeon 2, start to finish ----------
async function solvePuzzle(page, tier, problems) {
  const card = page.locator('#panel [data-puzzle]');
  const id = await card.getAttribute('data-puzzle');
  const p = [area2, area7, area1, area6, area5, area4, area3, hub].map((f) => f.puzzles.find((x) => x.id === id)).find(Boolean);
  if (!p) throw new Error('unknown puzzle on screen: ' + id);
  if (p.tiers && !p.tiers.includes(tier)) throw new Error(`${id} is not written for ${tier}`);
  const hint = () => page.locator('#panel .feedback:not(.good):not(.note)').waitFor({ timeout: 2000 });
  if (p.type === 'choice' || p.type === 'predict') {
    while (await page.locator('[data-test=predict-next]').count()) await page.click('[data-test=predict-next]');
    await page.locator('#panel .options button:not([data-correct])').first().click();
    await hint();
    await page.click('#panel [data-correct=true]');
  } else if (p.type === 'sort') {
    const binIds = p.bins.map((b) => b.id);
    const ok = (it) => (Array.isArray(it.bin) ? it.bin : [it.bin]);
    const strict = p.items.find((it) => ok(it).length < binIds.length);
    await page.click(`[data-item="${strict.id}"]`);
    await page.click(`[data-bin="${binIds.find((b) => !ok(strict).includes(b))}"]`);
    await hint();
    for (const it of p.items) {
      await page.click(`[data-item="${it.id}"]`);
      await page.click(`[data-bin="${ok(it)[0]}"]`);
    }
  } else if (p.type === 'match') {
    await page.click(`[data-left="${p.pairs[0].id}"]`);
    await page.click(`[data-right="${p.pairs[1].id}"]`);
    await hint();
    for (const pr of p.pairs) {
      await page.click(`[data-left="${pr.id}"]`);
      await page.click(`[data-right="${pr.id}"]`);
    }
  } else if (p.type === 'spot') {
    await page.click(`[data-spot="${p.spots.find((s) => !s.clue).id}"]`);
    await hint();
    for (const s of p.spots.filter((x) => x.clue)) await page.click(`[data-spot="${s.id}"]`);
  } else if (p.type === 'sequence') {
    const order = p.steps.map((x) => x.id);
    for (const sid of [order[1], order[0], ...order.slice(2)]) await page.click(`[data-step=${sid}]`);
    await page.click('[data-test=sequence-check]');
    await hint();
    const placed = await page.locator('[data-placed]').count();
    for (const sid of order.slice(placed)) await page.click(`[data-step=${sid}]`);
    await page.click('[data-test=sequence-check]');
  } else if (p.type === 'program') {
    // The robot walks: wait for its run to end (a hint, or the puzzle solved).
    const ran = () => page.locator('#panel .feedback:not(.good):not(.note)').waitFor({ timeout: 15000 });
    const mode = p.mode || 'build';
    if (mode === 'predict') {
      const end = robot.run(p.grid, p.program, p.facing || 'right').end;
      await page.locator(`#panel [data-cell]:not([data-cell="${end.x},${end.y}"])`).first().click();
      await hint();
      await page.click(`#panel [data-cell="${end.x},${end.y}"]`);
    } else if (mode === 'fix') {
      await page.click('[data-test=program-run]');
      await ran();
      const [where] = robot.differences(p.program, p.solution);
      const [, row, i] = where.match(/^(main|loop)\[(\d+)\]$/);
      await page.click(`[data-slot="${row}:${i}"]`);
      await page.click(`[data-cmd="${(row === 'loop' ? p.solution.loop.steps : p.solution.main)[+i]}"]`);
      await page.click('[data-test=program-run]');
    } else {
      await page.click(`[data-cmd="${p.solution.main.find((c) => c !== 'loop') || p.solution.loop.steps[0]}"]`);
      await page.click('[data-test=program-run]');
      await ran();
      await page.click('[data-test=program-reset]');
      const sol = p.solution;
      if (sol.loop) {
        await page.click('[data-row=loop]');
        for (const c of sol.loop.steps) await page.click(`[data-cmd="${c}"]`);
        for (let n = p.loopTimes || 2; n < sol.loop.times; n++) await page.click('[data-test=loop-more]');
        await page.click('[data-row=main]');
      }
      for (const c of sol.main) await page.click(`[data-cmd="${c}"]`);
      await page.click('[data-test=program-run]');
    }
    await page.locator('[data-test=puzzle-continue]').waitFor({ timeout: 15000 });
  } else if (p.type === 'compose') {
    // One wrong choice first (its hint shows and the right parts lock in), then the right ones.
    const open = p.parts.filter((part) => part.options);
    const wrongPart = open.find((part) => part.options.some((o) => !o.correct));
    for (const part of open) {
      const o = part === wrongPart ? part.options.find((x) => !x.correct) : part.options.find((x) => x.correct);
      await page.click(`#panel [data-part="${part.id}"][data-option="${o.id}"]`);
    }
    await page.click('[data-test=compose-send]');
    await hint();
    await page.click(`#panel [data-part="${wrongPart.id}"][data-option="${wrongPart.options.find((x) => x.correct).id}"]`);
    await page.click('[data-test=compose-send]');
  } else if (p.type === 'cocreate') {
    // Turn 1: one wrong move first (its hint shows), then the right one; later turns right away.
    for (let n = 0; n < p.turns.length; n++) {
      const turn = page.locator('#panel .turn.now');
      if (n === 0) {
        await turn.locator('.options button:not([data-correct])').first().click();
        await hint();
      }
      await turn.locator('[data-correct=true]').click();
      if (n < p.turns.length - 1) await page.click('[data-test=cocreate-next]');
    }
  } else if (p.type === 'files') {
    // One wrong try first (its hint shows), then the right way.
    const mode = p.mode || 'find';
    const folderOf = (f) => (f && f.in) || '';
    const target = (p.files || []).find((f) => f.id === p.target);
    if (mode === 'find') {
      const decoy = p.files.find((f) => f.id !== p.target);
      await page.click(`#panel [data-folder="${folderOf(decoy)}"]`);
      await page.click(`#panel .fpane.now [data-file="${decoy.id}"]`);
      await hint();
      await page.click(`#panel [data-folder="${folderOf(target)}"]`);
      await page.click(`#panel .fpane.now [data-file="${p.target}"]`);
    } else if (mode === 'search') {
      const wrong = p.search.find((w) => w.hint);
      await page.click(`#panel [data-word="${wrong.id}"]`);
      await hint();
      const good = p.search.find((w) => !w.hint && (w.results || []).includes(p.target));
      await page.click(`#panel [data-word="${good.id}"]`);
      await page.click(`#panel .fpane.now [data-file="${p.target}"]`);
    } else {
      const right = p.names.find((n) => n.correct);
      const wrongFolder = p.folders.find((f) => f.id !== p.target);
      await page.click(`#panel [data-name="${right.id}"]`);
      await page.click(`#panel [data-folder="${wrongFolder.id}"]`);
      await page.click('[data-test=files-save]');
      await hint();
      await page.click(`#panel [data-folder="${p.target}"]`);
      await page.click('[data-test=files-save]');
    }
  } else if (p.type === 'settings') {
    // One wrong setting first (its hint shows and the right ones lock in), then the right one.
    const wrongCtrl = p.controls.find((c) => c.options.some((o) => !o.correct));
    for (const c of p.controls) {
      const o = c === wrongCtrl ? c.options.find((x) => !x.correct) : c.options.find((x) => x.correct);
      await page.click(`#panel [data-control="${c.id}"][data-option="${o.id}"]`);
    }
    await page.click('[data-test=settings-apply]');
    await hint();
    await page.click(`#panel [data-control="${wrongCtrl.id}"][data-option="${wrongCtrl.options.find((x) => x.correct).id}"]`);
    await page.click('[data-test=settings-apply]');
  } else {
    throw new Error('test does not know puzzle type ' + p.type);
  }
  await page.locator('[data-test=puzzle-continue]').click();
  return p;
}

/** Stands by someone (or something), talks, and plays the conversation to its end. */
async function talkTo(page, tier, name, solved, problems) {
  const ok = await page.evaluate((n) => window.DCC.debug.goTo(n), name);
  if (!ok) throw new Error('could not stand by ' + name);
  await page.waitForTimeout(150);
  await page.keyboard.press('Space');
  await converse(page, tier, solved, problems);
}

/** Talks, picks the first choice, solves any puzzle that opens, until everything closes. */
async function converse(page, tier, solved, problems) {
  for (let i = 0; i < 80; i++) {
    await page.waitForTimeout(90);
    if (await page.locator('#panel [data-puzzle]').count()) { solved.push((await solvePuzzle(page, tier, problems)).id); continue; }
    if (!(await page.locator('#dialogue').isVisible())) {
      await page.waitForTimeout(250);
      if (!(await page.locator('#dialogue').isVisible()) && !(await page.locator('#panel [data-puzzle]').count())) return;
      continue;
    }
    const choice = page.locator('#dialogue .choices button');
    if (await choice.count()) { await choice.first().click(); continue; }
    await page.keyboard.press('Space');
  }
  throw new Error('conversation did not end');
}

async function dungeon(lang, tier) {
  const { context, page, problems } = await newPage(lang);
  const step = (s) => console.log(`  [dungeon ${lang}/${tier}] ${s}`);
  const solved = [];
  const flags = () => page.evaluate(() => window.DCC.debug.flags());
  const go = async (name) => {
    const ok = await page.evaluate((n) => window.DCC.debug.goTo(n), name);
    if (!ok) throw new Error('could not stand by ' + name);
    await page.waitForTimeout(150);
    await page.keyboard.press('Space');
    await converse(page, tier, solved, problems);
  };
  const need = async (flag) => { if (!(await flags())[flag]) throw new Error('flag not set: ' + flag); };
  // Waits until no arrival scene is on its way (someone new may move in after the player helps a neighbour).
  const settle = async () => {
    for (let i = 0; i < 60; i++) {
      if (await page.evaluate(() => window.DCC.debug.settled())) return;
      await converse(page, tier, solved, problems);
      await page.waitForTimeout(150);
    }
    throw new Error('the village did not settle');
  };
  try {
    await page.goto(base);
    await page.locator('[data-test=play]').waitFor({ timeout: 15000 });
    await page.click('[data-test=play]');
    await page.click('[data-test=slot-0]');
    await page.click('[data-test=avatar-3]');
    await page.click('[data-test=look-done]');
    await page.click('[data-test=skip-name]');
    await page.click(`[data-test=cycle-${tier}]`);
    await page.waitForFunction(() => window.DCC && window.DCC.debug.scene === 'Hub', null, { timeout: 10000 });
    await page.waitForTimeout(700);
    await converse(page, tier, solved, problems);
    await go('gate2');
    await page.waitForFunction(() => window.DCC.debug.scene === 'Dungeon2', null, { timeout: 5000 });
    await page.waitForFunction(() => window.DCC.music().playing === 'temple', null, { timeout: 5000 });
    await page.waitForTimeout(700);
    await converse(page, tier, solved, problems);
    await need('got_lantern');
    await shot(page, `d-${lang}-${tier}-1-atrium`);
    step('entered the temple, got the lantern');

    // Leave early and come back: the player must still walk with the keyboard both ways
    const canWalk = async (where) => {
      const a = await page.evaluate(() => window.DCC.debug.pos());
      await page.keyboard.down('ArrowUp'); await page.waitForTimeout(400); await page.keyboard.up('ArrowUp');
      const b = await page.evaluate(() => window.DCC.debug.pos());
      if (a.x === b.x && a.y === b.y) throw new Error('player cannot move after coming back to ' + where);
    };
    await page.evaluate(() => window.DCC.debug.walkTo('exit_a'));
    await page.waitForFunction(() => window.DCC.debug.scene === 'Hub', null, { timeout: 5000 });
    await page.waitForTimeout(700);
    await converse(page, tier, solved, problems);
    await canWalk('the village');
    await go('gate2');
    await page.waitForFunction(() => window.DCC.debug.scene === 'Dungeon2', null, { timeout: 5000 });
    await page.waitForTimeout(700);
    await converse(page, tier, solved, problems);
    await canWalk('the temple');
    step('left the temple early, came back, still walking');

    // Hall of Traces (2a)
    await go('juno_a');
    await need('d2_traces_done');
    await go('hidden_door');
    await need('hall_door_open');
    await go('juno_b');
    await go('board');
    await go('mirror');
    await shot(page, `d-${lang}-${tier}-2-hall`);
    await go('chest_traces');
    await need('got_piece_traces');
    step('Hall of Traces done');

    // Vault of Keys (2b), with a save and resume in the middle
    await go('kai');
    await need('d2_password_done');
    await page.click('[data-test=menu]');
    await page.click('[data-test=quit]');
    await page.locator('[data-test=play]').waitFor();
    await page.click('[data-test=play]');
    await page.click('[data-test=slot-0]');
    await page.waitForFunction(() => window.DCC.debug.scene === 'Dungeon2', null, { timeout: 5000 });
    await page.waitForTimeout(500);
    step('saved and resumed inside the temple');
    for (const s of ['stone2', 'stone1']) { await page.evaluate((n) => window.DCC.debug.walkTo(n), s); await page.waitForTimeout(250); }
    await converse(page, tier, solved, problems); // wrong order: the stones pop back up
    if ((await flags()).keystones_done) throw new Error('key stones opened in the wrong order');
    for (const s of ['stone1', 'stone2', 'stone3']) { await page.evaluate((n) => window.DCC.debug.walkTo(n), s); await page.waitForTimeout(250); }
    await converse(page, tier, solved, problems);
    await need('keystones_done');
    await go('chest_keys');
    await need('got_piece_keys');
    step('Vault of Keys done');

    // Window Gallery (2c)
    await go('nova');
    await go('easel');
    await go('nova');
    await go('laptop');
    await shot(page, `d-${lang}-${tier}-3-gallery`);
    await go('chest_gallery');
    await need('got_piece_gallery');
    step('Window Gallery done');

    // Final room
    await go('merchant');
    await need('area2_done');
    await shot(page, `d-${lang}-${tier}-4-final`);
    const slot = await page.evaluate(() => window.DCC.debug.slot());
    if (!slot.items.includes('badge_2')) throw new Error('no badge');
    const expected = area2.puzzles.filter((p) => p.tiers.includes(tier)).map((p) => p.id);
    const missing = expected.filter((id) => !slot.puzzles[id]);
    if (missing.length) throw new Error('puzzles not solved: ' + missing.join(', '));
    for (const el of ['2a', '2b', '2c']) if (!slot.hints[el]) throw new Error('hints not counted for ' + el);
    for (const a of ['lantern_lit', 'secret_door', 'wing_traces', 'wing_keys', 'wing_gallery', 'area2_badge']) if (!slot.achievements[a]) throw new Error('missing achievement ' + a);
    step(`final room done, ${solved.length} puzzles solved`);

    // Home again: the village has grown
    await page.evaluate(() => window.DCC.debug.walkTo('exit_c'));
    await page.waitForFunction(() => window.DCC.debug.scene === 'Hub', null, { timeout: 5000 });
    await page.waitForTimeout(800);
    await converse(page, tier, solved, problems);
    await need('saw_village_grow');
    await settle();

    // Coming home with the badge must not flood the village: while three neighbours are still
    // waiting for help, nobody new moves in.
    const hereNow = () => page.evaluate(() => window.DCC.debug.here());
    const marksNow = () => page.evaluate(() => window.DCC.debug.marks());
    const early = await hereNow();
    for (const who of ['zoe', 'fern', 'sami', 'pip', 'bruno']) if (early.includes(who)) throw new Error(who + ' moved in while three neighbours were still waiting');
    if ((await marksNow()).length !== 3) throw new Error('expected 3 "needs a hand" marks on coming home, got: ' + (await marksNow()).join());
    // Each time the player helps someone, one new neighbour moves in: never more than two waiting.
    for (const who of ['fixer', 'gus', 'noor', 'zoe', 'fern', 'sami', 'pip', 'bruno', 'elder']) {
      if (!(await hereNow()).includes(who)) throw new Error(who + ' has not moved in');
      await go(who);
      await settle();
      const waiting = await marksNow();
      if (waiting.length > 2) throw new Error('too many neighbours waiting at once: ' + waiting.join());
    }
    for (const f of ['saw_grow_1', 'saw_grow_2', 'saw_grow_3', 'saw_grow_4', 'saw_grow_5', 'saw_grow_6']) await need(f);
    const home = await page.evaluate(() => window.DCC.debug.slot());
    const undone = Object.keys(hub.quests).filter((q) => !home.quests[q]);
    if (undone.length) throw new Error('side quests not finished: ' + undone.join(', '));
    const unsolved = hub.puzzles.filter((p) => p.tiers.includes(tier)).map((p) => p.id).filter((id) => !home.puzzles[id]);
    if (unsolved.length) throw new Error('village puzzles not solved: ' + unsolved.join(', '));
    for (const a of ['good_helper', 'village_friend']) if (!home.achievements[a]) throw new Error('missing achievement ' + a);
    if (home.flags.quests_open) throw new Error('quests_open should be off when everyone has been helped');
    // The secret: lantern tracks lead to a hidden chest
    await go('secret_chest');
    await need('hub_secret_chest');
    if (!(await page.evaluate(() => window.DCC.debug.slot())).items.includes('golden_feather')) throw new Error('no golden feather in the secret chest');
    for (let i = 0; i < 3; i++) await go('duck1');
    await go('cat_nap');
    const ach = (await page.evaluate(() => window.DCC.debug.slot())).achievements;
    for (const a of ['lantern_secret', 'duck_friend', 'cat_nap']) if (!ach[a]) throw new Error('missing achievement ' + a);
    step('helped all the villagers, found the secret grove');
    await page.click('[data-test=menu]');
    await page.click('[data-test=journal]');
    await page.waitForTimeout(200);
    if ((await page.locator('[data-test=journal-quests] li').count()) !== Object.keys(hub.quests).length) throw new Error('journal should list everyone helped');
    await shot(page, `d-${lang}-${tier}-5-journal`);
    await page.keyboard.press('Escape');
    await page.keyboard.press('Escape');
    step('back in the village, garden and shop open');

    if (problems.length) throw new Error(problems.join('\n'));
    console.log(`PASS dungeon ${lang}/${tier}`);
  } catch (e) {
    failures++;
    console.error(`FAIL dungeon ${lang}/${tier}: ${e.message}`);
    if (problems.length) console.error(problems.join('\n'));
    await shot(page, `d-${lang}-${tier}-fail`);
  } finally {
    await context.close();
  }
}

/** Dungeon 7, the Robot Foundry, played from the village with every gate open (teacher corner). */
async function foundry(lang, tier) {
  const { context, page, problems } = await newPage(lang, { settings: { allGates: true } });
  const step = (s) => console.log(`  [foundry ${lang}/${tier}] ${s}`);
  const solved = [];
  const flags = () => page.evaluate(() => window.DCC.debug.flags());
  const go = async (name) => {
    const ok = await page.evaluate((n) => window.DCC.debug.goTo(n), name);
    if (!ok) throw new Error('could not stand by ' + name);
    await page.waitForTimeout(150);
    await page.keyboard.press('Space');
    await converse(page, tier, solved, problems);
  };
  const need = async (flag) => { if (!(await flags())[flag]) throw new Error('flag not set: ' + flag); };
  try {
    await page.goto(base);
    await page.locator('[data-test=play]').waitFor({ timeout: 15000 });
    await page.click('[data-test=play]');
    await page.click('[data-test=slot-0]');
    await page.click('[data-test=avatar-3]');
    await page.click('[data-test=look-done]');
    await page.click('[data-test=skip-name]');
    await page.click(`[data-test=cycle-${tier}]`);
    await page.waitForFunction(() => window.DCC && window.DCC.debug.scene === 'Hub', null, { timeout: 10000 });
    await page.waitForTimeout(700);
    await converse(page, tier, solved, problems);
    await go('gate7');
    await page.waitForFunction(() => window.DCC.debug.scene === 'Dungeon7', null, { timeout: 5000 });
    await page.waitForFunction(() => window.DCC.music().playing === 'foundry', null, { timeout: 5000 });
    await page.waitForTimeout(700);
    await converse(page, tier, solved, problems);
    await need('got_scroll');
    await need('met_tink');
    await shot(page, `f-${lang}-${tier}-1-hall`);
    step('entered the foundry, got the scroll');

    // Program Floor (7b)
    await go('rivet_a');
    await need('d7_steps_done');
    await go('console_path');
    await need('d7_path_done');
    await page.waitForTimeout(2500); // Bolt walks to the button
    await go('painter');
    await need('d7_loop_done');
    await shot(page, `f-${lang}-${tier}-2-floor`);
    await go('chest_program');
    await need('got_piece_program');
    step('Program Floor done');

    // Debug Den (7b)
    await go('dot');
    await go('predict_board');
    await need('d7_predict_done');
    await go('bug_bench');
    await need('d7_errors_done');
    await go('console_fix');
    await need('d7_fix_done');
    await page.waitForTimeout(1500);
    await shot(page, `f-${lang}-${tier}-3-den`);
    await go('chest_debug');
    await need('got_piece_debug');
    step('Debug Den done');

    // Studio (7a)
    await go('mira');
    await go('search_pc');
    await need('d7_keywords_done');
    await go('easel');
    await need('d7_media_done');
    await go('credits_board');
    await need('d7_credit_done');
    await shot(page, `f-${lang}-${tier}-4-studio`);
    await go('chest_studio');
    await need('got_piece_studio');
    step('Studio done');

    // The Copycat's gallery
    await go('copycat');
    await need('area7_done');
    const slot = await page.evaluate(() => window.DCC.debug.slot());
    if (!slot.items.includes('badge_7')) throw new Error('no badge');
    const missing = area7.puzzles.filter((p) => p.tiers.includes(tier)).map((p) => p.id).filter((id) => !slot.puzzles[id]);
    if (missing.length) throw new Error('puzzles not solved: ' + missing.join(', '));
    for (const el of ['7a', '7b']) if (!slot.hints[el]) throw new Error('hints not counted for ' + el);
    for (const a of ['scroll_ready', 'wing_program', 'wing_debug', 'wing_studio', 'area7_badge']) if (!slot.achievements[a]) throw new Error('missing achievement ' + a);
    await go('tink_end');
    await shot(page, `f-${lang}-${tier}-5-gallery`);
    step(`gallery done, ${solved.length} puzzles solved`);

    // Home: Bolt moves into the village
    await page.evaluate(() => window.DCC.debug.walkTo('exit_c'));
    await page.waitForFunction(() => window.DCC.debug.scene === 'Hub', null, { timeout: 5000 });
    await page.waitForTimeout(800);
    await converse(page, tier, solved, problems);
    await need('saw_bolt_visit');
    await go('bolt');
    await go('bolt');
    if (!(await page.evaluate(() => window.DCC.debug.slot())).achievements.bolt_friend) throw new Error('missing achievement bolt_friend');
    await go('bolt');
    if ((await flags()).bolt_joke_1) throw new Error("Bolt's jokes should start again after the third one");
    step('Bolt lives in the village');

    if (problems.length) throw new Error(problems.join('\n'));
    console.log(`PASS foundry ${lang}/${tier}`);
  } catch (e) {
    failures++;
    console.error(`FAIL foundry ${lang}/${tier}: ${e.message}`);
    if (problems.length) console.error(problems.join('\n'));
    await shot(page, `f-${lang}-${tier}-fail`);
  } finally {
    await context.close();
  }
}

/** Dungeon 1, the Echo Arcade, played from the village with every gate open (teacher corner). */
async function arcade(lang, tier) {
  const { context, page, problems } = await newPage(lang, { settings: { allGates: true } });
  const step = (s) => console.log(`  [arcade ${lang}/${tier}] ${s}`);
  const solved = [];
  const flags = () => page.evaluate(() => window.DCC.debug.flags());
  const go = async (name) => {
    const ok = await page.evaluate((n) => window.DCC.debug.goTo(n), name);
    if (!ok) throw new Error('could not stand by ' + name);
    await page.waitForTimeout(150);
    await page.keyboard.press('Space');
    await converse(page, tier, solved, problems);
  };
  const need = async (flag) => { if (!(await flags())[flag]) throw new Error('flag not set: ' + flag); };
  try {
    await page.goto(base);
    await page.locator('[data-test=play]').waitFor({ timeout: 15000 });
    await page.click('[data-test=play]');
    await page.click('[data-test=slot-0]');
    await page.click('[data-test=avatar-3]');
    await page.click('[data-test=look-done]');
    await page.click('[data-test=skip-name]');
    await page.click(`[data-test=cycle-${tier}]`);
    await page.waitForFunction(() => window.DCC && window.DCC.debug.scene === 'Hub', null, { timeout: 10000 });
    await page.waitForTimeout(700);
    await converse(page, tier, solved, problems);
    await go('gate1');
    await page.waitForFunction(() => window.DCC.debug.scene === 'Dungeon1', null, { timeout: 5000 });
    await page.waitForFunction(() => window.DCC.music().playing === 'arcade', null, { timeout: 5000 });
    await page.waitForTimeout(700);
    await converse(page, tier, solved, problems);
    await need('got_charm');
    await need('met_wren');
    await shot(page, `a-${lang}-${tier}-1-hall`);
    step('entered the arcade, got the Quiet Charm');

    // Hall of Echoes (1a)
    await go('bell_1');
    await need('bell_1_quiet');
    await go('kofi');
    await need('d1_echo_done');
    await go('bell_2');
    await need('bell_2_quiet');
    await go('echo_wall');
    await need('d1_help_done');
    await go('class_tablet');
    await need('d1_learn_done');
    await shot(page, `a-${lang}-${tier}-2-echoes`);
    await go('chest_echoes');
    await need('got_piece_echoes');
    step('Hall of Echoes done');

    // Recycling Forge (1b)
    await go('ines');
    await need('d1_cycle_done');
    await go('forge');
    await need('d1_inside_done');
    await go('energy_board');
    await need('d1_habits_done');
    await go('bell_3');
    await need('bell_3_quiet');
    await shot(page, `a-${lang}-${tier}-3-forge`);
    await go('chest_forge');
    await need('got_piece_forge');
    step('Recycling Forge done');

    // Endless Feed (1c)
    await go('jade');
    await need('d1_pull_done');
    await go('feed_screen');
    await need('d1_feed_done');
    await go('game_shelf');
    await need('d1_balance_done');
    await go('bell_4');
    await need('bell_4_quiet');
    await shot(page, `a-${lang}-${tier}-4-feed`);
    await go('chest_feed');
    await need('got_piece_feed');
    step('Endless Feed done');

    // The Autoplay Baron's theatre
    await go('baron');
    await need('area1_done');
    const slot = await page.evaluate(() => window.DCC.debug.slot());
    if (!slot.items.includes('badge_1')) throw new Error('no badge');
    const missing = area1.puzzles.filter((p) => p.tiers.includes(tier)).map((p) => p.id).filter((id) => !slot.puzzles[id]);
    if (missing.length) throw new Error('puzzles not solved: ' + missing.join(', '));
    for (const el of ['1a', '1b', '1c']) if (!slot.hints[el]) throw new Error('hints not counted for ' + el);
    for (const a of ['charm_ready', 'wing_echoes', 'wing_forge', 'wing_feed', 'area1_badge', 'quiet_please']) if (!slot.achievements[a]) throw new Error('missing achievement ' + a);
    await go('wren_end');
    await go('jade_end');
    await shot(page, `a-${lang}-${tier}-5-theatre`);
    step(`theatre done, ${solved.length} puzzles solved`);

    // Home: Jade comes to the village with a puzzle book
    await page.evaluate(() => window.DCC.debug.walkTo('exit_c'));
    await page.waitForFunction(() => window.DCC.debug.scene === 'Hub', null, { timeout: 5000 });
    await page.waitForTimeout(800);
    for (let i = 0; i < 3 && !(await flags()).saw_jade_visit; i++) { await converse(page, tier, solved, problems); await page.waitForTimeout(1200); }
    await need('saw_jade_visit');
    await go('jade');
    await go('jade');
    if (!(await page.evaluate(() => window.DCC.debug.slot())).achievements.screen_free) throw new Error('missing achievement screen_free');
    await go('jade');
    if ((await flags()).jade_ws_1) throw new Error("Jade's word search should start again after the third talk");
    await shot(page, `a-${lang}-${tier}-6-village`);
    step('Jade visits the village');

    if (problems.length) throw new Error(problems.join('\n'));
    console.log(`PASS arcade ${lang}/${tier}`);
  } catch (e) {
    failures++;
    console.error(`FAIL arcade ${lang}/${tier}: ${e.message}`);
    if (problems.length) console.error(problems.join('\n'));
    await shot(page, `a-${lang}-${tier}-fail`);
  } finally {
    await context.close();
  }
}

async function lighthouse(lang, tier) {
  const { context, page, problems } = await newPage(lang, { settings: { allGates: true } });
  const step = (s) => console.log(`  [lighthouse ${lang}/${tier}] ${s}`);
  const solved = [];
  const flags = () => page.evaluate(() => window.DCC.debug.flags());
  const go = async (name) => {
    const ok = await page.evaluate((n) => window.DCC.debug.goTo(n), name);
    if (!ok) throw new Error('could not stand by ' + name);
    await page.waitForTimeout(150);
    await page.keyboard.press('Space');
    await converse(page, tier, solved, problems);
  };
  const need = async (flag) => { if (!(await flags())[flag]) throw new Error('flag not set: ' + flag); };
  try {
    await page.goto(base);
    await page.locator('[data-test=play]').waitFor({ timeout: 15000 });
    await page.click('[data-test=play]');
    await page.click('[data-test=slot-0]');
    await page.click('[data-test=avatar-2]');
    await page.click('[data-test=look-done]');
    await page.click('[data-test=skip-name]');
    await page.click(`[data-test=cycle-${tier}]`);
    await page.waitForFunction(() => window.DCC && window.DCC.debug.scene === 'Hub', null, { timeout: 10000 });
    await page.waitForTimeout(700);
    await converse(page, tier, solved, problems);
    await go('gate6');
    await page.waitForFunction(() => window.DCC.debug.scene === 'Dungeon6', null, { timeout: 5000 });
    await page.waitForFunction(() => window.DCC.music().playing === 'lighthouse', null, { timeout: 5000 });
    await page.waitForTimeout(700);
    await converse(page, tier, solved, problems);
    await need('got_builder');
    await need('met_marisol');
    await shot(page, `l-${lang}-${tier}-1-hall`);
    step('entered the Lighthouse Post, got the Message Builder');

    // Channel Tower (6a)
    await go('omar');
    await need('d6_who_done');
    await go('tool_desk');
    await need('d6_tool_done');
    await go('lamp_tower');
    await need('d6_tower_done');
    await shot(page, `l-${lang}-${tier}-2-tower`);
    await go('chest_tower');
    await need('got_piece_tower');
    step('Channel Tower done');

    // Message Workshop (6a)
    await go('lila');
    await need('d6_tone_done');
    await go('workbench');
    await need('d6_email_done');
    await go('lamp_workshop');
    await need('d6_party_done');
    await shot(page, `l-${lang}-${tier}-3-workshop`);
    await go('chest_workshop');
    await need('got_piece_workshop');
    step('Message Workshop done');

    // Bottle Cove (6b)
    await go('finn');
    await need('d6_saved_done');
    await go('bottle_pile');
    await need('d6_consent_done');
    await go('lamp_cove');
    await need('d6_check_done');
    await shot(page, `l-${lang}-${tier}-4-cove`);
    await go('chest_cove');
    await need('got_piece_cove');
    // The chain message in the hall: put it in the recycling bin (the second choice)
    if (!(await page.evaluate(() => window.DCC.debug.goTo('chain_note')))) throw new Error('could not stand by chain_note');
    await page.waitForTimeout(150);
    await page.keyboard.press('Space');
    for (let i = 0; i < 10 && !(await page.locator('#dialogue .choices button').count()); i++) { await page.keyboard.press('Space'); await page.waitForTimeout(120); }
    await page.locator('#dialogue .choices button').nth(1).click();
    await converse(page, tier, solved, problems);
    await need('chain_stopped');
    step('Bottle Cove done');

    // The Parrot's Perch
    await go('parrot');
    await need('area6_done');
    const slot = await page.evaluate(() => window.DCC.debug.slot());
    if (!slot.items.includes('badge_6')) throw new Error('no badge');
    const missing = area6.puzzles.filter((p) => p.tiers.includes(tier)).map((p) => p.id).filter((id) => !slot.puzzles[id]);
    if (missing.length) throw new Error('puzzles not solved: ' + missing.join(', '));
    for (const el of ['6a', '6b']) if (!slot.hints[el]) throw new Error('hints not counted for ' + el);
    for (const a of ['builder_ready', 'wing_tower', 'wing_workshop', 'wing_cove', 'area6_badge', 'chain_breaker']) if (!slot.achievements[a]) throw new Error('missing achievement ' + a);
    await go('marisol_end');
    await go('finn_end');
    await go('great_lamp');
    await shot(page, `l-${lang}-${tier}-5-perch`);
    step(`perch done, ${solved.length} puzzles solved`);

    // Home: the Gossip Parrot comes to the village with kind news
    await page.evaluate(() => window.DCC.debug.walkTo('exit_c'));
    await page.waitForFunction(() => window.DCC.debug.scene === 'Hub', null, { timeout: 5000 });
    await page.waitForTimeout(800);
    for (let i = 0; i < 3 && !(await flags()).saw_parrot_visit; i++) { await converse(page, tier, solved, problems); await page.waitForTimeout(1200); }
    await need('saw_parrot_visit');
    await go('parrot');
    await go('parrot');
    if (!(await page.evaluate(() => window.DCC.debug.slot())).achievements.parrot_pal) throw new Error('missing achievement parrot_pal');
    await go('parrot');
    if ((await flags()).parrot_kind_1) throw new Error("the Parrot's news should start again after the third talk");
    await shot(page, `l-${lang}-${tier}-6-village`);
    step('the Parrot visits the village');

    if (problems.length) throw new Error(problems.join('\n'));
    console.log(`PASS lighthouse ${lang}/${tier}`);
  } catch (e) {
    failures++;
    console.error(`FAIL lighthouse ${lang}/${tier}: ${e.message}`);
    if (problems.length) console.error(problems.join('\n'));
    await shot(page, `l-${lang}-${tier}-fail`);
  } finally {
    await context.close();
  }
}

async function treehouse(lang, tier) {
  const { context, page, problems } = await newPage(lang, { settings: { allGates: true } });
  const step = (s) => console.log(`  [treehouse ${lang}/${tier}] ${s}`);
  const solved = [];
  const flags = () => page.evaluate(() => window.DCC.debug.flags());
  const go = async (name) => {
    const ok = await page.evaluate((n) => window.DCC.debug.goTo(n), name);
    if (!ok) throw new Error('could not stand by ' + name);
    await page.waitForTimeout(150);
    await page.keyboard.press('Space');
    await converse(page, tier, solved, problems);
  };
  const need = async (flag) => { if (!(await flags())[flag]) throw new Error('flag not set: ' + flag); };
  try {
    await page.goto(base);
    await page.locator('[data-test=play]').waitFor({ timeout: 15000 });
    await page.click('[data-test=play]');
    await page.click('[data-test=slot-0]');
    await page.click('[data-test=avatar-1]');
    await page.click('[data-test=look-done]');
    await page.click('[data-test=skip-name]');
    await page.click(`[data-test=cycle-${tier}]`);
    await page.waitForFunction(() => window.DCC && window.DCC.debug.scene === 'Hub', null, { timeout: 10000 });
    await page.waitForTimeout(700);
    await converse(page, tier, solved, problems);
    await go('gate5');
    await page.waitForFunction(() => window.DCC.debug.scene === 'Dungeon5', null, { timeout: 5000 });
    await page.waitForFunction(() => window.DCC.music().playing === 'treehouse', null, { timeout: 5000 });
    await page.waitForTimeout(700);
    await converse(page, tier, solved, problems);
    await need('got_quill');
    await need('met_hazel');
    await go('guestbook');
    await need('signed_guestbook');
    await shot(page, `t-${lang}-${tier}-1-hall`);
    step('entered the Treehouse Studio, got the Team Quill, signed the guest book');

    // Story Loft
    await go('pia');
    await need('d5_rules_done');
    await go('laptops');
    await need('d5_together_done');
    await go('board_story');
    await need('d5_story_done');
    await shot(page, `t-${lang}-${tier}-2-story`);
    await go('chest_story');
    await need('got_piece_story');
    step('Story Loft done');

    // Map Room
    await go('ravi');
    await need('d5_feedback_done');
    await go('class_wall');
    await need('d5_evidence_done');
    await go('board_map');
    await need('d5_map_done');
    await shot(page, `t-${lang}-${tier}-3-map`);
    await go('chest_map');
    await need('got_piece_map');
    step('Map Room done');

    // Film Deck
    await go('dash');
    await need('d5_roles_done');
    await go('camera');
    await need('d5_suggest_done');
    await go('board_film');
    await need('d5_film_done');
    await shot(page, `t-${lang}-${tier}-4-film`);
    await go('chest_film');
    await need('got_piece_film');
    step('Film Deck done');

    // The Treetop
    await go('sprite');
    await need('area5_done');
    const slot = await page.evaluate(() => window.DCC.debug.slot());
    if (!slot.items.includes('badge_5')) throw new Error('no badge');
    const missing = area5.puzzles.filter((p) => p.tiers.includes(tier)).map((p) => p.id).filter((id) => !slot.puzzles[id]);
    if (missing.length) throw new Error('puzzles not solved: ' + missing.join(', '));
    if (!slot.hints['5a']) throw new Error('hints not counted for 5a');
    for (const a of ['quill_ready', 'wing_story', 'wing_map', 'wing_film', 'area5_badge', 'kind_guest']) if (!slot.achievements[a]) throw new Error('missing achievement ' + a);
    await go('hazel_end');
    await go('dash_end');
    await go('great_screen');
    await shot(page, `t-${lang}-${tier}-5-treetop`);
    step(`treetop done, ${solved.length} puzzles solved`);

    // Home: the Sabotage Sprite comes to the village and practises asking first
    await page.evaluate(() => window.DCC.debug.walkTo('exit_c'));
    await page.waitForFunction(() => window.DCC.debug.scene === 'Hub', null, { timeout: 5000 });
    await page.waitForTimeout(800);
    for (let i = 0; i < 3 && !(await flags()).saw_sprite_visit; i++) { await converse(page, tier, solved, problems); await page.waitForTimeout(1200); }
    await need('saw_sprite_visit');
    await go('sprite');
    await go('sprite');
    if (!(await page.evaluate(() => window.DCC.debug.slot())).achievements.sprite_pal) throw new Error('missing achievement sprite_pal');
    await go('sprite');
    if ((await flags()).sprite_kind_1) throw new Error("the Sprite's news should start again after the third talk");
    await shot(page, `t-${lang}-${tier}-6-village`);
    step('the Sprite visits the village');

    if (problems.length) throw new Error(problems.join('\n'));
    console.log(`PASS treehouse ${lang}/${tier}`);
  } catch (e) {
    failures++;
    console.error(`FAIL treehouse ${lang}/${tier}: ${e.message}`);
    if (problems.length) console.error(problems.join('\n'));
    await shot(page, `t-${lang}-${tier}-fail`);
  } finally {
    await context.close();
  }
}

async function archive(lang, tier) {
  const { context, page, problems } = await newPage(lang, { settings: { allGates: true } });
  const step = (s) => console.log(`  [archive ${lang}/${tier}] ${s}`);
  const solved = [];
  const flags = () => page.evaluate(() => window.DCC.debug.flags());
  const go = async (name) => {
    const ok = await page.evaluate((n) => window.DCC.debug.goTo(n), name);
    if (!ok) throw new Error('could not stand by ' + name);
    await page.waitForTimeout(150);
    await page.keyboard.press('Space');
    await converse(page, tier, solved, problems);
  };
  const need = async (flag) => { if (!(await flags())[flag]) throw new Error('flag not set: ' + flag); };
  const achieved = async (a) => { if (!(await page.evaluate(() => window.DCC.debug.slot())).achievements[a]) throw new Error('missing achievement ' + a); };
  try {
    await page.goto(base);
    await page.locator('[data-test=play]').waitFor({ timeout: 15000 });
    await page.click('[data-test=play]');
    await page.click('[data-test=slot-0]');
    await page.click('[data-test=avatar-1]');
    await page.click('[data-test=look-done]');
    await page.click('[data-test=skip-name]');
    await page.click(`[data-test=cycle-${tier}]`);
    await page.waitForFunction(() => window.DCC && window.DCC.debug.scene === 'Hub', null, { timeout: 10000 });
    await page.waitForTimeout(700);
    await converse(page, tier, solved, problems);
    await go('gate4');
    await page.waitForFunction(() => window.DCC.debug.scene === 'Dungeon4', null, { timeout: 5000 });
    await page.waitForFunction(() => window.DCC.music().playing === 'archive', null, { timeout: 5000 });
    await page.waitForTimeout(700);
    await converse(page, tier, solved, problems);
    await need('got_search_lens');
    await need('met_oona');
    await go('secret_shelf');
    await achieved('sharp_eye');
    await shot(page, `a-${lang}-${tier}-1-reading`);
    step('entered the Great Archive, got the Search Lens, found the secret shelf');

    // Hall of Names
    await go('tariq');
    await need('d4_names_done');
    await go('sorting_chest');
    await need('d4_save_done');
    await go('name_board');
    await need('d4_peer_done');
    await shot(page, `a-${lang}-${tier}-2-names`);
    await go('chest_names');
    await need('got_piece_names');
    step('Hall of Names done');

    // Search Stacks
    await go('lucie');
    await need('d4_tree_done');
    await go('sky_window');
    await need('d4_cloud_done');
    await go('search_pc');
    await need('d4_search_done');
    await go('stacks_glint');
    await shot(page, `a-${lang}-${tier}-3-stacks`);
    await go('chest_stacks');
    await need('got_piece_stacks');
    step('Search Stacks done');

    // Help Desk Tower
    await go('mei');
    await need('d4_stuck_done');
    await go('tutorial_screens');
    await need('d4_tutorial_done');
    await go('who_board');
    await need('d4_ask_done');
    await shot(page, `a-${lang}-${tier}-4-tower`);
    await go('chest_help');
    await need('got_piece_help');
    step('Help Desk Tower done');

    // The Dragon's Hoard
    await go('dragon');
    await need('area4_done');
    const slot = await page.evaluate(() => window.DCC.debug.slot());
    if (!slot.items.includes('badge_4')) throw new Error('no badge');
    const missing = area4.puzzles.filter((p) => p.tiers.includes(tier)).map((p) => p.id).filter((id) => !slot.puzzles[id]);
    if (missing.length) throw new Error('puzzles not solved: ' + missing.join(', '));
    if (!slot.hints['4a'] || !slot.hints['4b']) throw new Error('hints not counted for 4a/4b');
    for (const a of ['lens_ready', 'wing_names', 'wing_stacks', 'wing_help', 'area4_badge']) await achieved(a);
    await go('oona_end');
    await go('mei_end');
    await go('hoard_34');
    await shot(page, `a-${lang}-${tier}-5-hoard`);
    step(`hoard done, ${solved.length} puzzles solved`);

    // Home: the Clutter Dragon visits the village and names its party invitation
    await page.evaluate(() => window.DCC.debug.walkTo('exit_c'));
    await page.waitForFunction(() => window.DCC.debug.scene === 'Hub', null, { timeout: 5000 });
    await page.waitForTimeout(800);
    for (let i = 0; i < 3 && !(await flags()).saw_dragon_visit; i++) { await converse(page, tier, solved, problems); await page.waitForTimeout(1200); }
    await need('saw_dragon_visit');
    await go('dragon');
    await go('dragon');
    await achieved('dragon_pal');
    await go('dragon');
    if ((await flags()).dragon_kind_1) throw new Error("the dragon's news should start again after the third talk");
    await shot(page, `a-${lang}-${tier}-6-village`);
    step('the dragon visits the village');

    if (problems.length) throw new Error(problems.join('\n'));
    console.log(`PASS archive ${lang}/${tier}`);
  } catch (e) {
    failures++;
    console.error(`FAIL archive ${lang}/${tier}: ${e.message}`);
    if (problems.length) console.error(problems.join('\n'));
    await shot(page, `a-${lang}-${tier}-fail`);
  } finally {
    await context.close();
  }
}

async function workshop(lang, tier) {
  const { context, page, problems } = await newPage(lang, { settings: { allGates: true } });
  const step = (s) => console.log(`  [workshop ${lang}/${tier}] ${s}`);
  const solved = [];
  const flags = () => page.evaluate(() => window.DCC.debug.flags());
  const go = async (name) => {
    const ok = await page.evaluate((n) => window.DCC.debug.goTo(n), name);
    if (!ok) throw new Error('could not stand by ' + name);
    await page.waitForTimeout(150);
    await page.keyboard.press('Space');
    await converse(page, tier, solved, problems);
  };
  const need = async (flag) => { if (!(await flags())[flag]) throw new Error('flag not set: ' + flag); };
  const achieved = async (a) => { if (!(await page.evaluate(() => window.DCC.debug.slot())).achievements[a]) throw new Error('missing achievement ' + a); };
  try {
    await page.goto(base);
    await page.locator('[data-test=play]').waitFor({ timeout: 15000 });
    await page.click('[data-test=play]');
    await page.click('[data-test=slot-0]');
    await page.click('[data-test=avatar-1]');
    await page.click('[data-test=look-done]');
    await page.click('[data-test=skip-name]');
    await page.click(`[data-test=cycle-${tier}]`);
    await page.waitForFunction(() => window.DCC && window.DCC.debug.scene === 'Hub', null, { timeout: 10000 });
    await page.waitForTimeout(700);
    await converse(page, tier, solved, problems);
    await go('gate3');
    await page.waitForFunction(() => window.DCC.debug.scene === 'Dungeon3', null, { timeout: 5000 });
    await page.waitForFunction(() => window.DCC.music().playing === 'workshop', null, { timeout: 5000 });
    await page.waitForTimeout(400);
    if (!(await page.evaluate(() => window.DCC.debug.dark()))) throw new Error('the workshop should start dark');
    await converse(page, tier, solved, problems);
    await need('got_settings_glove');
    await need('glove_bright');
    await achieved('bright_idea');
    await page.waitForTimeout(200);
    if (await page.evaluate(() => window.DCC.debug.dark())) throw new Error('the lights should be on after the brightness switch');
    await go('workshop_board');
    await shot(page, `w-${lang}-${tier}-1-lobby`);
    step('entered the Gadget Workshop, got the Settings Glove, turned the lights on');

    // Hardware Hall
    await go('felix');
    await need('d3_compare_done');
    await go('speakers');
    await need('d3_mute_done');
    await go('gadget_bench');
    await need('d3_parts_done');
    await shot(page, `w-${lang}-${tier}-2-hardware`);
    await go('chest_hardware');
    await need('got_piece_hardware');
    step('Hardware Hall done');

    // Icon Gallery
    await go('amara');
    await need('d3_icons_done');
    await go('gallery_plaque');
    await need('d3_zoom_done');
    await go('tiny_plaque');
    await achieved('tiny_reader');
    await go('browser_screen');
    await need('d3_browser_done');
    await shot(page, `w-${lang}-${tier}-3-gallery`);
    await go('chest_icons');
    await need('got_piece_icons');
    step('Icon Gallery done');

    // Helper Wing
    await go('sol');
    await need('d3_signin_done');
    await go('kiosk');
    await need('d3_helpers_done');
    await go('ai_desk');
    await need('d3_ai_done');
    await shot(page, `w-${lang}-${tier}-4-helpers`);
    await go('chest_helpers');
    await need('got_piece_helpers');
    step('Helper Wing done');

    // The Control Room
    await go('gremlin');
    await need('area3_done');
    const slot = await page.evaluate(() => window.DCC.debug.slot());
    if (!slot.items.includes('badge_3')) throw new Error('no badge');
    const missing = area3.puzzles.filter((p) => p.tiers.includes(tier)).map((p) => p.id).filter((id) => !slot.puzzles[id]);
    if (missing.length) throw new Error('puzzles not solved: ' + missing.join(', '));
    if (!slot.hints['3a'] || !slot.hints['3b']) throw new Error('hints not counted for 3a/3b');
    for (const a of ['glove_ready', 'wing_hardware', 'wing_icons', 'wing_helpers', 'area3_badge']) await achieved(a);
    await go('nadia_end');
    await go('sol_end');
    await go('control_panel_34');
    await shot(page, `w-${lang}-${tier}-5-control`);
    step(`control room done, ${solved.length} puzzles solved`);

    // Home: the Glitch Gremlin visits the village and charges Pip's tablet
    await page.evaluate(() => window.DCC.debug.walkTo('exit_c'));
    await page.waitForFunction(() => window.DCC.debug.scene === 'Hub', null, { timeout: 5000 });
    await page.waitForTimeout(800);
    for (let i = 0; i < 3 && !(await flags()).saw_gremlin_visit; i++) { await converse(page, tier, solved, problems); await page.waitForTimeout(1200); }
    await need('saw_gremlin_visit');
    await go('gremlin');
    await go('gremlin');
    await achieved('gremlin_pal');
    await go('gremlin');
    if ((await flags()).gremlin_kind_1) throw new Error("the gremlin's news should start again after the third talk");
    await shot(page, `w-${lang}-${tier}-6-village`);
    step('the gremlin visits the village');

    if (problems.length) throw new Error(problems.join('\n'));
    console.log(`PASS workshop ${lang}/${tier}`);
  } catch (e) {
    failures++;
    console.error(`FAIL workshop ${lang}/${tier}: ${e.message}`);
    if (problems.length) console.error(problems.join('\n'));
    await shot(page, `w-${lang}-${tier}-fail`);
  } finally {
    await context.close();
  }
}

// SMOKE_ONLY=dungeon runs just the dungeon play-throughs, and SMOKE_ONE=1 only the first of those
// (faster while fixing a bug there); SMOKE_ONLY=touch runs just the tablet check, SMOKE_ONLY=a11y
// just the accessibility options, SMOKE_ONLY=avatar just the avatar maker, SMOKE_ONLY=village just
// the village start (Théo, Gus, Noor, the well), SMOKE_ONLY=foundry just Dungeon 7, SMOKE_ONLY=arcade just Dungeon 1,
// SMOKE_ONLY=lighthouse just Dungeon 6, SMOKE_ONLY=treehouse just Dungeon 5, SMOKE_ONLY=archive just Dungeon 4,
// SMOKE_ONLY=workshop just Dungeon 3
const only = process.env.SMOKE_ONLY;
if (only === 'touch') {
  await touchCheck();
} else if (only === 'a11y') {
  await a11yCheck();
} else if (only === 'avatar') {
  await avatarCheck();
} else if (only === 'foundry') {
  for (const [lang, tier] of [['en', 'E2'], ['fr', 'E3']]) await foundry(lang, tier);
} else if (only === 'arcade') {
  for (const [lang, tier] of [['en', 'E2'], ['fr', 'E3']]) await arcade(lang, tier);
} else if (only === 'lighthouse') {
  for (const [lang, tier] of [['en', 'E2'], ['fr', 'E3']]) await lighthouse(lang, tier);
} else if (only === 'treehouse') {
  for (const [lang, tier] of [['en', 'E2'], ['fr', 'E3']]) await treehouse(lang, tier);
} else if (only === 'archive') {
  for (const [lang, tier] of [['en', 'E2'], ['fr', 'E3']]) await archive(lang, tier);
} else if (only === 'workshop') {
  for (const [lang, tier] of [['en', 'E2'], ['fr', 'E3']]) await workshop(lang, tier);
} else if (only === 'village') {
  await run('en', 'E3');
  await run('fr', 'E2');
} else {
if (only !== 'dungeon') {
  await run('en', 'E3');
  await run('fr', 'E2');
  await touchCheck();
  await a11yCheck();
  await avatarCheck();
}
for (const [lang, tier] of (process.env.SMOKE_ONE ? [['en','E2']] : [['en', 'E2'], ['en', 'E3'], ['fr', 'E2'], ['fr', 'E3']])) await dungeon(lang, tier);
if (only !== 'dungeon') for (const [lang, tier] of [['en', 'E2'], ['fr', 'E3']]) await foundry(lang, tier);
if (only !== 'dungeon') for (const [lang, tier] of [['en', 'E3'], ['fr', 'E2']]) await arcade(lang, tier);
if (only !== 'dungeon') for (const [lang, tier] of [['en', 'E2'], ['fr', 'E3']]) await lighthouse(lang, tier);
if (only !== 'dungeon') for (const [lang, tier] of [['en', 'E3'], ['fr', 'E2']]) await treehouse(lang, tier);
if (only !== 'dungeon') for (const [lang, tier] of [['en', 'E2'], ['fr', 'E3']]) await archive(lang, tier);
if (only !== 'dungeon') for (const [lang, tier] of [['en', 'E3'], ['fr', 'E2']]) await workshop(lang, tier);
}
await browser.close();
server.close();
process.exit(failures ? 1 : 0);
