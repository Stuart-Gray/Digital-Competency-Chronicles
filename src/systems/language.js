// Language check: how each cycle's text reads. Pure JavaScript (no browser or Phaser code),
// used by the content checker (src/systems/validate.js) and by the report (tools/language.mjs).
//
// Every line a player reads in an area file (hub.json, areaN.json) is sorted by who sees it:
// Cycle 2 only ("tiers": ["E2"]), Cycle 3 only (["E3"]) or both (no "tiers").
// Then each group is measured in English and in French.
//
// The targets are the "cycle language standard" (docs/cycle-language.md). Reading-level formulas are
// rough on short game lines, so the checker only warns; a good line never has to change to please it.

export const LANGUAGE_TARGETS = {
  E2: {
    label: 'Cycle 2',
    // Longest sentence, in words. French needs a few more words than English for the same idea.
    maxWords: { en: 14, fr: 16 },
    // Average words per sentence over the whole area.
    avgWords: { en: [5, 9], fr: [5, 10] },
    // English reading grade (Flesch-Kincaid) and French difficulty (LIX), over the whole area.
    grade: [1.5, 3.5],
    lix: [20, 33],
  },
  E3: {
    label: 'Cycle 3',
    maxWords: { en: 22, fr: 26 },
    avgWords: { en: [9, 13], fr: [9.5, 15] },
    grade: [3.5, 5.5],
    lix: [33, 42],
  },
};

// Words a Cycle 2 player may not know yet. In a Cycle 2 line they need a picture or a short meaning
// nearby the first time (for example "an app, a program on the tablet"). The report lists where they
// appear so a writer can check; the checker does not warn about them.
export const NEEDS_A_MEANING = {
  en: ['algorithm', 'geolocation', 'location services', 'phishing', 'scam', 'consent', 'recipient', 'notification',
    'version history', 'licence', 'license', 'copyright', 'creative commons', 'public domain', 'browser', 'download',
    'upload', 'cloud', 'password manager', 'privacy settings', 'permission', 'artificial intelligence', 'generative',
    'data', 'streaming', 'e-waste', 'netiquette', 'attachment', 'cyberbullying', 'reputation', 'debug', 'loop'],
  fr: ['algorithme', 'géolocalisation', 'localisation', 'hameçonnage', 'arnaque', 'consentement', 'destinataire',
    'notification', 'historique des versions', 'licence', 'droit d’auteur', 'creative commons', 'domaine public',
    'navigateur', 'télécharger', 'téléverser', 'nuage', 'infonuagique', 'paramètres de confidentialité', 'permission',
    'intelligence artificielle', 'générative', 'données', 'diffusion en continu', 'déchets électroniques',
    'nétiquette', 'pièce jointe', 'cyberintimidation', 'réputation', 'déboguer', 'boucle'],
};

// Keys that hold text a player never reads in the game (teacher notes, Ministry wording, file notes).
const SKIP_KEYS = new Set(['about', 'application', 'teacher', 'teacherNote', 'lookFors', 'prompts', 'notes', 'pictureAlt']);

// Texts shorter than this many words are labels or names, not sentences.
export const LABEL_WORDS = 4;

const isText = (v) => v && typeof v === 'object' && !Array.isArray(v) && typeof v.en === 'string' && typeof v.fr === 'string';

/** True for the content files that hold player text by cycle: the village and the dungeons. */
export function isAreaFile(name, data) {
  return !!data && typeof data === 'object' && (name === 'hub' || /^area\d+$/.test(name));
}

/**
 * Every player-facing {en, fr} text in a file, with the cycle that sees it.
 * @returns {{tier: 'E2'|'E3'|'both', where: string, en: string, fr: string}[]}
 */
export function collectTexts(data, name = '') {
  const out = [];
  const walk = (node, tier, path) => {
    if (Array.isArray(node)) { node.forEach((v, i) => walk(v, tier, `${path}[${i}]`)); return; }
    if (!node || typeof node !== 'object') return;
    if (isText(node)) { out.push({ tier, where: path, en: node.en, fr: node.fr }); return; }
    let t = tier;
    if (Array.isArray(node.tiers)) {
      const e2 = node.tiers.includes('E2');
      const e3 = node.tiers.includes('E3');
      t = e2 && e3 ? tier : e2 ? 'E2' : e3 ? 'E3' : 'other';
    }
    if (t === 'other') return;
    for (const [k, v] of Object.entries(node)) {
      if (SKIP_KEYS.has(k)) continue;
      const id = node.id ? `${path}(${node.id})` : path;
      walk(v, t, id ? `${id}.${k}` : k);
    }
  };
  walk(data, 'both', name);
  return out;
}

/** Splits one text into sentences. Placeholders like {name} count as one word. */
export function sentences(text) {
  const clean = String(text).replace(/\{[^}]*\}/g, 'Sam').replace(/\b(e\.g|i\.e|ex|St|Dr|Mr|Mrs|Ms)\./gi, '$1');
  return clean
    .split(/(?<=[.!?…])["»”’)]*\s+|\n+/)
    .map((s) => s.trim())
    .filter((s) => /[\p{L}\d]/u.test(s));
}

export function words(sentence) {
  return sentence.match(/[\p{L}\d]+(?:[’'-][\p{L}\d]+)*/gu) || [];
}

/** English syllables, by a simple rule of thumb (good enough for averages). */
export function syllables(word) {
  let w = word.toLowerCase().replace(/[^a-z]/g, '');
  if (!w) return 0;
  if (w.length <= 3) return 1;
  w = w.replace(/(?:[^laeiouy]es|ed|[^laeiouy]e)$/, '').replace(/^y/, '');
  const groups = w.match(/[aeiouy]{1,2}/g);
  return Math.max(1, groups ? groups.length : 1);
}

/**
 * Measures a list of texts in one language.
 * @returns {{texts:number, sentences:number, words:number, avgWords:number, grade:number|null, lix:number, longest:number}}
 */
export function measure(texts, lang) {
  let nS = 0, nW = 0, nLong = 0, nSyl = 0, longest = 0;
  for (const t of texts) {
    // Labels and names (a box title, "Keep private") are not sentences: leave them out of the averages.
    if (words(t).length < LABEL_WORDS) continue;
    for (const s of sentences(t)) {
      const ws = words(s);
      if (!ws.length) continue;
      nS++; nW += ws.length; longest = Math.max(longest, ws.length);
      for (const w of ws) {
        if (w.length > 6) nLong++;
        if (lang === 'en') nSyl += syllables(w);
      }
    }
  }
  if (!nW) return { texts: texts.length, sentences: 0, words: 0, avgWords: 0, grade: null, lix: 0, longest: 0 };
  const avg = nW / nS;
  const round = (x) => Math.round(x * 10) / 10;
  return {
    texts: texts.length,
    sentences: nS,
    words: nW,
    avgWords: round(avg),
    grade: lang === 'en' ? round(0.39 * avg + 11.8 * (nSyl / nW) - 15.59) : null,
    lix: round(avg + (100 * nLong) / nW),
    longest,
  };
}

/** Measures one area file: for each of E2, E3 and both, in each language. */
export function measureArea(data, name) {
  const all = collectTexts(data, name);
  const res = {};
  for (const tier of ['E2', 'E3', 'both']) {
    const list = all.filter((x) => x.tier === tier);
    res[tier] = { en: measure(list.map((x) => x.en), 'en'), fr: measure(list.map((x) => x.fr), 'fr') };
  }
  return { texts: all, stats: res };
}

/** Sentences longer than the cycle's limit. */
export function longSentences(texts, tier) {
  const out = [];
  const max = LANGUAGE_TARGETS[tier].maxWords;
  for (const x of texts.filter((t) => t.tier === tier)) {
    for (const lang of ['en', 'fr']) {
      for (const s of sentences(x[lang])) {
        const n = words(s).length;
        if (n > max[lang]) out.push({ where: x.where, lang, words: n, sentence: s });
      }
    }
  }
  return out;
}

/** Cycle 2 lines that use a word from NEEDS_A_MEANING. */
export function wordsToExplain(texts) {
  const out = [];
  for (const x of texts.filter((t) => t.tier === 'E2')) {
    for (const lang of ['en', 'fr']) {
      const low = x[lang].toLowerCase();
      for (const w of NEEDS_A_MEANING[lang]) {
        if (new RegExp(`(^|[^\\p{L}])${w}`, 'u').test(low)) out.push({ where: x.where, lang, word: w, text: x[lang] });
      }
    }
  }
  return out;
}

/**
 * Advice for the content checker: Cycle 2 sentences that are too long, and an area whose Cycle 2 or
 * Cycle 3 text as a whole reads outside its target. Pushes plain-English warnings.
 */
export function checkLanguage(files, warnings) {
  for (const [name, data] of Object.entries(files)) {
    if (!isAreaFile(name, data)) continue;
    const { texts, stats } = measureArea(data, name);
    for (const l of longSentences(texts, 'E2')) {
      warnings.push(`${l.where}: Cycle 2 sentence (${l.lang}) has ${l.words} words, more than ${LANGUAGE_TARGETS.E2.maxWords[l.lang]}: "${l.sentence}"`);
    }
    for (const tier of ['E2', 'E3']) {
      const T = LANGUAGE_TARGETS[tier];
      const en = stats[tier].en;
      const fr = stats[tier].fr;
      if (en.sentences < 20) continue; // too little text to judge
      const out = (v, [lo, hi]) => v < lo || v > hi;
      const notes = [];
      if (out(en.avgWords, T.avgWords.en)) notes.push(`English sentences average ${en.avgWords} words (target ${T.avgWords.en.join(' to ')})`);
      if (out(en.grade, T.grade)) notes.push(`English reads at about Grade ${en.grade} (target ${T.grade.join(' to ')})`);
      if (out(fr.avgWords, T.avgWords.fr)) notes.push(`French sentences average ${fr.avgWords} words (target ${T.avgWords.fr.join(' to ')})`);
      if (out(fr.lix, T.lix)) notes.push(`French LIX is ${fr.lix} (target ${T.lix.join(' to ')})`);
      if (notes.length) warnings.push(`${name}: ${T.label} text is outside the language standard: ${notes.join('; ')}. See "node tools/language.mjs"`);
    }
  }
}
