# Cycle language standard

Cycle 2 and Cycle 3 players should feel they are reading a game written for them. This standard gives each
cycle its own voice, with numbers the content checker can measure. It applies to every line a player reads
in `content/hub.json` and `content/areaN.json`: dialogue, puzzles, hints, feedback and Thinking time.

Status: **agreed with Stuart, 14 December 2026.** Cycle 2 (Grades 3 and 4) is written at about a Grade 2 reading
level and Cycle 3 (Grades 5 and 6) at about a Grade 4.5 reading level, so every player can read comfortably.
The numbers live in `src/systems/language.js` (`LANGUAGE_TARGETS`) and can be tuned after teacher feedback.

## The two voices

| | Cycle 2 (Grades 3 and 4, ages 8 to 10) | Cycle 3 (Grades 5 and 6, ages 10 to 12) |
| --- | --- | --- |
| Reading level (English) | About Grade 2 (1.5 to 3) | About Grade 4.5 (4 to 5) |
| Reading level (French, LIX) | 33 or less | 34 to 42 |
| Sentence length | About 6 to 7 words; at most 14 (French 16) | About 8 to 12 words; at most 25 (French 28) |
| Sentence shape | One idea per sentence. "Do this." "What should Kai do?" | Joins ideas with *because*, *if*, *unless*, *even though*. Asks *why* and *which is best*. |
| Tech words | Everyday words first. A new word gets a picture or a short meaning the first time ("an app, a program on the tablet"). | The correct term, without a meaning once it has been met: algorithm, notification, geolocation, phishing, consent, recipient, version history, licence. |
| Settings | Classroom, home, family, the class tablet, a friend next door | Group chats, online games, the class blog, shared documents, streaming, team projects, reputation with friends |
| Puzzle size | 3 or 4 items; 2 or 3 answer choices | 5 or 6 items; 3 or 4 choices with believable wrong answers; sometimes two good answers and one best |
| Thinking (Framework levels) | Understand and Apply: recognize, choose, sort, follow steps | Analyze and Create: explain why, compare, predict effects, weigh trade-offs, build something |
| Hints | Point at the answer ("Look at her shirt.") | Ask a question to think about ("Who else could see this photo?") |
| Characters | A warm helper who shows the way | Treat the player as the expert ("Can you explain this to my little brother?") |
| Humour | Slapstick, silly animals, simple puns | Wordplay, irony, villains who are a bit too pleased with themselves |

## Rules for both cycles

1. **Write every sentence twice.** Lines with no `tiers` are seen by both cycles, so they end up written for
   the youngest player. Keep shared lines for labels only: names, quest and item titles, button words. Every
   sentence a player reads, story and jokes included, gets a Cycle 2 version and a Cycle 3 version.
2. **Different situations, not just different words.** A Cycle 3 puzzle is not the Cycle 2 puzzle with longer
   sentences. Give it a harder setting or one more step of reasoning.
3. **Cards still fit one screen.** Cycle 3 lines are denser, not longer: richer words and joined ideas within
   the card limits (`FIT_LIMITS` in `src/systems/validate.js`, checked by `node tests/cards.mjs`).
4. **Keep the other content rules:** lines fit the moment and the place (`docs/content-schema.md`), Canadian
   English and Quebec French from the Ministry sheets, kind humour throughout.

## Which cycle gets which idea: the WQSB Progression

The Ministry does not assign the content to cycles. The game follows the
[WQSB Progression of Learning](https://edtech.westernquebec.ca/resources/progression/#elementary), which gives,
for each look-for, the grade where students start with guidance and the grade where they apply it on their own.

| Look-for in the progression | Cycle 2 | Cycle 3 |
| --- | --- | --- |
| Applied on their own by the end of Grade 3 or 4 | Practised fully | Reinvested in a harder setting, never the same scenario |
| Starts by Grade 3, applied on their own by Grade 5 or 6 | Guided version: recognize and choose, with hints | Full version: explain why, decide between close options |
| Starts in Grade 4 or later | Left out, or a light first look | Taught here |

Every puzzle still uses a student application from the Ministry sheet and cites its element (for example `1c`).

## Checking the language

- `node tools/language.mjs` prints a table for each area: lines, words per sentence, English reading grade
  (Flesch-Kincaid), French LIX and the longest sentence, for Cycle 2 only, Cycle 3 only and both cycles.
  A `!` marks a number outside the targets above.
- `node tools/language.mjs area2` (or `--all`) adds every Cycle 2 sentence over the limit, every Cycle 3
  sentence over the limit, and Cycle 2 lines that use a word that may need a meaning first.
- `node tools/validate.mjs` and `tools/validate.html` add the same findings as **warnings**. They never block
  a push: reading formulas are rough on short game lines, and a good line never has to change to please them.

How it measures: texts under four words (box titles, names, button words) are labels and are left out of the
averages. Teacher notes, Ministry wording (`application`) and picture descriptions are not counted.

## Measurements

English reading grade and French LIX for each area, from `node tools/language.mjs`.

| Area | Who sees it | Before the language pass (14 Dec 2026) | After |
| --- | --- | --- | --- |
| Dungeon 2 | Cycle 2 only | Grade 1.8, LIX 29.5 | Grade 1.5, LIX 30.2 |
| Dungeon 2 | Cycle 3 only | Grade 2.7, LIX 32.4 | Grade 4.2, LIX 35.8 |
| Dungeon 2 | Both (labels and names only) | Grade 1.1, LIX 32.8 | 19 labels |
| Village | Cycle 2 only | Grade 1.7, LIX 31.6 | Grade 1.4, LIX 29.5 |
| Village | Cycle 3 only | Grade 2.9, LIX 34.4 | Grade 4.0, LIX 34.9 |
| Village | Both (labels and names only) | Grade 1.3, LIX 28.1 | 36 labels |
| Dungeon 7 | Cycle 2 only | (written to the standard, 15 Dec 2026) | Grade 1.5, LIX 28.1 |
| Dungeon 7 | Cycle 3 only | | Grade 4.2, LIX 35.9 |
| Dungeon 7 | Both (labels and names only) | | 28 labels |
| Dungeon 1 | Cycle 2 only | (written to the standard, 15 Dec 2026) | Grade 1.7, LIX 28.8 |
| Dungeon 1 | Cycle 3 only | | Grade 4.1, LIX 35.6 |
| Dungeon 1 | Both (labels, names and item descriptions only) | | 30 labels |
| Dungeon 6 | Cycle 2 only | (written to the standard, 15 Dec 2026) | Grade 1.7, LIX 28.4 |
| Dungeon 6 | Cycle 3 only | | Grade 4.1, LIX 35.9 |
| Dungeon 6 | Both (labels, names and item descriptions only) | | 29 labels |
| Dungeon 5 | Cycle 2 only | (written to the standard, 15 Dec 2026) | Grade 1.6, LIX 27.4 |
| Dungeon 5 | Cycle 3 only | | Grade 4.1, LIX 36.6 |
| Dungeon 5 | Both (labels, names and item descriptions only) | | 27 labels |
| Dungeon 4 | Cycle 2 only | (written to the standard, 15 Dec 2026) | Grade 1.6, LIX 29.7 |
| Dungeon 4 | Cycle 3 only | | Grade 4.2, LIX 36.8 |
| Dungeon 4 | Both (labels, names and item descriptions only) | | 31 labels |
| Dungeon 3 | Cycle 2 only | (written to the standard, 15 Dec 2026) | Grade 1.6, LIX 29.2 |
| Dungeon 3 | Cycle 3 only | | Grade 4.2, LIX 34.3 |
| Dungeon 3 | Both (labels, names and item descriptions only) | | 33 labels |

What changed in Dungeon 2 for Cycle 3: richer words (reveal, identify, reputation, permission, reasonable),
hints that give a reason before the question ("The comment mentions a street and a routine. What could a stranger
figure out?"), and the lines that teach or react (Juno's avatar, Nova's apps, the Mask Merchant) now have their
own Cycle 3 version. Puzzles, answers and pictures did not change.

What changed in the village: every Cycle 3 task (prompts, answers, hints, success lines) was rewritten with the
same approach. The eight thinking-time questions after the village tasks, which both cycles shared, now have a
Cycle 3 version each (same family and answer ids, so saved answers and progress codes still match). Théo's
help steps, Gus's speaker line and Sami's two questions also got a Cycle 3 version. Three Cycle 2 sentences that
ran past 14 words were split. Then every story line got its own Cycle 3 version too (see below).

Story lines (15 Dec 2026): greetings, jokes, signs, the notice board, animals and the growing-village scenes
were shared by both cycles. Each one now has a Cycle 3 version in both files (139 in the village, 60 in
Dungeon 2). Cycle 2 keeps the original short lines. Cycle 3 lines join ideas into fuller sentences, use
richer words, and lean on dry humour and irony ("Two quacks in a row, which is possibly a reply-all";
"BREAKING NEWS: GIANT DUCK SPOTTED AT THE POND!!! Photographic evidence included!"). The few lines still shared
are labels: names, quest titles, item names and button words. Because short story lines read lower than
puzzle text, the whole-file Cycle 3 grade dropped a little (village 4.0, Dungeon 2 4.2); both stay inside
the Grade 4 to 5 target.

Dungeon 7, the Robot Foundry (15 Dec 2026), was the first dungeon written to this standard from the start:
every sentence, including Bolt's jokes, the posters and the Copycat's lines, has a Cycle 2 and a Cycle 3
version. The first draft read too easy (Cycle 2 Grade 0.7, Cycle 3 Grade 3.5): robot talk is full of
one-word cheers ("Bump!", "Exactly!") and two-word commands. What fixed it: join a cheer to the sentence
after it with a comma ("Exactly, the same two instructions repeat four times"), write commands as full
sentences in the painting robot's scene ("Move forward 3 squares, then turn right."), and give Cycle 2
lines one more idea with "and", "so" or "because" while staying under 14 words.

Dungeon 1, the Echo Arcade (15 Dec 2026), was also written to the standard from the start. The first
draft again read too easy (Cycle 2 Grade 0.5, Cycle 3 Grade 3.3), mostly because of short story lines,
bell notifications and two-word button labels. Cycle 2 reached Grade 1.7 by joining short lines with
"and", "so" or "because" and using a few longer everyday words (another, remember, favourite, colouring).
Cycle 3 reached Grade 4.1 with richer words (transparent, consecutive, manufactured, recommend, verify)
and, in hints, a reason first and then the question, as two sentences ("A popular picture isn't
automatically true. How could you verify it?").

Dungeon 6, the Lighthouse Post (15 Dec 2026), followed the same path. The first draft read Cycle 2
Grade 1.0 and Cycle 3 Grade 3.5. Cycle 2 reached Grade 1.7 by joining lines with "and", "so" or
"because" ("You have two lenses, so the door to Bottle Cove is open now."), while splitting the few
that then ran past 14 words. Cycle 3 reached Grade 4.1 with richer words (recipient, appropriate,
consent, reputation, permanent, reasonable) and reason-then-question hints. Times are written
"9 at night", not "9 p.m.", because the reading measure counts each dot in "p.m." as the end of a
sentence.

Dungeon 5, the Treehouse Studio (15 Dec 2026), followed the same path. The first draft read Cycle 2
Grade 1.3 and Cycle 3 Grade 3.5, with eleven Cycle 2 sentences over 14 words. Cycle 2 reached Grade
1.6 by splitting those long sentences in two and joining the shortest lines with "and", "so" or
"because" ("Somebody has to plan the scenes, so who likes planning?"). Cycle 3 reached Grade 4.1 with
richer words (identify, specific, constructive, responsible, informed, contribute) and hints that
give a reason first ("Ravi would lose a whole chapter of his work. What could Pia do with her idea
instead?"). Chapter titles are written "Chapter 3:", not "Ch. 3:", for the same reason as "p.m.".

Dungeon 4, the Great Archive (15 Dec 2026), followed the same path. The first draft read Cycle 2
Grade 1.2 and Cycle 3 Grade 3.2, with nine Cycle 2 sentences over 14 words. File names are part of
the reason: the measure reads "water_cycle_report_v1" as four short words. Cycle 2 reached Grade 1.6
by joining short lines with "and", "so" or "because" ("Names are boring, so I call all my files
untitled!") and shortening the long ones. Cycle 3 reached Grade 4.2 with richer words (locate,
appropriate, consult, automatically, temporarily, responsible) and reason-then-question hints ("The
camera chose that number automatically. Does it describe what the photograph shows?"). Cycle 2 never
says "cloud": the Sky Window talks about "your school account, online".

Dungeon 3, the Gadget Workshop (15 Dec 2026), followed the same path. The first draft read Cycle 2
Grade 0.9 and Cycle 3 Grade 3.5 (French LIX 33.7): gadget talk is full of short words (on, off, Wi-Fi,
mute, tap). Cycle 2 reached Grade 1.6 by joining short lines with "and", "so" or "because" ("It turned
the lights way down, so now we can't see anything!") and a few longer everyday words (repair,
everywhere, wonderful). Cycle 3 reached Grade 4.2 with richer words (restore, function, demonstrate,
appropriate, deliberately, accomplish) and reason-then-question hints ("Muting removes every sound.
Can Felix still hear his tutorial that way?"). In French, the glove's switches are always
"interrupteurs", and buttons in apps stay "boutons".
