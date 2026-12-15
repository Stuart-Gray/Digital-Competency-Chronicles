# Content format guide

Everything a player reads lives in the JSON files in `/content`. You can change the words,
the dialogue and the puzzles without touching any code. This guide explains the format.

After any change, check your work: open `tools/validate.html` on the live site (or run
`node tools/validate.mjs`). Errors must be fixed; warnings are advice.

## Files

| File | What it holds |
|---|---|
| `ui.json` | Menus, buttons, settings, area names, achievements, and `links` (outside links, see [Outside links](#outside-links-uijson-links)) |
| `hub.json` | The digital village: people, signs, gates, and the villagers' side quests (Framework dimensions 1 and 2) |
| `area2.json` | Dungeon 2, the Temple of Traces (sheet 2: digital identity) |
| `area7.json` | Dungeon 7, the Robot Foundry (sheet 7: computational thinking and multimodal productions) |
| `area1.json` | Dungeon 1, the Echo Arcade (sheet 1: social and environmental impacts, digital habits) |
| `area3.json` … `area6.json` | One per content area, added dungeon by dungeon (see [Adding a dungeon](#adding-a-dungeon)) |
| `music.json` | Background music: the notes of each song (see [Music](#music-musicjson)) |
| `teacher.json` | Words for the teacher layer: thinking-time cards, progress codes, the teacher corner and the teacher dashboard (see [Teacher layer](#teacher-layer)) |
| `progress.json` | The order that progress codes use. **Add at the end only** (see [Progress codes](#progress-codes-progressjson)) |
| `framework.json` | Reference: the seven sheets with their elements, and the 12 dimensions of the Digital Competency Framework, in the Ministry's words. Not player text |
| `avatar.json` | The avatar maker: its words, colours, styles, ready-made heroes and jokes (see [Avatar maker](#avatar-maker-avatarjson)) |

Every file starts with `"schemaVersion": 1`.

## Text: always English and French

Every piece of text is an object with both languages:

```json
{ "en": "Ask a classmate for advice.", "fr": "Demande conseil à un ou une camarade." }
```

- Both are required. An empty `en` or `fr` is an error.
- English follows the English Ministry sheets and uses Canadian spelling (colour, behaviour, centre).
- French follows the French Ministry sheets and Quebec French vocabulary (courriel, clavardage,
  téléverser, numérique). Write the French from the French sheet, not as a translation of the English.
- Placeholders in curly brackets are filled in by the game: `{name}` is the player's first name
  (or "Mystery" / "Mystère" if they skipped it). Gate text also uses `{area}`.
- Short sentences, plain words, written for the cycle.

## Cycles (tiers)

Tier ids: `"E2"` = Cycle 2 (Grades 3 and 4), `"E3"` = Cycle 3 (Grades 5 and 6).
Secondary will add `"S1"`, `"S2"`, `"S3"` later.

- Leave out `tiers` and the item is shown to everyone.
- `"tiers": ["E2"]` shows it only to Cycle 2.
- For puzzles written twice (one per cycle), give both the same `family`. The game picks the
  one for the player's cycle, and dialogue starts the puzzle by its family name.

Language per cycle: follow [the cycle language standard](cycle-language.md). In short, Cycle 2 is about
7 words a sentence (at most 14) at about a Grade 2 reading level, everyday words, 3 or 4 items and hints that point at the answer; Cycle 3 is
about 8 to 12 words at about a Grade 4.5 reading level, the correct tech terms, 5 or 6 items and hints that ask a question. Any line that teaches,
hints or reacts to a choice is written once per cycle. Check with `node tools/language.mjs`.

## People (`npcs`)

```json
"npcs": {
  "fixer": {
    "name": { "en": "Théo", "fr": "Théo" },
    "dialogue": [
      { "if": "fixer_done", "node": "fixer_thanks" },
      { "node": "fixer_intro" }
    ]
  }
}
```

`dialogue` is a list of choices; the first one that fits is used. `if` means "only when this
story flag is set", `ifNot` means "only when it is not set" (an entry can have both). The id
(`fixer`) must match the `npc` property of the person on the Tiled map.

**Keep dialogue in the moment.** What a person says must follow from where they are, what they
are doing, and how far the player has got. Put the newest situation first in the list
(for example "after the badge", then "after the lantern", then the first meeting), so people
move on with the story instead of repeating advice the player has already used.

## Dialogue

A dialogue node is a list of lines, shown one at a time.

```json
"fixer_intro": [
  { "speaker": "fixer", "text": { "en": "Oh no! My app is frozen.", "fr": "Oh non! Mon application est gelée." } },
  { "speaker": "fixer", "tiers": ["E2"],
    "text": { "en": "Can you help me?", "fr": "Peux-tu m’aider?" },
    "choices": [
      { "text": { "en": "Yes!", "fr": "Oui!" }, "action": "puzzle:fixer_steps", "next": "fixer_try" },
      { "text": { "en": "Maybe later.", "fr": "Peut-être plus tard." }, "next": null }
    ] }
]
```

A line can have:

| Field | Meaning |
|---|---|
| `speaker` | Who is talking (an id from `npcs`). Shows their name on the box and a speech bubble over them when they are in the scene. Leave out for signs. |
| `text` | What they say. |
| `tiers` | Only for these cycles. |
| `if` / `ifNot` | Only when a story flag is (not) set. |
| `choices` | Buttons to pick from. Each has `text`, and can have `next` (node to go to) and `action`. |
| `action` | Something that happens after the line (see below). |

Actions:

| Action | What it does |
|---|---|
| `puzzle:<id or family>` | Opens a puzzle. If the player leaves it for later, the conversation ends there. |
| `set:<flag>` / `unset:<flag>` | Sets or clears a story flag (saved with the player). |
| `goto:<node>` | Jumps to another node. |
| `give:<item>` | Gives an item, badge piece or badge from an `items` list (see below). Also sets the flag `got_<item>`. |
| `achieve:<id>` | Unlocks an achievement from `ui.json`. |
| `travel:<Scene>:<spawn>` | Goes to another place, e.g. `travel:Dungeon2:from_village`. |
| `quest:<id>` | Marks a side quest from the `quests` list as finished (see [Side quests](#side-quests-quests)). |

Story flags you can rely on: `got_<item>` when an item is given, `talked_<npc>` after talking to
someone, and each puzzle's `flag` when it is solved.

## Puzzles

Every puzzle must cite the element it comes from and the sheet's student application.

```json
{
  "id": "fixer_steps_c3",
  "family": "fixer_steps",
  "tiers": ["E3"],
  "element": "4b",
  "type": "sequence",
  "application": {
    "en": "Establish a troubleshooting procedure for the group.",
    "fr": "Établir une procédure de dépannage en groupe."
  },
  "prompt": { "en": "…", "fr": "…" },
  "success": { "en": "…", "fr": "…" },
  "flag": "fixer_fixed",
  "achievement": "first_fix",
  "teacherNote": { "en": "Ask: …", "fr": "Demandez : …" }
}
```

| Field | Required | Meaning |
|---|---|---|
| `id` | yes | Unique name. |
| `element` | yes | Element code: `1a 1b 1c 2a 2b 2c 3a 3b 4a 4b 5a 6a 6b 7a 7b` (sheet order, see `content-mapping.md`). |
| `application` | yes | The sheet's student application this puzzle comes from, in both languages, copied from the English and French sheets. |
| `type` | yes | One of the puzzle types below. |
| `prompt` | yes | The question or instruction. |
| `success` | yes | What the game says when it is solved. Explain *why*, briefly. |
| `family`, `tiers` | no | See "Cycles" above. |
| `flag` | no | Story flag set when solved. |
| `achievement` | no | Achievement unlocked when solved (id from `ui.json`). |
| `teacherNote` | no | A question for a brief class discussion (teacher layer, milestone 3). |
| `dcf` | no | Framework dimensions this puzzle practises, e.g. `["D1"]` or `["D2"]` (`D1` to `D12`). Used for the village side quests. |

There is no score and no fail state. A wrong try shows a hint and the player tries again.
Hints used are counted quietly for the teacher view, by element, and never shown as a mark.
Players can always leave a puzzle and come back.

### Keeping a card on one screen

A student should see the whole question, every answer and the hint without scrolling. The game
lays each card out to fit (and makes a very full card a little smaller), but only short text can
fit. As a guide, in either language:

| Text | Keep it under |
|---|---|
| `prompt` (the question) | 185 characters |
| An answer (`options[].text`), at most 4 answers | 100 characters |
| A hint (`hint`) | 140 characters |
| `success` | 210 characters |
| A scene line (`predict`), at most 4 lines | 100 characters |
| An item to sort, at most 6 items and 3 boxes | 90 characters |
| One side of a pair (`match`), at most 5 pairs | 95 characters |
| A step (`sequence`), at most 5 steps | 80 characters |
| A clue's `why` (`spot`), at most 3 clues | 120 characters |
| A part's name (`compose`), at most 6 parts | 24 characters |
| A choice in a part (`compose`), at most 3 per part | 70 characters |
| A piece of the shared space (`cocreate`), at most 7 pieces | 80 characters |
| A teammate's move (`cocreate`), at most 3 turns | 110 characters |
| A choice in a turn (`cocreate`), at most 3 per turn | 80 characters |
| A file or folder name (`files`), at most 6 folders and 5 things per folder | 40 characters |
| A search word (`files`, search), at most 4 words | 28 characters |
| A name to save under (`files`, save) | 34 characters |
| What is being saved (`files`, `save.text`) | 90 characters |
| A setting's name (`settings`), at most 4 settings | 22 characters |
| A choice in a setting (`settings`), at most 3 per setting | 24 characters |
| The pretend screen's words (`settings`, `screen`) | 110 characters |
| A caption (`settings`, `caption`) | 48 characters |

French runs about a fifth longer than English, so write the French first when a card is full.
`node tools/validate.mjs` warns when a text is over these limits. The real check is
`node tests/cards.mjs` (needs Playwright): it opens every card in a browser and fails if one
needs scrolling at the normal text size. A card that truly cannot fit can be listed, with the
reason, in `tests/cards-allow.json`.

### Types built so far

**`sequence`**: put steps in order. Tap a step to add it; tap it again to take it back. When the
order is checked, correct steps at the start lock in, the rest go back, and the hint of the first
wrong spot is shown.

```json
"steps": [
  { "id": "self", "text": { … }, "hint": { … } },
  { "id": "help", "text": { … }, "hint": { … } }
]
```

Write the steps in the correct order; the game shuffles them. Each step's `hint` is shown when
that is the first spot the player got wrong.

**`choice`**: pick the best answer. 2 to 4 options, exactly one with `"correct": true`. Every wrong
option needs a `hint`. Options are shuffled unless `"shuffle": false`. Try to keep options about the
same length so the right answer is not the longest one.

```json
"options": [
  { "text": { … }, "correct": true },
  { "text": { … }, "hint": { … } }
]
```

Any option, sort item, sort box or match side can have an `"icon"`: one of the names in
`src/ui/icons.js` (for example `photo`, `like`, `comment`, `lock`, `camera`, `mic`, `location`).
A choice can also show a `"picture"` (see `spot`).

**`predict`**: watch a short scene, then choose what happens next. `scene` is a list of moments
shown one at a time; then `question` and the `options` (same rules as `choice`).

```json
"scene": [
  { "icon": "post", "text": { … } },
  { "icon": "trash", "text": { … } }
],
"question": { "en": "What happens next?", "fr": "Que se passe-t-il ensuite?" },
"options": [ … ]
```

**`sort`**: tap a card, then the box it goes in. 2 or 3 `bins`. Each item names its right box in
`bin`; when more than one box is a good answer, give a list (`"bin": ["ask", "private"]`). An item
that can go in the wrong box needs a `hint`. An optional `why` is shown when it goes in a right box.

```json
"bins": [ { "id": "personal", "icon": "lock", "text": { … } }, { "id": "notpersonal", "text": { … } } ],
"items": [ { "id": "address", "icon": "house", "text": { … }, "bin": "personal", "hint": { … } } ]
```

**`match`**: pair each thing on the left with one on the right. Write the pairs together; the game
shuffles both columns. Each pair needs a `hint` (shown when its left side is paired wrongly).
`leftTitle` and `rightTitle` are optional column headings.

```json
"pairs": [ { "id": "like", "left": { "icon": "like", "text": { … } }, "right": { "text": { … } }, "hint": { … } } ]
```

**`spot`**: find the clues in a picture. `picture` is a file in `assets/pictures/` (pictures have no
words in them, so they work in both languages); `pictureAlt` says what it shows, for screen readers.
`labels` put words on the picture (like a street name) from the content file. Each spot is a
rectangle in percent of the picture (`x`, `y`, `w`, `h`). Spots with `"clue": true` must all be found
and need `why`; the others are decoys and need a `hint`. An optional `help` replaces the usual
instruction line under the picture (for example "Find 3 clues that the picture is not real.").

```json
"picture": "assets/pictures/photo_house.png",
"labels": [ { "x": 80, "y": 32, "w": 19, "text": { "en": "Maple St", "fr": "rue des Érables" } } ],
"spots": [
  { "id": "number", "clue": true, "x": 59, "y": 52, "w": 14, "h": 15, "name": { … }, "why": { … } },
  { "id": "dog", "clue": false, "x": 16, "y": 75, "w": 18, "h": 20, "name": { … }, "hint": { … } }
]
```

**`program`**: program a little robot on a grid (sheet 7b). The grid is a list of rows, one
character per square: `S` where the robot starts, `G` the goal (a flag), `#` a crate, `*` a gear to
pick up on the way (every gear is needed), `.` floor. At most 7 x 6. `mode` is one of:

- `build` (default): the player taps commands into the program, presses Run, watches, and adjusts.
  Give a `solution` (the checker makes sure it reaches the goal), `slots` (program length, default
  8) and, with `"loops": true`, a Loop row (`loopSlots`, default 4; `loopTimes`, the starting repeat
  count, 2 to 6).
- `fix`: `program` has exactly one wrong instruction. The player taps it, then taps the command
  that should be there. Give the corrected `solution`: the checker makes sure it differs from
  `program` in exactly one step and reaches the goal.
- `predict`: the player reads `program` and taps the square where the robot will stop. No goal
  needed; the robot must not bump into anything.

`commands` are the buttons the player gets: `up`, `down`, `left`, `right` (move one square that
way), or `forward`, `turnLeft`, `turnRight` (from the robot's point of view, with `facing`, the
way it looks at the start, default `right`). A program is `{ "main": [...], "loop": { "times": 3,
"steps": [...] } }`; `"loop"` in `main` runs the loop. `hint` is said after a run that fails;
`hints` can give one per outcome: `wall` (bumped into a crate or the edge), `short` (stopped
somewhere else) and `gears` (reached the flag but missed a gear). `help` replaces the usual
instruction line. The robot and the checker share one simulator, `src/systems/robot.js`.

```json
"type": "program", "mode": "build",
"grid": ["S.#..", "..#.G", "....#", "....."], "facing": "right",
"commands": ["up", "down", "left", "right"], "slots": 8,
"solution": { "main": ["down", "down", "right", "right", "right", "up", "right"] },
"hint": { … }, "hints": { "wall": { … }, "short": { … } }
```

**`compose`**: the Message Builder (sheet 6). The player builds a message from its parts, one
row per part (who it goes to, a copy, the subject, a greeting, the words, an emoji, a picture or
an attachment, a closing), taps one choice in each row, and presses Send. Right parts lock in;
the first wrong part shows its hint and that choice is crossed out. A part with `text` instead of
`options` is already written and only shown (for example the words of the message, when the
puzzle is about who gets it). Choices are shuffled unless the part (or the puzzle) has
`"shuffle": false`. Every part needs at least one right choice, and every wrong choice a hint.
`sendLabel` can replace the Send button's word, and `help` the instruction line. At most 6 parts
and 3 choices per part, so the card fits one screen.

```json
"type": "compose",
"parts": [
  { "id": "to", "label": { … }, "icon": "person", "options": [
    { "id": "roy", "text": { … }, "icon": "person", "correct": true },
    { "id": "class", "text": { … }, "icon": "group", "hint": { … } }
  ] },
  { "id": "words", "label": { … }, "text": { … } },
  { "id": "pic", "label": { … }, "shuffle": false, "options": [ … ] }
]
```

**`cocreate`**: the Team Quill (sheet 5). On the left is a shared space (a story, an idea map or
a video plan) where every piece shows who added it, in that teammate's colour (the player's
pieces are yellow). On the right, the team takes turns: each `turn` says what a teammate just did
(`who`, `move`), and the player picks what to do (2 to 4 `options`, exactly one right; every wrong
one needs a `hint`). A right move shows the teammate's `reply` (every turn but the last) and a
**Next turn** button; the last right move solves the puzzle. `team` lists the teammates (people
from the file's `npcs`), `look` is `story`, `map` or `film`, `project` is the space's title, and
`icon` its little picture. Turns stay in order; their options are shuffled unless
`"shuffle": false`.

The shared space changes as the turns go: a piece has `by` (`you` or a teammate), `text`, an
optional `kind` (`text`, `comment` as a sticky note, or `suggest` with a wavy underline), and
moments that change it: `show` (it appears), `erase` (crossed out), `restore` (back again) and
`hide` (gone). A moment is `start` (the default for `show`), `moveN` (turn N begins) or `doneN`
(turn N is solved). At most 7 pieces and 3 turns, so the card fits one screen.

```json
"type": "cocreate", "look": "story", "icon": "book",
"project": { … }, "team": ["pia", "ravi", "dash"],
"pieces": [
  { "id": "s1", "by": "pia", "text": { … } },
  { "id": "s2", "by": "ravi", "text": { … }, "erase": "move1", "restore": "done1" },
  { "id": "s3", "by": "you", "kind": "comment", "text": { … }, "show": "done1" }
],
"turns": [
  { "who": "pia", "move": { … }, "options": [
      { "id": "undo", "text": { … }, "correct": true },
      { "id": "letgo", "text": { … }, "hint": { … } }
    ], "reply": { … } },
  { "who": "dash", "move": { … }, "options": [ … ] }
]
```

**`files`**: the file window (sheet 4, the Search Lens). A small window shows a drive: on the
left a folder tree, on the right what the open folder holds (or, when searching, the results).
`folders` lists the folders (`id`, `name`, `parent`, optional `hint` and `icon`); `files` lists the
files (`id`, `name`, `in` = a folder id, or none for the top of the drive, optional `hint` and
`icon`). `drive` names the top (default *My files*), and `"cloud": true` shows a cloud instead of a
folder. Three modes:

- `find`: open folders (in the tree or the open folder) and open the right file (`target`, a file
  id). Every other file needs a `hint`, or the puzzle's `hint`.
- `search`: no tree. The player taps one of 2 to 4 `search` words (`id`, `text`, `results` = the
  file ids found); the results show with their folder ("in Science"), and the player opens the
  right file. A word with a `hint` is a weak search (too general, or not in any name): its hint
  shows with its results. At least one word without a hint must find the target.
- `save`: the player picks one of 2 to 4 `names` (exactly one `correct`; each wrong one needs a
  `hint`), opens the right folder (`target`, a folder id) and presses **Save**. A wrong name gives
  its hint; a wrong folder gives its own `hint` or the puzzle's `folderHint`. `save` says what is
  being saved (`text`, `icon`). Saving at the top of the drive is refused unless `"saveAtTop": true`.

Every folder shows its full path ("Class drive › Teacher's folder › Science"), and the window stays
the same size whichever folder is open, so the card never jumps.

```json
"type": "files", "mode": "save", "drive": { … },
"save": { "text": { … }, "icon": "photo" },
"folders": [
  { "id": "teacher", "name": { … }, "hint": { … } },
  { "id": "science", "name": { … }, "parent": "teacher" }
],
"files": [ { "id": "plants", "name": { … }, "in": "science" } ],
"names": [
  { "id": "good", "text": { … }, "correct": true },
  { "id": "untitled", "text": { … }, "hint": { … } }
],
"target": "science", "folderHint": { … }
```

**`settings`**: the Settings Glove (sheet 3). A pretend `device` (`laptop` or `tablet`) shows a
status bar (battery, Wi-Fi, sound, and moon, lock and charging marks when they are on) and a screen
with `screen` words; beside it, one row of buttons per setting in `controls` (at most 4). Each
setting has an `id`, a `label`, an `icon` and a `kind` that says what it changes on the pretend
device:

| `kind` | Values (`value` of each choice) |
|---|---|
| `volume` | `mute`, `low`, `mid`, `high` (the speaker icon and its bars) |
| `brightness` | `low`, `mid`, `high` (the screen dims) |
| `zoom` | `normal`, `big` (the screen's words grow) |
| `wifi`, `readAloud`, `dictation`, `captions`, `charger`, `lock`, `focus` | `on`, `off` (the choice's `id` when it has no `value`) |

Each setting has 2 or 3 `options` (`id`, `text`, `value`, optional `icon`): at least one
`correct`, at most one `start` (where it begins; otherwise the first), and every wrong one needs a
`hint`. At least one setting must start wrong. `battery` (0 to 100, default 100) is shown in the
status bar, `caption` is the line shown when captions are on, and `applyLabel` can rename the
**Apply** button. Every tap changes the pretend device at once. Apply checks the settings from the
top: right ones lock in with a ✓, and the first wrong one is crossed out with its hint.

```json
"type": "settings", "device": "laptop", "battery": 8,
"screen": { … }, "caption": { … },
"controls": [
  { "id": "wifi", "kind": "wifi", "icon": "wifi", "label": { … }, "options": [
    { "id": "off", "text": { … }, "start": true, "hint": { … } },
    { "id": "on", "text": { … }, "correct": true } ] },
  { "id": "volume", "kind": "volume", "icon": "speaker", "label": { … }, "options": [
    { "id": "max", "value": "high", "text": { … }, "start": true, "hint": { … } },
    { "id": "mid", "value": "mid", "text": { … }, "correct": true } ] }
]
```

### Variety rule

No two puzzles of the same type in a row (per cycle), in the order they appear in the file.
The checker warns when this is broken. The final room's chain of tricks is a chain of choices on
purpose: mark those puzzles `"finale": true` and the check skips them.

## Items, pieces and badges (`items`)

```json
"items": {
  "lantern": { "kind": "item", "fx": 6, "name": { … }, "desc": { … }, "achievement": "lantern_lit" },
  "piece_traces": { "kind": "piece", "fx": 7, "name": { … }, "desc": { … }, "wing": ["d2_traces", "d2_vanishing", "d2_profile"] }
}
```

`kind` is `item`, `piece` or `badge`; `fx` is the picture (a frame of `assets/sprites/fx.png`);
`achievement` is unlocked when the item is given. `wing` lists the puzzle families of a wing:
finishing them all without a hint quietly unlocks the *Clear thinker* achievement.

## Side quests (`quests`)

A side quest is a villager's everyday problem: one or two ordinary puzzles, wrapped in a short
conversation. The village's quests practise the two dimensions at the centre of the Framework:
dimension 1 (ethical citizenship) and dimension 2 (technological skills).

```json
"quests": {
  "q_sound": {
    "title": { "en": "Gus and the silent video", "fr": "Gus et la vidéo muette" },
    "giver": "gus",
    "dcf": "D2",
    "elements": ["3a"],
    "families": ["gus_parts", "gus_volume"],
    "flag": "q_sound_done",
    "after": "got_lantern"
  }
}
```

| Field | Meaning |
|---|---|
| `title` | Shown in the journal ("People you helped") and in the toast when the quest is finished. |
| `giver` | The villager (an id from `npcs`). A small speech bubble floats over them while they need a hand. |
| `dcf` | `D1` or `D2`: the Framework dimension. |
| `elements` | The sheet elements the quest's puzzles come from. |
| `families` | The quest's puzzle families (each must exist in `puzzles`). |
| `flag` | Story flag set when the quest is finished. Use it in `if` / `ifNot` so the villager says thank you instead of asking again. |
| `after` | Optional flag: the quest is only offered once this flag is set. Use the `seen` flag of the villager's arrival scene (see `arrivals` below), so the quest starts when the villager moves in. Leave it out for quests open from the start. |

How to write one:

1. Add the villager to `npcs`, newest situation first: `{ "if": "<quest flag>", "node": "…_thanks" }`, then the intro.
2. In the intro node, a choice opens the first puzzle (`"action": "puzzle:<family>"`). Always offer a "Maybe later" choice.
3. The last line of the conversation carries `"action": "quest:<id>"`.
4. Write a Cycle 2 and a Cycle 3 version of each puzzle (same `family`), with the sheet's `application` in both languages and `"dcf"`.
5. Add an arrival scene for the villager (`arrivals`, with `"quest"`), and put the villager on the map (`tools/art/make_hub_map.py`) with `ifFlag` set to that scene's `seen` flag, which is also the quest's `after` flag.
6. Add the quest to `docs/content-mapping.md`, and append its families and reflections to the end of the lists in `content/progress.json` if the teacher view uses that file.

A finished quest is saved as `quests: { "<id>": "<date>" }` in the player's save. The game never
shows what is not done. The flag `quests_open` is set by the game while anyone in the village
needs a hand (the village board uses it).

`reflections` is a list of short "what about you?" moments for the teacher layer, one per quest.
Each has an `id`, the sheet `element`, `after` (the story flag that makes it available), the
`speaker` who asks, a `prompt`, and three or four `options`. There is no right answer: the
options are ways of seeing things, to start a class discussion. The village only stores them;
the teacher layer decides when and how they are shown.

## Village life (`arrivals`, `labels`)

`arrivals` are short scenes played once, after a story flag is set (someone has moved in,
something was built). They play when the player comes home, or a moment after the player has
helped someone:

```json
"questsAtOnce": 2,
"arrivals": [ { "if": "got_lantern", "seen": "saw_grow_1", "node": "grow_1", "quest": "q_files" } ]
```

`if` is the story flag that unlocks the scene, `seen` is the flag it sets when it is over (map
objects and the quest's `after` use it), `node` is what is said. An arrival with a `quest` is a
new neighbour who needs a hand, and those are paced so the village never feels crowded: only
one moves in at a time, and only while fewer than `questsAtOnce` neighbours are still waiting
for help. Arrivals without a `quest` (the flowers that bloom when a badge comes home) are not
held back.

`labels` are the names of things for the *Look around* list (and screen readers), used by map
objects with a `label` property: `"labels": { "duck": { "en": "A duck", "fr": "Un canard" } }`.

## Teacher notes (`teacher`)

Each area file has `teacher.before` and `teacher.after` (reflection prompts) and
`teacher.lookFors` (what to watch and listen for, by element). They are for the teacher corner
and the teacher guide, and are never shown to students as a checklist.

The teacher dashboard shows these in its *Prompts and look-fors* view, with each puzzle's
`teacherNote`. A puzzle can name the Framework dimensions it serves with `"dcf": ["D1"]`;
without it, the dashboard uses its quest's `dcf`, then the dimensions of its sheet
(`framework.json`).

## Teacher layer

### Thinking time (`reflections`)

A reflection is one short question a student answers by tapping, shown once, a moment after a
story flag is set. Any content file can have a `reflections` list:

```json
"reflections": [
  {
    "id": "r_2a_c2", "family": "r_2a", "tiers": ["E2"],
    "element": "2a",
    "after": "got_piece_traces",
    "speaker": "lumi",
    "prompt": { "en": "What will you do before you post something?", "fr": "Que feras-tu avant de publier quelque chose?" },
    "options": [
      { "id": "a", "text": { "en": "Think about who could see it.", "fr": "Penser à qui pourrait le voir." } },
      { "id": "b", "text": { "en": "Ask an adult I trust when I'm not sure.", "fr": "Demander à un adulte de confiance si j’ai un doute." } }
    ]
  }
]
```

| Field | What it is |
|---|---|
| `id` | Unique. End it with `_c2` or `_c3` when there is one version per cycle |
| `family` | The same for both cycle versions. This is the name the progress code and the dashboard use |
| `tiers` | Which cycles see it (left out = both) |
| `element` | The element the question is about. Leave it out for a whole-sheet question (the file's `area` is used) |
| `after` | The story flag that makes the question appear |
| `speaker` | Optional: the id of the person who asks (from `npcs`) |
| `prompt` | The question. One idea, in the student's words, tied to what they just did |
| `options` | 2 to 4 answers with ids `a` to `d`. **Every option must be a good answer**: there is no right or wrong, and nothing is counted |

Rules: keep the question and the answers short and at the cycle's reading level; write the answers
from the sheet's wording for that element; always offer one "I'm still thinking about it" kind of
answer; never change the order of the options once students have played (the code stores the
position). The second step (*How do you feel about this now?*) is the same for every question and
lives in `teacher.json` (`reflect.feel`).

### Village quests (`quests`)

`hub.json` can list side quests so the dashboard can show "villagers helped":

```json
"quests": { "q_gus": { "title": { "en": "…", "fr": "…" }, "giver": "gus", "dcf": ["D2"], "elements": ["3a"], "families": ["gus_parts", "gus_volume"], "flag": "gus_done" } }
```

A quest is done when all the puzzles in `families` are done.

### Progress codes (`progress.json`)

A progress code packs a save into a short line of text (`DCC1-…`) that a teacher adds to the
dashboard. To keep it short, the code stores positions in four lists instead of names:

```json
"order": {
  "puzzles": ["fixer_steps", "…"],
  "reflections": ["r_hub_fixit", "…"],
  "items": ["lantern", "…"],
  "achievements": ["first_steps", "…"]
}
```

- Puzzles and reflections are listed by `family` (or by `id` when there is no family).
- **Only ever add at the end.** Never remove, rename or reorder an entry: codes that students have
  already shared would then show the wrong activity.
- The checker fails when a puzzle, reflection, item or achievement is missing from its list, so a
  new one cannot be forgotten.

What a code holds: the first name, cycle, language, day last played, number of play sessions, each
puzzle's state (not yet, started, done, with the number of hints), each reflection's chosen option
and feeling, and the items and achievements. It has check digits, so a mistyped code is refused.
The code is made and read by `src/systems/progress.js`.

### Words (`teacher.json`) and reference (`framework.json`)

`teacher.json` holds every word of the teacher layer under `strings` (`reflect`, `share`,
`corner`, `dash`), and `links.guide` (where the dashboard's *Teacher guide* link goes).
Student-facing French uses *tu*; teacher-facing French uses *vous*. Progress is always described
with the four phrases under `state`; do not add totals, percentages or levels.

`framework.json` lists the sheets, elements and dimensions in the Ministry's wording. Change it
only to match the Ministry documents.

## Outside links (`ui.json` `links`)

`links` in `ui.json` holds web addresses the game opens in a new tab, one per language:

```json
"links": {
  "feedback": { "en": "https://forms.cloud.microsoft/r/Uc4GFU46E9?lang=en-US", "fr": "https://forms.cloud.microsoft/r/Uc4GFU46E9?lang=fr-CA" }
}
```

- `feedback` is the anonymous colleague feedback form (Microsoft Forms). The title screen shows it
  as *Educator feedback* in the bottom-right corner, and the teacher dashboard shows it in its
  footer. `?lang=en-US` / `?lang=fr-CA` open the form in that language. Remove `feedback` (or leave
  it empty) to hide both links, for example after the pilot.
- These are plain links: the game adds nothing about the player, their save or their progress, and
  sends no referrer.

## Achievements (`ui.json`)

```json
"achievements": {
  "first_fix": {
    "name": { "en": "Fix-it helper", "fr": "As du dépannage" },
    "desc": { "en": "You helped Théo fix a frozen app.", "fr": "Tu as aidé Théo à réparer une application gelée." }
  }
}
```

Achievements are positive and optional. The Journal lists only what a player has done.

## Music (`music.json`)

The game plays chiptune music with the browser's own sound engine (no audio files). Each song
is written as notes, so anyone can change a tune in a text editor. All songs are original
compositions for this project (CC BY 4.0, like the rest of `/content`); please keep it that way
and never copy a melody from an existing game or song.

| Song id | Where it plays | Mood |
|---|---|---|
| `title` | Title screen and menus | Bright, hopeful |
| `village` | The digital village (a waltz, 3 beats a bar) | Friendly, easy-going |
| `temple` | Dungeon 2, the Temple of Traces | Mysterious but calm, never scary |
| `foundry` | Dungeon 7, the Robot Foundry ("Gears in Motion") | Busy, bouncy, curious |
| `arcade` | Dungeon 1, the Echo Arcade ("Neon Echoes") | Bright, bouncy, a little cheeky |
| `lighthouse` | Dungeon 6, the Lighthouse Post ("Signals at Sea", a waltz) | A gentle sea waltz, a lamp blinking across the bay |
| `treehouse` | Dungeon 5, the Treehouse Studio ("Branches Together") | A bouncy campfire tune where two voices take turns, like teammates passing the pen |
| `archive` | Dungeon 4, the Great Archive ("Quiet Pages") | A calm, curious library tune that tiptoes in A minor, then brightens like a file found at last |

A scene picks its song with the `music` option in its `src/scenes/*.js` file. Changing places
fades one song out and the next one in.

```json
"village": {
  "bpm": 138, "stepsPerBeat": 2, "beatsPerBar": 3,
  "channels": {
    "pulse1":   {"duty": 0.5, "volume": 0.24},
    "triangle": {"wave": "triangle", "volume": 0.45, "gate": 0.8},
    "noise":    {"wave": "noise", "volume": 0.1}
  },
  "order": ["A", "B", "A"],
  "parts": {
    "A": {
      "pulse1":   "A4:2 C5 F5:3 | E5:2 D5 C5:3 | …",
      "triangle": "F2:2 C3:2 A2:2 | C3:2 G2:2 E2:2 | …",
      "noise":    "k - h - h - | k - h - h - | …"
    }
  }
}
```

- **Channels:** `pulse1` and `pulse2` are buzzy retro waves (`duty` 0.125 is thin, 0.25 is
  classic, 0.5 is round and soft), `triangle` is a soft bass, `noise` plays drums.
- **Notes:** a letter, an optional `#` or `b`, and an octave: `C5`, `F#4`, `Bb3`. `-` is a rest.
  Drums are `k` (kick), `s` (snare) and `h` (hi-hat).
- **Lengths:** `:2` after a note makes it last 2 steps. No number means 1 step. With
  `stepsPerBeat: 2`, one step is an eighth note.
- **Bars:** `|` marks a bar line. The checker makes sure every bar has the right number of
  steps (`stepsPerBeat` × `beatsPerBar`), so a mistake shows up right away.
- **Volume and feel:** `volume` (0 to 1) per channel, `gate` (how much of each step a note
  sounds; lower is more staccato), `sustain` (how much a note fades after it starts).
- `order` lists the parts to play; the song then loops.

Music is on by default at a medium volume. Players turn it off or change the volume in
Settings; the choice is saved on the device. It starts after the first tap or key press
(browsers, and iPads especially, don't allow sound before that), pauses when the tab is hidden,
and gets quieter while Read aloud is speaking.

## Avatar maker (`avatar.json`)

Players pick a ready-made hero, then change it: skin, eyes, hairstyle and hair colour, outfit and
its colours, something for the head, glasses, and walking or using a wheelchair.

| Key | What it holds |
|---|---|
| `strings` | The maker's words (titles, tab and row names, buttons) |
| `skin`, `hairColor`, `eyes`, `top`, `bottom`, `hatColor` | Colour lists. Each entry: `id`, `hex` (the colour) and `name` (read aloud and shown beside the row) |
| `body`, `hair`, `outfit`, `hat`, `glasses` | Style lists. Each entry: `id` and `name`. The `id` must match a part drawn by `tools/art/make_hero_parts.py` (or `none`) |
| `presets` | The ready-made heroes on the *Choose your hero* screen: one id for each of the lists above |
| `quips` | The jokes shown after *Mix it up!* and *Surprise me!* |

```json
{"id": "teal", "hex": "#2a9d8f", "name": {"en": "Teal", "fr": "Turquoise"}}
{"id": "hijab", "name": {"en": "Hijab", "fr": "Hijab"}, "keep": true}
```

- **Adding or changing a colour** needs only a new line here: no art and no code.
- **Adding a style** (a new hairstyle or hat) needs a new part in `tools/art/make_hero_parts.py` too.
- **`"keep": true`** marks a choice that is part of who a player is (wheelchair, hijab, turban).
  *Mix it up!* never adds one and never takes one away.
- **Order matters for old saves:** the first four `presets` are the four heroes from before the
  maker. Add new heroes at the end.
- Skin tones are named *Tone 1* to *Tone 8* on purpose (no comparisons to food or objects).
- A save keeps only the ids (`"look": {"hair": "curly", "top": "teal", ...}`): no personal data.
- Keep the jokes kind. They are about pixels, frogs and chickens, never about how someone looks.

## Maps

Maps are Tiled files (`.tmj`) in `/maps`. Objects on the `objects` layer:

| Type | Properties | What it is |
|---|---|---|
| `spawn` | | Where a new player starts |
| `npc` | `npc` (id in content), `sprite` (row in `npcs.png`), `sheet` (`villagers` to use a row of `villagers.png` instead), `route` and `walkFlag` (optional, see below) | A person |
| `sign` | `dialogue` (node id), or `dialogues` (several node ids, comma-separated: one each time, in turn), `label` (id in `labels`) | Something to read or look at |
| `gate` | `area` (1 to 7), `openTile`, `closedTile`, `dialogue` (said when open; default `gate_open`), `closedDialogue` (default `gate_closed`) | A gate to a content area. It is open when `src/scenes/dungeons.js` says so: the dungeon is built and its `opensAfter` flag is set, or the teacher turned on *Every gate open* |
| `talk` | `target` (another object's name) | Talking here talks to the target (e.g. across a counter) |
| `door` | `flag` (opens when set; `a,b` means all of them), `w`, `h`, `dialogue` (said when closed), `closed`, `closedTop` (tiles), `ring` | A door that opens with the story. With `ring: true` it is a ringing bell (Dungeon 1): while closed and on screen it rings every couple of seconds (a floating note), says *A bell is ringing nearby* to a screen reader once, and pulls the walking player gently toward it (not with *Reduce motion*). Its `dialogue` sets the flag that silences it |
| `chest` | `flag` (set when opened), `dialogue` (usually with a `give:` action), `closedTile`, `openTile` (optional tile numbers) | A treasure chest |
| `keystone` | `group`, `order` (1, 2, 3…), `flag` (set when the group is pressed in order), `resetDialogue`, `doneDialogue` | A floor stone to step on |
| `trace` | `fx` (frame of `fx.png`) | A glowing trace on the floor. With `lantern: true` it also works outdoors: it only shows near a player who carries the lantern (`lantern: "search_lens"`: near a player who carries the Search Lens) |
| `critter` | `kind` (row in `critters.png`), `move` (`roam`, `swim`, `flutter` or `still`), `range` (tiles from home), `dialogue` / `dialogues`, `label` | An animal. It wanders a little (not when *Reduce motion* is on) and can be looked at |
| `exit` | `to` (scene), `spawn` (spawn name there) | Walking onto it goes to another place |
| `deco` | `tile`, `layer` (`ground` or `structures`) | Changes a tile, usually with `ifFlag` (the village grows) |

Any object can also have `ifFlag` / `ifNotFlag` (only there when a flag is or is not set) and
`lantern: true` (only seen and used inside the lantern's light). `lantern` can also name another
item, like `"search_lens"` in Dungeon 4: the object is only seen and used near a player who carries
it. A `sign` with `fx` shows that picture on top (the Search Lens's glint). A `spawn` can have `facing`.

An `npc` with `route` (moves in tiles, like `"R5,U3"`: right 5, then up 3) and `walkFlag` walks
that route once, the moment the flag is set (Bolt walking to a button after a program is solved),
and stands at the end of it from then on. With *Reduce motion* on, it is there at once.

The village uses the tileset `assets/tiles/hub.png` (the first 25 tiles are the same as
`village.png`; the rest are drawn by `tools/art/make_village_art.py`, which also draws the
villagers and the animals).

Tiles with the `collides` property block walking. The maps are made by `tools/art/make_hub_map.py`,
`tools/art/make_area2_map.py` and `tools/art/make_area7_map.py`; once someone edits a map in Tiled,
stop running its script. Dungeon 7 uses its own tileset, `assets/tiles/foundry.png` (the 25 dungeon
tiles in foundry colours, plus conveyors, gear walls, buttons, workbenches, crates and consoles).
Dungeon 1 uses `assets/tiles/arcade.png` (the dungeon tiles in neon colours, plus bells, arcade
cabinets, a wall of video screens, a recycling bin, a forge, a repair bench, neon carpet, theatre
seats, popcorn, the big screen and a pile of old electronics), and its map is made by
`tools/art/make_area1_map.py`. Dungeon 6 uses `assets/tiles/lighthouse.png` (the dungeon tiles in
whitewash and sea colours, plus water, sand, a pier, signal lamps dark and lit, Omar's switchboard,
the tool desk, pigeonholes, Lila's workbench, bottles, rocks, mailbags, the recycling bin with the
chain note, the great lamp dark and lit, and the Parrot's perch), and its map is made by
`tools/art/make_area6_map.py`. A signal lamp is a `sign` on a lamp tile plus a `deco` with the lit
tile and `ifFlag` (the lamp's puzzle flag), so it lights up when its message is sent.
Dungeon 5 uses `assets/tiles/treehouse.png` (the dungeon tiles in warm wood and leaf colours, plus
the forest canopy, deck planks, a rope bridge, team boards blank and glowing, laptops, the class
wall, Ravi's map table, a camera, the guest book, beanbags, paint pots, the treetop lift closed and
open, and the great screen dark and lit), and its map is made by `tools/art/make_area5_map.py`.
A team board works like a signal lamp (a `sign` plus a glowing `deco` with `ifFlag`). The lift is
a `door` whose `closed`, `closedTop` and `openTile` are the lift tiles.
Dungeon 4 uses `assets/tiles/archive.png` (the dungeon tiles in library wood and brick red, plus
bookcases, a red carpet runner, the card catalogue, the Sorting Chest closed and open, the name
board blank and lit, the Sky Window, the search computer, the tutorial screens, the help desk, the
Who Knows What board, the paper hoard and its sorted folders, the dragon's bed, reading tables and
the round vault door closed and open), and its map is made by `tools/art/make_area4_map.py`. The
Sorting Chest, the name board and the hoard work like a signal lamp (a `sign` plus a `deco` with
`ifFlag`); the round vault is a 4-tile `door`.

Dungeon 3 uses `assets/tiles/workshop.png` (the dungeon tiles in teal brick and steel, plus gadget
shelves, workbenches, the Gadget Bench, the noisy speaker, three icon frames, the tiny plaque small
and zoomed, the big browser screen, the helper kiosk off and on, the sign-in pad, the robot desk,
the device table, control panels blinking and fixed, floor cables you can walk over, the gear door
closed and open, a parts bin and a tool rack), and its map is made by `tools/art/make_area3_map.py`.
The workshop is `dark` with `lightAfter: "glove_bright"`: the lights come on for good once Nadia's
brightness question is answered. The noisy speakers are a 2-tile `door` with `ring: true` (like
Dungeon 1's bells) that opens with `d3_mute_done`; the plaques, the kiosk and the control panels
work like a signal lamp; the gear door is a 4-tile `door`.

### Adding a dungeon

Every dungeon shares one scene class (`src/scenes/Dungeon.js`). To add one:

1. Add a line to `DUNGEONS` in `src/scenes/dungeons.js`: area number, scene key (`Dungeon1`),
   content file, map, tileset, music, `dark` (lantern darkness; with `lightAfter`, a flag that turns
   the lights on for good, as the brightness switch does in Dungeon 3), the intro node played on the first
   visit, and `opensAfter` (the flag that opens its village gate, for example `area7_done`).
2. Add the content file (`content/area1.json`) to `src/systems/contentFiles.js`, the map to
   `/maps`, the tileset to `assets/tiles/` (and to `tools/build-artifact.mjs`), and
   `strings.area1.place` (the place name) to `ui.json`.
3. In `tools/art/make_hub_map.py`, give the gate its `dialogue` / `closedDialogue`, and add a
   `from_dungeon1` spawn in front of it.
4. Append the new puzzle families, reflections, items and achievements to the end of
   `progress.json`, and add the file to `FILES` in `tests/cards.mjs`.

5. New people need a row in `NPCS` (`tools/art/make_placeholder_art.py`) and `NPC_ROWS` in
   `src/scenes/Preload.js`. People's ids should be new across all files (the co-create card finds
   a teammate's name by id in any file).
