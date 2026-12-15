// The "cocreate" puzzle type: the Team Quill (Dungeon 5, the Treehouse Studio).
// Sheet 5: use a digital tool to interact and co-create. The player works with NPC teammates in a
// shared space (a story, a concept map, a video plan). Turn by turn, a teammate does something
// (adds a piece, rushes, talks over someone, forgets to share their part) and the player chooses
// how to answer: add a piece, comment, suggest a change, share the work. The right answer makes the
// team adapt: new pieces appear in the shared space and the teammate replies. A wrong answer shows
// a hint and is crossed out; there is no score. The data is in docs/content-schema.md ("cocreate").
//
// Like every card, this one is sized once when it opens (src/ui/cardFit.js): every turn is built
// from the start, stacked in one place (only the current one is shown), every piece of the shared
// space is drawn (the ones still to come carry the class "later"), and every hint and reply is
// reserved with api.reserve().

import * as layer from '../ui/textLayer.js';
import { t, ui } from './i18n.js';
import { iconStyle } from '../ui/art.js';
import * as content from './content.js';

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

/** A teammate's name: "you" is the player; anyone else is a person from a content file's npcs. */
function nameOf(id) {
  if (id === 'you') return ui('puzzle.cocreate.you');
  for (const file of Object.values(content.all() || {})) {
    const n = file && file.npcs && file.npcs[id];
    if (n && n.name) return t(n.name);
  }
  return id;
}

/** "Pia: ..." in English, "Pia : ..." in French (the punctuation lives in ui.json). */
const says = (id, words) => ui('puzzle.cocreate.says', { name: nameOf(id), words });

export function renderCocreate(p, api) {
  const team = p.team || [];
  const colour = (id) => (id === 'you' ? 'you' : 'c' + Math.max(0, team.indexOf(id)) % 4);
  const tag = (id) => el('span', { class: `who ${colour(id)}` }, nameOf(id));

  api.body.classList.add('cocreate');
  api.help(p.help ? t(p.help) : ui('puzzle.cocreate.help'));
  api.reserve('hint', p.turns.flatMap((turn) => turn.options.map((o) => t(o.hint))));
  api.reserve('note', p.turns.map((turn) => (turn.reply ? says(turn.who, t(turn.reply)) : '')));

  // ---- the shared space: a story, a concept map or a video plan ----
  const list = el('ol', { class: 'pieces', 'aria-live': 'polite' });
  const pieces = p.pieces.map((pc) => {
    const li = el('li', { class: `piece ${pc.kind || 'text'} ${colour(pc.by)}`, 'data-piece': pc.id },
      pc.kind === 'comment' ? icon('comment') : null, tag(pc.by), el('span', { class: 'words' }, t(pc.text)));
    if ((pc.show || 'start') !== 'start') li.classList.add('later');
    list.appendChild(li);
    return { pc, li };
  });
  const space = el('div', { class: `space ${p.look || 'story'}`, role: 'group', 'aria-label': ui('puzzle.cocreate.space') },
    el('p', { class: 'space-title' }, icon(p.icon || 'file'), el('span', {}, t(p.project)),
      el('span', { class: 'team' }, ...[...team, 'you'].map((id) => el('span', { class: `dot ${colour(id)}`, title: nameOf(id), 'aria-hidden': 'true' })))),
    list);

  // ---- the turns: all built now, stacked in one place, one shown at a time ----
  const stack = el('div', { class: 'turns' });
  const turns = p.turns.map((turn, i) => {
    const options = el('div', { class: 'options', role: 'group' });
    for (const o of p.shuffle === false ? turn.options : shuffle(turn.options)) {
      const b = el('button', {
        'data-option': o.id, 'data-correct': o.correct ? 'true' : null,
        onclick: () => choose(i, o, b),
      }, icon(o.icon), el('span', {}, t(o.text)));
      options.appendChild(b);
    }
    const box = el('div', { class: 'turn', 'data-turn': String(i + 1) },
      el('p', { class: 'count' }, ui('puzzle.cocreate.turn', { n: i + 1, of: p.turns.length })),
      el('p', { class: 'move' }, tag(turn.who), el('span', {}, t(turn.move))),
      options);
    stack.appendChild(box);
    return { turn, box, options };
  });
  api.body.append(space, stack);

  const next = el('button', { class: 'primary', 'data-test': 'cocreate-next', hidden: true, onclick: () => start(current + 1) }, ui('puzzle.cocreate.next'));
  api.actions.appendChild(next);

  let current = -1;

  /** What happens to the shared space at a moment ("move2" = turn 2 begins, "done2" = it is solved). */
  function happen(moment) {
    for (const { pc, li } of pieces) {
      if (pc.show === moment) { li.classList.remove('later'); li.classList.add('new'); }
      if (pc.erase === moment) li.classList.add('erased');
      if (pc.restore === moment) li.classList.remove('erased');
      if (pc.hide === moment) li.classList.add('gone');
    }
  }

  function start(i) {
    current = i;
    next.hidden = true;
    api.clearFeedback();
    for (const { li } of pieces) li.classList.remove('new');
    turns.forEach((tn, j) => {
      tn.box.classList.toggle('now', j === i);
      if (j === i) { tn.box.removeAttribute('aria-hidden'); tn.box.inert = false; } else { tn.box.setAttribute('aria-hidden', 'true'); tn.box.inert = true; }
    });
    happen(`move${i + 1}`);
    const tn = turns[i];
    layer.announce(says(tn.turn.who, t(tn.turn.move)));
    if (i > 0) setTimeout(() => { const b = tn.options.querySelector('button:not([disabled])'); if (b) b.focus(); }, 30);
  }

  function choose(i, o, b) {
    if (i !== current) return;
    const tn = turns[i];
    if (!o.correct) {
      b.classList.add('tried');
      b.disabled = true;
      api.hint(t(o.hint));
      return;
    }
    b.classList.add('ok');
    for (const x of tn.options.querySelectorAll('button')) x.disabled = true;
    tn.box.classList.add('done');
    happen(`done${i + 1}`);
    if (i === turns.length - 1) {
      api.help('');
      api.solved();
      return;
    }
    if (tn.turn.reply) api.note(says(tn.turn.who, t(tn.turn.reply)));
    else api.clearFeedback();
    next.hidden = false;
    setTimeout(() => next.focus(), 30);
  }

  start(0);
}
