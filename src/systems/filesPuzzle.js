// The "files" puzzle type: the Search Lens (Dungeon 4, the Great Archive).
// Sheet 4, element 4a: save a file with a meaningful name, organize files in folders, and find
// documents with the search bar or the folder tree. The card is a small file window: a folder
// tree on the left and the open folder's contents on the right (or, in search mode, a search bar
// and its results). Three modes:
//
//   find    open folders in the tree and tap the file that was asked for
//   search  tap a word to search with, then tap the right file in the results
//   save    choose a meaningful name for a new file and the folder it goes in, then press Save
//
// There is no score: a wrong file, word, name or folder shows a hint, and the player tries again.
// Opening folders is never a mistake (exploring is how you learn a folder tree), so it gives no
// hint. The data is in docs/content-schema.md ("files").
//
// Like every card, this one is sized once when it opens (src/ui/cardFit.js): every folder's
// contents (or every search's results) is built from the start and stacked in one grid cell, so
// the card is as tall as the fullest one; only the open one is shown. Every hint is reserved with
// api.reserve().

import * as layer from '../ui/textLayer.js';
import { t, ui } from './i18n.js';
import { iconStyle } from '../ui/art.js';

const el = layer.el;
const icon = (name) => (name ? el('span', { class: 'icon', 'aria-hidden': 'true', style: iconStyle(name) }) : null);
const ROOT = '';

function shuffle(list) {
  const a = list.slice();
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

export function renderFiles(p, api) {
  const mode = p.mode || 'find';
  const folders = p.folders || [];
  const files = p.files || [];
  const byId = Object.fromEntries(folders.map((f) => [f.id, f]));
  const parentOf = (f) => (f.parent && byId[f.parent] ? f.parent : ROOT);
  const kids = (id) => folders.filter((f) => parentOf(f) === id);
  const filesIn = (id) => files.filter((f) => ((f.in && byId[f.in]) ? f.in : ROOT) === id);
  const driveName = p.drive ? t(p.drive) : ui('puzzle.files.drive');
  const nameOf = (id) => (id === ROOT ? driveName : t(byId[id].name));
  const pathOf = (id) => {
    const out = [];
    for (let at = id; at !== ROOT; at = parentOf(byId[at])) out.unshift(nameOf(at));
    return [driveName, ...out].join(' › ');
  };
  const depthOf = (id) => { let n = 0; for (let at = id; at !== ROOT; at = parentOf(byId[at])) n++; return n; };

  api.body.classList.add('files', 'files-' + mode);
  api.help(p.help ? t(p.help) : ui('puzzle.files.help.' + mode));
  api.reserve('hint', t(p.hint), t(p.folderHint), files.map((f) => t(f.hint)), folders.map((f) => t(f.hint)),
    (p.search || []).map((w) => t(w.hint)), (p.names || []).map((n) => t(n.hint)));
  api.reserve('note', ui('puzzle.files.pickBoth'));

  const win = el('div', { class: 'fwin', role: 'group', 'aria-label': driveName });
  // The title bar names the drive; with a folder tree the tree's first line already does.
  if (mode === 'search') win.appendChild(el('p', { class: 'fbar' }, icon(p.cloud ? 'cloud' : 'folder'), el('span', {}, driveName)));
  const main = el('div', { class: 'fmain' });
  const panes = el('div', { class: 'fpanes', 'aria-live': 'polite' });
  const paneOf = {};
  let current = null;

  /** Shows one pane (a folder's contents, or one search's results). */
  function show(key, say) {
    current = key;
    for (const [k, pane] of Object.entries(paneOf)) pane.classList.toggle('now', k === key);
    if (tree) for (const b of tree.querySelectorAll('[data-folder]')) b.setAttribute('aria-pressed', String(b.dataset.folder === key));
    if (say) layer.announce(say);
  }

  const fileButton = (f, where) => {
    const b = el('button', {
      class: 'fitem file', 'data-file': f.id, 'data-correct': f.id === p.target ? 'true' : null,
      onclick: () => openFile(f, b),
    }, icon(f.icon || 'file'), el('span', { class: 'fname' }, t(f.name)), where ? el('span', { class: 'fwhere' }, where) : null);
    return b;
  };

  // ---- the folder tree (find and save) ----
  let tree = null;
  if (mode !== 'search') {
    tree = el('ul', { class: 'ftree', role: 'group', 'aria-label': ui('puzzle.files.folders') });
    const add = (id) => {
      const depth = depthOf(id);
      tree.appendChild(el('li', { style: { paddingLeft: `calc(var(--u) * ${depth * 3})` } },
        el('button', { class: 'fnode', 'data-folder': id, 'aria-pressed': 'false', onclick: () => pickFolder(id) },
          icon(id === ROOT ? (p.cloud ? 'cloud' : 'folder') : (byId[id].icon || 'folder')), el('span', {}, nameOf(id)))));
      for (const k of kids(id)) add(k.id);
    };
    add(ROOT);
  }

  // ---- what each folder holds ----
  const ghosts = [];
  if (mode !== 'search') {
    for (const id of [ROOT, ...folders.map((f) => f.id)]) {
      const list = el('ul', { class: 'flist' });
      for (const k of kids(id)) {
        list.appendChild(el('li', {}, el('button', { class: 'fitem folder', 'data-open': k.id, onclick: () => pickFolder(k.id) },
          icon(k.icon || 'folder'), el('span', { class: 'fname' }, t(k.name)))));
      }
      for (const f of filesIn(id)) {
        list.appendChild(el('li', {}, mode === 'find' ? fileButton(f)
          : el('span', { class: 'fitem file still' }, icon(f.icon || 'file'), el('span', { class: 'fname' }, t(f.name)))));
      }
      if (mode === 'save') {
        // The new file, waiting to be saved here: every name is built (only the chosen one shows),
        // so the row is as wide as the longest name from the start.
        const names = el('span', { class: 'fname names' },
          el('span', { class: 'none' }, ui('puzzle.files.noName')),
          (p.names || []).map((n) => el('span', { 'data-ghost': n.id }, t(n.text))));
        const ghost = el('li', { class: 'fnew' }, el('span', { class: 'fitem file' }, icon((p.save || {}).icon || 'file'), names));
        ghosts.push(ghost);
        list.appendChild(ghost);
      }
      if (!list.children.length) list.appendChild(el('li', { class: 'fempty' }, ui('puzzle.files.empty')));
      paneOf[id] = el('div', { class: 'fpane', 'data-pane': id }, el('p', { class: 'fpath' }, pathOf(id)), list);
      panes.appendChild(paneOf[id]);
    }
  }

  // ---- the search bar and its results (search) ----
  let box = null;
  if (mode === 'search') {
    box = el('span', { class: 'fbox' }, ui('puzzle.files.searchHere'));
    const words = el('div', { class: 'fwords', role: 'group', 'aria-label': ui('puzzle.files.words') });
    for (const w of p.shuffle === false ? p.search : shuffle(p.search)) {
      w._btn = el('button', { class: 'chip', 'data-word': w.id, 'aria-pressed': 'false', onclick: () => searchFor(w) }, el('span', {}, t(w.text)));
      words.appendChild(w._btn);
    }
    win.appendChild(el('div', { class: 'fsearch' }, el('span', { class: 'fquery' }, icon('search'), box), words));
    paneOf[ROOT] = el('div', { class: 'fpane', 'data-pane': ROOT }, el('p', { class: 'fempty' }, ui('puzzle.files.searchFirst')));
    panes.appendChild(paneOf[ROOT]);
    for (const w of p.search) {
      const list = el('ul', { class: 'flist' });
      for (const id of w.results || []) {
        const f = files.find((x) => x.id === id);
        if (f) list.appendChild(el('li', {}, fileButton(f, ui('puzzle.files.inFolder', { folder: nameOf(f.in && byId[f.in] ? f.in : ROOT) }))));
      }
      if (!list.children.length) list.appendChild(el('li', { class: 'fempty' }, ui('puzzle.files.noResults')));
      const count = ui('puzzle.files.results', { n: (w.results || []).length });
      paneOf['w:' + w.id] = el('div', { class: 'fpane', 'data-pane': 'w:' + w.id }, el('p', { class: 'fpath' }, count), list);
      panes.appendChild(paneOf['w:' + w.id]);
    }
  }

  if (tree) main.append(tree);
  main.append(panes);
  win.appendChild(main);

  // ---- the name to save under (save) ----
  let pickedName = null;
  let nameLocked = false;
  if (mode === 'save') {
    const what = p.save || {};
    const chips = el('div', { class: 'chips', role: 'group', 'aria-labelledby': 'fs-name' });
    for (const n of p.shuffle === false ? p.names : shuffle(p.names)) {
      n._btn = el('button', { class: 'chip', 'data-name': n.id, 'aria-pressed': 'false', 'data-correct': n.correct ? 'true' : null, onclick: () => pickName(n) }, el('span', {}, t(n.text)));
      chips.appendChild(n._btn);
    }
    if (what.text) api.body.append(el('p', { class: 'fsave' }, icon(what.icon || 'file'), el('span', {}, t(what.text))));
    api.body.append(el('div', { class: 'fnames' }, el('span', { class: 'part-label', id: 'fs-name' }, ui('puzzle.files.name')), chips));
    const save = el('button', { class: 'primary', 'data-test': 'files-save', onclick: () => trySave() }, ui('puzzle.files.save'));
    api.actions.appendChild(save);
  }
  api.body.appendChild(win);
  show(ROOT);

  // ---- what the player does ----
  function pickFolder(id) {
    if (mode === 'save' && card().classList.contains('solved')) return;
    const n = filesIn(id).length + kids(id).length;
    show(id, ui('puzzle.files.opened', { folder: nameOf(id), n }));
    if (mode === 'save') api.clearFeedback();
    setTimeout(() => { const b = paneOf[id].querySelector('button:not([disabled])'); if (b && mode === 'find') b.focus(); }, 20);
  }

  function openFile(f, b) {
    if (f.id === p.target) {
      b.classList.add('ok');
      api.help('');
      api.solved();
      return;
    }
    b.classList.add('tried');
    b.disabled = true;
    api.hint(t(f.hint || p.hint));
  }

  function searchFor(w) {
    for (const x of p.search) x._btn.setAttribute('aria-pressed', String(x === w));
    box.textContent = t(w.text);
    box.classList.add('typed');
    show('w:' + w.id, ui('puzzle.files.results', { n: (w.results || []).length }));
    if (w.hint) {
      w._btn.classList.add('tried');
      api.hint(t(w.hint));
    } else {
      api.clearFeedback();
      setTimeout(() => { const b = paneOf['w:' + w.id].querySelector('button:not([disabled])'); if (b) b.focus(); }, 20);
    }
  }

  function pickName(n) {
    if (nameLocked) return;
    pickedName = pickedName === n ? null : n;
    for (const x of p.names) x._btn.setAttribute('aria-pressed', String(x === pickedName));
    for (const g of ghosts) {
      g.classList.toggle('named', !!pickedName);
      for (const s of g.querySelectorAll('[data-ghost]')) s.classList.toggle('on', !!pickedName && s.dataset.ghost === pickedName.id);
    }
    api.clearFeedback();
  }

  function trySave() {
    if (!pickedName || current === ROOT && !p.saveAtTop) {
      api.note(ui('puzzle.files.pickBoth'));
      return;
    }
    if (!pickedName.correct) {
      const n = pickedName;
      n._btn.classList.add('tried');
      n._btn.disabled = true;
      pickName(n); // takes it back
      api.hint(t(n.hint));
      return;
    }
    nameLocked = true;
    for (const x of p.names) { x._btn.disabled = true; if (x === pickedName) x._btn.classList.add('ok'); }
    if (current !== p.target) {
      const f = byId[current];
      api.hint(t((f && f.hint) || p.folderHint));
      return;
    }
    paneOf[current].querySelector('.fnew').classList.add('saved');
    api.help('');
    api.solved();
  }

  function card() { return api.card; }
}
