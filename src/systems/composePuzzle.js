// The "compose" puzzle type: the Message Builder (Dungeon 6, the Lighthouse Post).
// Sheet 6: build a message from its parts (who it goes to, the subject, a greeting, the words,
// an emoji, a picture or an attachment), then send it. Each part is a row of choices; a part can
// also be fixed text that is already written.
//
// Pressing Send checks the parts from the top: every right part locks in, and the hint of the
// first wrong part is shown (that choice is crossed out). There is no score: the player changes
// the wrong part and sends again. The data is in docs/content-schema.md ("compose").
//
// Like every card, this one is sized once when it opens (src/ui/cardFit.js): every row and every
// choice is drawn from the start, and every hint is reserved with api.reserve().

import * as layer from '../ui/textLayer.js';
import { t, ui } from './i18n.js';
import { iconStyle } from '../ui/art.js';

const el = layer.el;
const icon = (name) => (name ? el('span', { class: 'icon', 'aria-hidden': 'true', style: iconStyle(name) }) : null);

function shuffle(list) {
  const a = list.slice();
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

export function renderCompose(p, api) {
  const picks = {};       // part id -> the option picked
  const locked = new Set(); // part ids that are right and locked in
  const rows = [];

  api.body.classList.add('compose');
  api.help(p.help ? t(p.help) : ui('puzzle.compose.help'));
  api.reserve('hint', p.parts.flatMap((part) => (part.options || []).map((o) => t(o.hint))));
  api.reserve('note', ui('puzzle.compose.pickAll'));

  const msg = el('div', { class: 'msg', role: 'group', 'aria-label': ui('puzzle.compose.message') });
  for (const part of p.parts) {
    const label = el('span', { class: 'part-label', id: `cp-${part.id}` }, icon(part.icon), el('span', {}, t(part.label)));
    if (!part.options) {
      // Already written: shown as it is.
      msg.append(el('div', { class: 'part fixed', 'data-part': part.id }, label, el('span', { class: 'fixed-text' }, t(part.text))));
      continue;
    }
    const chips = el('div', { class: 'chips', role: 'group', 'aria-labelledby': `cp-${part.id}` });
    const options = p.shuffle === false || part.shuffle === false ? part.options : shuffle(part.options);
    for (const o of options) {
      o._btn = el('button', {
        class: 'chip', 'data-part': part.id, 'data-option': o.id, 'aria-pressed': 'false',
        'data-correct': o.correct ? 'true' : null,
        onclick: () => pick(part, o),
      }, icon(o.icon), el('span', {}, t(o.text)));
      chips.appendChild(o._btn);
    }
    const row = el('div', { class: 'part', 'data-part': part.id }, label, chips);
    rows.push({ part, row });
    msg.append(row);
  }
  api.body.appendChild(msg);

  const send = el('button', { class: 'primary', 'data-test': 'compose-send', onclick: () => check() }, icon('send'), el('span', {}, p.sendLabel ? t(p.sendLabel) : ui('puzzle.compose.send')));
  api.actions.appendChild(send);

  function pick(part, o) {
    if (locked.has(part.id)) return;
    picks[part.id] = picks[part.id] === o ? null : o;
    for (const x of part.options) x._btn.setAttribute('aria-pressed', String(x === picks[part.id]));
    api.clearFeedback();
  }

  function check() {
    const open = rows.filter(({ part }) => !locked.has(part.id));
    if (open.some(({ part }) => !picks[part.id])) {
      api.note(ui('puzzle.compose.pickAll'));
      const first = open.find(({ part }) => !picks[part.id]);
      setTimeout(() => { const b = first.row.querySelector('button:not([disabled])'); if (b) b.focus(); }, 20);
      return;
    }
    let wrong = null;
    for (const { part, row } of open) {
      const o = picks[part.id];
      if (o.correct) {
        locked.add(part.id);
        row.classList.add('ok');
        for (const x of part.options) { x._btn.disabled = true; if (x === o) x._btn.classList.add('ok'); }
      } else {
        picks[part.id] = null;
        o._btn.setAttribute('aria-pressed', 'false');
        if (!wrong) {
          wrong = { part, o };
          o._btn.classList.add('tried');
          o._btn.disabled = true;
        }
      }
    }
    if (!wrong) {
      msg.classList.add('sent');
      send.remove();
      api.help('');
      api.solved();
      return;
    }
    api.hint(t(wrong.o.hint));
    setTimeout(() => { const b = rows.find((r) => r.part === wrong.part).row.querySelector('button:not([disabled])'); if (b) b.focus(); }, 20);
  }
}
