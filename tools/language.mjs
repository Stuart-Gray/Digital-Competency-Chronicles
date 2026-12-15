// Language report: how the Cycle 2 and Cycle 3 text reads, area by area, in English and French.
//
//   node tools/language.mjs                 summary table for every area file
//   node tools/language.mjs area2           one area, with every long sentence and word to explain
//   node tools/language.mjs --all           every area, with the details
//
// Targets: docs/cycle-language.md (the numbers live in src/systems/language.js).
import { readFileSync, readdirSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  LANGUAGE_TARGETS, isAreaFile, measureArea, longSentences, wordsToExplain,
} from '../src/systems/language.js';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const dir = join(root, 'content');
const args = process.argv.slice(2);
const all = args.includes('--all');
const only = args.filter((a) => !a.startsWith('--'));

const names = readdirSync(dir).filter((n) => n.endsWith('.json')).map((n) => n.replace(/\.json$/, '')).sort();
const areas = names
  .map((name) => ({ name, data: JSON.parse(readFileSync(join(dir, name + '.json'), 'utf8')) }))
  .filter(({ name, data }) => isAreaFile(name, data) && (!only.length || only.includes(name)));

const TIER_NAMES = { E2: 'Cycle 2 only', E3: 'Cycle 3 only', both: 'Both cycles' };
const inRange = (v, r) => (r ? (v >= r[0] && v <= r[1] ? '' : ' !') : '');

console.log('# Language report\n');
console.log('Reading grade = English Flesch-Kincaid grade. LIX = French difficulty (about 25 easy, 40 harder).');
console.log('"!" = outside the target in docs/cycle-language.md.\n');
console.log('| Area | Who sees it | Lines | EN words per sentence | EN reading grade | EN longest | FR words per sentence | FR LIX | FR longest |');
console.log('| --- | --- | --- | --- | --- | --- | --- | --- | --- |');
const details = [];
for (const { name, data } of areas) {
  const { texts, stats } = measureArea(data, name);
  for (const tier of ['E2', 'E3', 'both']) {
    const T = LANGUAGE_TARGETS[tier];
    const en = stats[tier].en;
    const fr = stats[tier].fr;
    if (!en.sentences) continue;
    console.log(`| ${name} | ${TIER_NAMES[tier]} | ${en.texts} | ${en.avgWords}${inRange(en.avgWords, T && T.avgWords.en)} | ${en.grade}${inRange(en.grade, T && T.grade)} | ${en.longest}${T && en.longest > T.maxWords.en ? ' !' : ''} | ${fr.avgWords}${inRange(fr.avgWords, T && T.avgWords.fr)} | ${fr.lix}${inRange(fr.lix, T && T.lix)} | ${fr.longest}${T && fr.longest > T.maxWords.fr ? ' !' : ''} |`);
  }
  details.push({ name, texts });
}

if (all || only.length) {
  for (const { name, texts } of details) {
    const long = longSentences(texts, 'E2');
    const long3 = longSentences(texts, 'E3');
    const explain = wordsToExplain(texts);
    console.log(`\n## ${name}\n`);
    console.log(`### Cycle 2 sentences over ${LANGUAGE_TARGETS.E2.maxWords.en} words (EN) or ${LANGUAGE_TARGETS.E2.maxWords.fr} words (FR): ${long.length}\n`);
    for (const l of long) console.log(`- ${l.where} (${l.lang}, ${l.words} words): ${l.sentence}`);
    console.log(`\n### Cycle 3 sentences over ${LANGUAGE_TARGETS.E3.maxWords.en} words (EN) or ${LANGUAGE_TARGETS.E3.maxWords.fr} words (FR): ${long3.length}\n`);
    for (const l of long3) console.log(`- ${l.where} (${l.lang}, ${l.words} words): ${l.sentence}`);
    console.log(`\n### Cycle 2 lines with a word that may need a meaning: ${explain.length}\n`);
    for (const x of explain) console.log(`- ${x.where} (${x.lang}, "${x.word}"): ${x.text}`);
  }
}
