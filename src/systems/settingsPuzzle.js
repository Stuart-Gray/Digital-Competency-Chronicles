// The "settings" puzzle type: the Settings Glove (Dungeon 3, the Gadget Workshop).
// Sheet 3: a small device (a tablet or a laptop) and its quick settings. Each setting is a row of
// choices (sound, brightness, zoom, Wi-Fi, read aloud, captions...), and the device above them
// changes as soon as a choice is tapped: the screen gets brighter, the words get bigger, the
// speaker in the status bar is crossed out. The player sets the device for a need, then presses
// Apply.
//
// Apply checks the settings from the top, like the Message Builder (composePuzzle.js): every right
// setting locks in, and the hint of the first wrong one is shown (that choice is crossed out).
// A setting that does not matter for the need starts on a right choice, so changing it gives a
// hint about what that setting is really for. There is no score. Data: docs/content-schema.md
// ("settings").
//
// Like every card, this one is sized once when it opens (src/ui/cardFit.js): every row and every
// choice is drawn from the start, the screen has a fixed size (big words are clipped inside it),
// and every hint is reserved with api.reserve().

import * as layer from '../ui/textLayer.js';
import { t, ui } from './i18n.js';
import { iconStyle } from '../ui/art.js';

const el = layer.el;
const icon = (name, cls = 'icon') => (name ? el('span', { class: cls, 'aria-hidden': 'true', style: iconStyle(name) }) : null);

export { SETTING_KINDS } from './settingKinds.js';

/** The option a setting starts on: the one marked "start", or the first. */
export function startOption(control) {
  return control.options.find((o) => o.start) || control.options[0];
}

const valueOf = (o) => o.value || o.id;

export function renderSettings(p, api) {
  const now = {};           // control id -> the option it is on
  const locked = new Set(); // control ids that are right and locked in
  const rows = [];

  api.body.classList.add('settings');
  api.help(p.help ? t(p.help) : ui('puzzle.settings.help'));
  api.reserve('hint', p.controls.flatMap((c) => c.options.map((o) => t(o.hint))));

  // ----- the device: a status bar and a screen that follow the settings -----
  const battery = p.battery == null ? 100 : p.battery;
  const bat = el('span', { class: 'bat' + (battery <= 20 ? ' low' : ''), 'aria-label': ui('puzzle.settings.battery', { n: battery }) },
    icon('battery'), el('span', { class: 'pct', 'aria-hidden': 'true' }, `${battery}%`), el('span', { class: 'bolt', 'aria-hidden': 'true' }, '⚡'));
  const net = el('span', { class: 'net', 'aria-hidden': 'true' }, icon('wifi', 'icon on'), icon('nowifi', 'icon off'));
  const snd = el('span', { class: 'snd', 'aria-hidden': 'true' }, icon('speaker', 'icon on'), icon('mute', 'icon off'), el('span', { class: 'bars' }, el('i'), el('i'), el('i')));
  const extra = el('span', { class: 'extra', 'aria-hidden': 'true' }, icon('moon', 'icon focus'), icon('lock', 'icon locked'));
  const bar = el('div', { class: 'statusbar' }, extra, el('span', { class: 'gap' }), net, snd, bat);
  const words = el('p', { class: 'screen-words' }, t(p.screen) || '');
  const badges = el('div', { class: 'badges', 'aria-hidden': 'true' },
    el('span', { class: 'b-read' }, icon('speaker'), ui('puzzle.settings.reading')),
    el('span', { class: 'b-dict' }, icon('mic'), ui('puzzle.settings.listening')));
  const caption = el('div', { class: 'caption', 'aria-hidden': 'true' }, icon('cc'), el('span', {}, t(p.caption) || ui('puzzle.settings.captionSample')));
  const lockScreen = el('div', { class: 'lockscreen', 'aria-hidden': 'true' }, icon('lock'));
  const screen = el('div', { class: 'screen' }, words, badges, caption, lockScreen);
  const device = el('div', { class: 'device ' + (p.device === 'tablet' ? 'tablet' : 'laptop'), role: 'group', 'aria-label': ui('puzzle.settings.device') },
    bar, screen, p.device === 'tablet' ? null : el('div', { class: 'base', 'aria-hidden': 'true' }));

  // ----- the settings: one row each -----
  const panel = el('div', { class: 'quick', role: 'group', 'aria-label': ui('puzzle.settings.panel') });
  for (const c of p.controls) {
    const label = el('span', { class: 'set-label', id: `st-${c.id}` }, icon(c.icon), el('span', {}, t(c.label)));
    const chips = el('div', { class: 'chips', role: 'group', 'aria-labelledby': `st-${c.id}` });
    for (const o of c.options) {
      o._btn = el('button', {
        class: 'chip', 'data-control': c.id, 'data-option': o.id, 'aria-pressed': 'false',
        'data-correct': o.correct ? 'true' : null, 'data-start': o === startOption(c) ? 'true' : null,
        onclick: () => pick(c, o),
      }, icon(o.icon), el('span', {}, t(o.text)));
      chips.appendChild(o._btn);
    }
    const row = el('div', { class: 'set', 'data-control': c.id }, label, chips);
    rows.push({ c, row });
    panel.append(row);
    now[c.id] = startOption(c);
  }
  api.body.append(device, panel);

  const apply = el('button', { class: 'primary', 'data-test': 'settings-apply', onclick: () => check() }, icon('gear'), el('span', {}, p.applyLabel ? t(p.applyLabel) : ui('puzzle.settings.apply')));
  api.actions.appendChild(apply);
  show();

  /** Draws the device for the settings as they are now. */
  function show() {
    for (const c of p.controls) {
      const o = now[c.id];
      for (const x of c.options) x._btn.setAttribute('aria-pressed', String(x === o));
      if (c.kind) device.dataset[c.kind] = valueOf(o);
    }
  }

  function pick(c, o) {
    if (locked.has(c.id) || o._btn.disabled) return;
    now[c.id] = o;
    show();
    api.clearFeedback();
  }

  function check() {
    let wrong = null;
    for (const { c, row } of rows) {
      if (locked.has(c.id)) continue;
      const o = now[c.id];
      if (o.correct) {
        locked.add(c.id);
        row.classList.add('ok');
        for (const x of c.options) { x._btn.disabled = true; if (x === o) x._btn.classList.add('ok'); }
      } else if (!wrong) {
        wrong = { c, o, row };
      }
    }
    if (!wrong) {
      device.classList.add('done');
      apply.remove();
      api.help('');
      api.solved();
      return;
    }
    // The wrong choice is crossed out; it stays shown until another choice is tapped.
    wrong.o._btn.classList.add('tried');
    wrong.o._btn.disabled = true;
    api.hint(t(wrong.o.hint));
    setTimeout(() => { const b = wrong.row.querySelector('button:not([disabled])'); if (b) b.focus(); }, 20);
  }
}
