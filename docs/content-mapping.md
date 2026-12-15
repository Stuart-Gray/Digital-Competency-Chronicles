# Content mapping: element ↔ place ↔ puzzle

Keep this file up to date whenever a puzzle is added or changed.

Element codes follow the order of the elements on each Ministry sheet (the sheets do not number them).
Titles below are the Ministry's own wording from the English and French sheets.

## Elements

| Code | Sheet | Element (EN) | Élément (FR) | DCF dimensions |
|---|---|---|---|---|
| 1a | 1 | Recognize the social impacts of digital technology | Reconnaître des répercussions sociales du numérique | D1, D11 |
| 1b | 1 | Recognize the environmental impacts of digital technology | Reconnaître des répercussions environnementales du numérique | D1, D11 |
| 1c | 1 | Understand the factors that influence digital habits | Comprendre des facteurs influençant les habitudes numériques | D1, D11 |
| 2a | 2 | Understand digital identity | Comprendre l’identité numérique | D1, D11 |
| 2b | 2 | Understand personal information | Comprendre les renseignements personnels | D1, D11 |
| 2c | 2 | Understand online privacy protection | Comprendre la protection de la vie privée en ligne | D1, D11 |
| 3a | 3 | Understand digital tools and hardware components | Comprendre les outils numériques et les composantes matérielles | D2, D3, D8 |
| 3b | 3 | Understand the basic features of digital tools | Comprendre les fonctionnalités de base d’outils numériques | D2, D3, D8 |
| 4a | 4 | Develop organizational skills | Développer des habiletés liées à l’organisation | D2, D9 |
| 4b | 4 | Apply troubleshooting strategies | Appliquer des stratégies de dépannage | D2, D9 |
| 5a | 5 | Use a digital tool to interact and co-create | Utiliser un outil numérique afin d’interagir et de cocréer | D5 |
| 6a | 6 | Explore digital communication channels for interaction | Explorer des canaux de communication numérique pour interagir | D6 |
| 6b | 6 | Understand the impact of digital behaviours | Comprendre l’impact des comportements numériques | D6 |
| 7a | 7 | Integrate various multimodal elements into a production | Intégrer différents éléments modaux dans une production | D7, D10, D12 |
| 7b | 7 | Get started with computational thinking | Initier à la pensée informatique | D7, D10, D12 |

Titles checked against the English and French sheets on 6 November 2026.

## Puzzles

| Puzzle id | Place | Type | Cycle | Element | Sheet application (EN) | Application (FR) |
|---|---|---|---|---|---|---|
| `fixer_steps_c2` | Hub, Théo's Fix-it shop | sequence | 2 | 4b | Establish a troubleshooting procedure for the group. | Établir une procédure de dépannage en groupe. |
| `fixer_steps_c3` | Hub, Théo's Fix-it shop | sequence | 3 | 4b | Establish a troubleshooting procedure for the group. | Établir une procédure de dépannage en groupe. |
| `fixer_first_try_c2` | Hub, Théo's Fix-it shop | choice | 2 | 4b | Identify the steps to take to solve a technical problem in a given scenario, such as when an application stops responding. | Identifier l’action à entreprendre dans une mise en situation pour résoudre un problème technique, par exemple si l’application ne répond plus. |
| `fixer_first_try_c3` | Hub, Théo's Fix-it shop | choice | 3 | 4b | Identify the steps to take to solve a technical problem in a given scenario, such as when an application stops responding. | Identifier l’action à entreprendre dans une mise en situation pour résoudre un problème technique, par exemple si l’application ne répond plus. |

### The village's side quests (Framework dimensions 1 and 2, `content/hub.json`)

The Digital Competency Framework names two dimensions as central to all the others: **dimension 1, Exercising ethical citizenship in the digital age** (*Agir en citoyen éthique à l’ère du numérique*) and **dimension 2, Developing and mobilizing technological skills** (*Développer et mobiliser ses habiletés technologiques*). The village is where the player practises both by helping neighbours with everyday problems. Each side quest lists its dimension (`dcf`), its sheet element and its puzzle families in the `quests` block of `hub.json`. Dimension 1 quests use sheet 1 (social and environmental impacts, digital habits); dimension 2 quests use sheets 3 and 4 (hardware, basic features, organization, troubleshooting).

Two villagers need a hand at the start (three with Théo). The others are unlocked by the Dungeon 2 badge pieces ("Unlocked" below), but they **move in one at a time**: a new neighbour only arrives when fewer than two are still waiting for help (`questsAtOnce` in `hub.json`), either when the player comes home or a moment after the player has helped someone. So a player who finishes the whole temple in one go does not come home to six new requests; the village fills up as the player helps, and there are never more than two speech bubbles after the start. The garden is ready to pick once the player has helped Fern.

| Quest | Title (EN / FR) | Villager | Dimension | Element | Puzzle families | Unlocked |
|---|---|---|---|---|---|---|
| `q_fixit` | Théo's frozen app / L’application gelée de Théo | Théo | D2 Technological skills | 4b | `fixer_steps`, `fixer_first_try` | From the start |
| `q_sound` | Gus and the silent video / Gus et la vidéo muette | Gus | D2 Technological skills | 3a | `gus_parts`, `gus_volume` | From the start |
| `q_kind` | Kind words on the village board / Des mots gentils sur le babillard | Noor | D1 Ethical citizenship | 1a | `noor_board` | From the start |
| `q_files` | Zoé's lost poster / L’affiche perdue de Zoé | Zoé | D2 Technological skills | 4a | `zoe_files` | After the Lantern of Traces (first step into Dungeon 2) |
| `q_green` | Fern's garden sign / L’affiche du jardin de Fern | Fern | D1 Ethical citizenship | 1b | `fern_energy` | After the Hall of Traces |
| `q_real` | Sami and the giant duck / Sami et le canard géant | Sami | D1 Ethical citizenship | 1a | `sami_image`, `sami_share` | After the Vault of Keys |
| `q_wifi` | Pip's stuck email / Le courriel coincé de Pip | Pip | D2 Technological skills | 3a | `pip_network` | After the Window Gallery |
| `q_ding` | Bruno and the dinging game / Bruno et le jeu qui sonne | Bruno | D1 Ethical citizenship | 1c | `bruno_notify` | After the Digital Identity Badge |
| `q_voice` | Rosa's talking tablet / La tablette parlante de Rosa | Rosa | D2 Technological skills | 3b | `rosa_voice` | After the Digital Identity Badge |

| Puzzle id | Place | Type | Cycle | Element | Sheet application (EN) | Application (FR) |
|---|---|---|---|---|---|---|
| `gus_parts_c2` | Plaza, Gus's bench | match | 2 | 3a | Identify the external components of a digital device, such as the screen, mouse and keyboard. | Identifier les périphériques d’un outil numérique, tels que l’écran, la souris et le clavier. |
| `gus_parts_c3` | Plaza, Gus's bench | match | 3 | 3a | Identify the external components of a digital device, such as the screen, mouse and keyboard. | Identifier les périphériques d’un outil numérique, tels que l’écran, la souris et le clavier. |
| `gus_volume_c2` | Plaza, Gus's bench | choice | 2 | 3a | Adjust simple hardware settings, such as the speaker volume. | Ajuster des réglages matériels simples, comme régler le volume du haut-parleur. |
| `gus_volume_c3` | Plaza, Gus's bench | choice | 3 | 3a | Adjust simple hardware settings, such as the speaker volume. | Ajuster des réglages matériels simples, comme régler le volume du haut-parleur. |
| `noor_board_c2` | Plaza, Noor at the village board | sort | 2 | 1a | Compare examples of digital practices to identify which ones have beneficial effects on themselves and others. | Comparer des exemples d’usages numériques pour identifier lesquels ont des effets bénéfiques sur lui et sur ses pairs. |
| `noor_board_c3` | Plaza, Noor at the village board | sort | 3 | 1a | Compare examples of digital practices to identify which ones have beneficial effects on themselves and others. | Comparer des exemples d’usages numériques pour identifier lesquels ont des effets bénéfiques sur lui et sur ses pairs. |
| `zoe_files_c2` | By the pond, Zoé's cart | choice | 2 | 4a | Save a file with a meaningful name and ask a peer to find it. | Enregistrer un fichier avec un nom significatif et demander à un pair de le retrouver. |
| `zoe_files_c3` | By the pond, Zoé's cart | sequence | 3 | 4a | Save a file with a meaningful name and ask a peer to find it. | Enregistrer un fichier avec un nom significatif et demander à un pair de le retrouver. |
| `fern_energy_c2` | Community garden, Fern | sort | 2 | 1b | Identify actions that reduce the environmental impact of their use of digital technology. | Identifier des gestes qui diminuent les répercussions de son usage du numérique sur l’environnement. |
| `fern_energy_c3` | Community garden, Fern | match | 3 | 1b | Identify and explain the stages of the life cycle of a digital device, from design to the end of its useful life, as well as the environmental impact. | Identifier et expliquer les étapes du cycle de vie d’un appareil numérique, de sa conception à sa fin de vie utile, ainsi que les répercussions sur l’environnement. |
| `sami_image_c2` | Kite tree, Sami | spot | 2 | 1a | Examine and discuss an image produced by generative artificial intelligence (GenAI) provided by their teacher. Ask themselves, for example: Is this real? How might this image influence other people? | Observer une image générée par l’intelligence artificielle générative (IAG) fournie par son enseignante ou son enseignant et en discuter. Se demander, par exemple : est-ce réel? Comment cette image peut-elle influencer les autres? |
| `sami_image_c3` | Kite tree, Sami | spot | 3 | 1a | Examine and discuss an image produced by generative artificial intelligence (GenAI) provided by their teacher. Ask themselves, for example: Is this real? How might this image influence other people? | Observer une image générée par l’intelligence artificielle générative (IAG) fournie par son enseignante ou son enseignant et en discuter. Se demander, par exemple : est-ce réel? Comment cette image peut-elle influencer les autres? |
| `sami_share_c2` | Kite tree, Sami | choice | 2 | 1a | Examine and discuss an image produced by generative artificial intelligence (GenAI) provided by their teacher. Ask themselves, for example: Is this real? How might this image influence other people? | Observer une image générée par l’intelligence artificielle générative (IAG) fournie par son enseignante ou son enseignant et en discuter. Se demander, par exemple : est-ce réel? Comment cette image peut-elle influencer les autres? |
| `sami_share_c3` | Kite tree, Sami | choice | 3 | 1a | Examine and discuss an image produced by generative artificial intelligence (GenAI) provided by their teacher. Ask themselves, for example: Is this real? How might this image influence other people? | Observer une image générée par l’intelligence artificielle générative (IAG) fournie par son enseignante ou son enseignant et en discuter. Se demander, par exemple : est-ce réel? Comment cette image peut-elle influencer les autres? |
| `pip_network_c2` | Mail stall, Pip | spot | 2 | 3a | Determine whether a digital device is connected to a network. | Reconnaître si l’outil numérique est connecté ou non à un réseau. |
| `pip_network_c3` | Mail stall, Pip | spot | 3 | 3a | Determine whether a digital device is connected to a network. | Reconnaître si l’outil numérique est connecté ou non à un réseau. |
| `bruno_notify_c2` | Bakery, Bruno | choice | 2 | 1c | Identify strategies to minimize influencing factors, such as turning off sound notifications. | Identifier des stratégies qui lui permettent d’atténuer des facteurs d’influence, par exemple enlever les notifications sonores. |
| `bruno_notify_c3` | Bakery, Bruno | sort | 3 | 1c | Recognize the technological mechanisms that shape and guide their digital consumption, such as notifications and recommendation algorithms. | Reconnaître des mécanismes technologiques façonnant et orientant sa consommation du numérique, comme des notifications et des algorithmes de recommandation. |
| `rosa_voice_c2` | Pond, Rosa | match | 2 | 3b | Use assistive features, such as text-to-speech or voice dictation, to support text comprehension or production. | Utiliser des fonctions d’aide, par exemple la synthèse vocale ou la dictée vocale, pour soutenir sa compréhension ou sa production de textes. |
| `rosa_voice_c3` | Pond, Rosa | match | 3 | 3b | Use assistive features, such as text-to-speech or voice dictation, to support text comprehension or production. | Utiliser des fonctions d’aide, par exemple la synthèse vocale ou la dictée vocale, pour soutenir sa compréhension ou sa production de textes. |

Notes on the side quests:

- **Wording.** Every `application` above is the Ministry's own wording from the English and French sheets (sheets 1, 3 and 4). Prompts, hints and villager lines borrow the sheets' vocabulary (for example "speaker volume", "connected to a network", "meaningful name", "sound notifications", "text-to-speech", "voice dictation"; in French « haut-parleur », « connecté à un réseau », « nom significatif », « notifications sonores », « synthèse vocale », « dictée vocale »).
- **Cycles.** Cycle 2 versions are short and concrete (3 or 4 items, one idea at a time, hints that point straight at the answer). Cycle 3 versions add a step of reasoning from the sheet's Cycle 3 column: Zoé's files become a save-and-find procedure, Fern's sign becomes the life cycle of a device, Bruno's phone becomes sorting the mechanisms that pull attention (notifications, autoplay, recommendations), and Pip's tablet adds airplane mode to the Wi-Fi sign.
- **AI.** Sami's quest is the sheet 1a application on a GenAI image ("Is this real? How might this image influence other people?"). The picture is drawn by the game (a duck bigger than a house, with three legs, under two suns); no AI service is used. Rosa's quest presents text-to-speech and voice dictation as helpers the tablet already has, the same Read&Write kind of tools students use in class.
- **Framework fit.** Dimension 1 quests ask about effects on oneself, on others and on the environment (Noor, Fern, Sami, Bruno). Dimension 2 quests ask the player to know the parts and features of a device and to solve a technical problem independently (Gus, Zoé, Pip, Rosa, Théo). Théo's Fix-it task is now counted as the first dimension 2 side quest (`q_fixit`); its puzzles did not change.
- **No scores.** A finished quest adds a line to the journal ("People you helped"), nothing else. The journal never lists what is not done.

### Dungeon 2: the Temple of Traces (sheet 2, `content/area2.json`)

Order of play: Atrium (Lumi gives the Lantern of Traces) → Hall of Traces (2a) → Vault of Keys (2b) → Window Gallery (2c) → Mask Hall (final room, one trick per element). Each wing ends with a chest holding one piece of the badge; the pieces open the next door.

| Puzzle id | Place | Type | Cycle | Element | Sheet application (EN) | Application (FR) |
|---|---|---|---|---|---|---|
| `d2_traces_c2` | Hall of Traces, Juno | match | 2 | 2a | Recognize situations where an online action reveals information about a person, even unintentionally. | Reconnaître des situations où une action en ligne donne des informations sur une personne, même sans qu’on le veuille. |
| `d2_traces_c3` | Hall of Traces, Juno | match | 3 | 2a | Recognize situations where an online action reveals information about a person, even unintentionally. | Reconnaître des situations où une action en ligne donne des informations sur une personne, même sans qu’on le veuille. |
| `d2_vanishing_c2` | Hall of Traces, the board | predict | 2 | 2a | Explain what can happen after they post something, even if they delete it later. | Expliquer ce qui peut arriver après avoir publié quelque chose, même si on l’efface ensuite. |
| `d2_vanishing_c3` | Hall of Traces, the board | predict | 3 | 2a | Explain what can happen after they post something, even if they delete it later. | Expliquer ce qui peut arriver après avoir publié quelque chose, même si on l’efface ensuite. |
| `d2_profile_c2` | Hall of Traces, the mirror | choice | 2 | 2a | Choose an image that doesn’t show their face or create an avatar as their profile picture. | Choisir une image qui ne montre pas son visage ou se créer un avatar comme photo de profil. |
| `d2_profile_c3` | Hall of Traces, the mirror | choice | 3 | 2a | Choose an image that doesn’t show their face or create an avatar as their profile picture. | Choisir une image qui ne montre pas son visage ou se créer un avatar comme photo de profil. |
| `d2_personal_c2` | Vault of Keys, Kai | sort | 2 | 2b | In certain situations or examples, identify what constitutes personal information and decide whether or not it can be shared. | Identifier, à partir de situations ou d’exemples, ce qui est une information personnelle et décider si elle peut être partagée ou non. |
| `d2_personal_c3` | Vault of Keys, Kai | sort | 3 | 2b | In certain situations or examples, identify what constitutes personal information and decide whether or not it can be shared. | Identifier, à partir de situations ou d’exemples, ce qui est une information personnelle et décider si elle peut être partagée ou non. |
| `d2_request_c2` | Vault of Keys, Kai (a message) | choice | 2 | 2b | Recognize messages or requests seeking personal information and explain what to do in such cases. | Reconnaître des messages ou des demandes qui visent à obtenir des informations personnelles et dire quoi faire dans ce cas. |
| `d2_request_c3` | Vault of Keys, Kai (a message) | choice | 3 | 2b | Recognize messages or requests seeking personal information and explain what to do in such cases. | Reconnaître des messages ou des demandes qui visent à obtenir des informations personnelles et dire quoi faire dans ce cas. |
| `d2_password_c2` | Vault of Keys, Kai | sort | 2 | 2b | Compare an easy-to-guess password with a harder-to-guess password for protecting personal information. | Comparer un mot de passe facile à deviner à un mot de passe plus difficile à deviner pour protéger des informations personnelles. |
| `d2_password_c3` | Vault of Keys, Kai | sort | 3 | 2b | Compare an easy-to-guess password with a harder-to-guess password for protecting personal information. | Comparer un mot de passe facile à deviner à un mot de passe plus difficile à deviner pour protéger des informations personnelles. |
| `d2_photo_c2` | Window Gallery, the easel | spot | 2 | 2c | Identify elements in an image that reveal personal information and explain what could be hidden or not shown. | Repérer dans une image des éléments qui révèlent des informations personnelles et dire ce qu’on pourrait cacher ou éviter de montrer. |
| `d2_photo_c3` | Window Gallery, the easel | spot | 3 | 2c | Identify elements in an image that reveal personal information and explain what could be hidden or not shown. | Repérer dans une image des éléments qui révèlent des informations personnelles et dire ce qu’on pourrait cacher ou éviter de montrer. |
| `d2_access_c2` | Window Gallery, Nova | sort | 2 | 2c | Recognize access requests (e.g. camera, microphone, location) and determine whether access should be granted or whether to ask for help. | Reconnaître des demandes d’accès (ex. : caméra, micro, localisation) et dire si elles devraient être acceptées ou s’il faudrait demander de l’aide. |
| `d2_access_c3` | Window Gallery, Nova | sort | 3 | 2c | Recognize access requests (e.g. camera, microphone, location) and determine whether access should be granted or whether to ask for help. | Reconnaître des demandes d’accès (ex. : caméra, micro, localisation) et dire si elles devraient être acceptées ou s’il faudrait demander de l’aide. |
| `d2_camera_c2` | Window Gallery, the laptop | predict | 2 | 2c | Recognize when a camera and microphone are active in order to decide whether it is appropriate to leave them on. | Reconnaître quand une caméra et un micro sont actifs afin de décider s’il est approprié de les laisser ouverts. |
| `d2_camera_c3` | Window Gallery, the laptop | predict | 3 | 2c | Recognize when a camera and microphone are active in order to decide whether it is appropriate to leave them on. | Reconnaître quand une caméra et un micro sont actifs afin de décider s’il est approprié de les laisser ouverts. |
| `d2_boss1_c2` | Mask Hall, Mask Merchant (trick 1) | choice | 2 | 2b | Recognize messages or requests seeking personal information and explain what to do in such cases. | Reconnaître des messages ou des demandes qui visent à obtenir des informations personnelles et dire quoi faire dans ce cas. |
| `d2_boss1_c3` | Mask Hall, Mask Merchant (trick 1) | choice | 3 | 2b | Explain what can happen to a person or a group if personal information is shared without permission. | Expliquer ce qui peut arriver à une personne ou à un groupe si des informations personnelles sont partagées sans permission. |
| `d2_boss2_c2` | Mask Hall, Mask Merchant (trick 2) | choice | 2 | 2a | Explain what can happen after they post something, even if they delete it later. | Expliquer ce qui peut arriver après avoir publié quelque chose, même si on l’efface ensuite. |
| `d2_boss2_c3` | Mask Hall, Mask Merchant (trick 2) | choice | 3 | 2a | Explain what can happen after they post something, even if they delete it later. | Expliquer ce qui peut arriver après avoir publié quelque chose, même si on l’efface ensuite. |
| `d2_boss3_c2` | Mask Hall, Mask Merchant (trick 3) | choice | 2 | 2c | Recognize access requests (e.g. camera, microphone, location) and determine whether access should be granted or whether to ask for help. | Reconnaître des demandes d’accès (ex. : caméra, micro, localisation) et dire si elles devraient être acceptées ou s’il faudrait demander de l’aide. |
| `d2_boss3_c3` | Mask Hall, Mask Merchant (trick 3) | choice | 3 | 2c | Determine, in a given situation, whether it is better to share or keep private information such as a photo of one’s home showing the address, a person’s full name or a favourite pet. | Dire, dans une situation donnée, s’il est préférable de partager ou de garder privée une information telle qu’une photo de la maison avec adresse, un nom complet ou un animal préféré. |

Notes on the Dungeon 2 puzzles:

- Cycle 2 versions use the class message board, a classroom reading app, a cousin's photo and the class tablet, with 3 or 4 items and hints that point straight at the answer. Cycle 3 versions use the class blog and group chat, an online game account, a friend's photo run through an AI cartoon filter, and up to 6 items, with hints that give a clue to think about. Cycle 2 text is written at about a Grade 2 reading level and Cycle 3 text at about Grade 4.5 ([cycle language standard](cycle-language.md)). Which cycle gets which idea follows the [WQSB Progression of Learning](https://edtech.westernquebec.ca/resources/progression/#elementary).
- The Cycle 3 final room uses the sheet 2b application about sharing someone's information without permission (trick 1) and the 2c application about keeping a house photo or full name private (trick 3), so Cycle 3 meets every application on the sheet at least once.
- The final room's three tricks are a chain of `choice` puzzles on purpose (build plan 5.5, rule 5). They are marked `"finale": true`, so the variety check skips them.
- Sort puzzles accept more than one box when more than one answer is reasonable (for example "Ask an adult first" is always accepted alongside "Keep private" or "Don't allow"), so a careful answer is never marked as a mistake.

World puzzles (no element, for pacing): the hidden door in the Hall of Traces (only the lantern shows it, after Juno's traces are matched) and the three key stones in the Vault of Keys (the lantern shows one, two and three footprints beside them).

### Dungeon 7: the Robot Foundry (sheet 7, `content/area7.json`)

Order of play: Foundry Hall (Tink gives the Command Scroll; Bolt, the helper robot, does exactly what he is told) → Program Floor (7b) → Debug Den (7b) → Studio (7a) → Copycat Gallery (final room, one trick per idea). Each wing ends with a chest holding one gear of the Creator Badge; each gear opens the next wing, and all three open the gallery. Bolt walks to a floor button when a program is solved (the Program Floor's back door, then the Debug Den's vault).

| Puzzle id | Place | Type | Cycle | Element | Sheet application (EN) | Application (FR) |
|---|---|---|---|---|---|---|
| `d7_steps_c2` | Program Floor, Rivet | sequence | 2 | 7b | Create a sequence of simple, step-by-step instructions for a peer to complete a non-digital task, such as taking an object to a specific location in the classroom. | Créer une suite d’instructions simples et ordonnées permettant à un pair de réaliser une tâche qui n’est pas numérique, par exemple aller porter un objet à un endroit précis dans la classe. |
| `d7_steps_c3` | Program Floor, Rivet | sequence | 3 | 7b | Create a sequence of simple, step-by-step instructions for a peer to complete a non-digital task, such as taking an object to a specific location in the classroom. | Créer une suite d’instructions simples et ordonnées permettant à un pair de réaliser une tâche qui n’est pas numérique, par exemple aller porter un objet à un endroit précis dans la classe. |
| `d7_path_c2` | Program Floor, the console | program (build) | 2 | 7b | Anticipate the result of a series of instructions and modify the sequence, if necessary, to achieve the desired result. For example, drawing a red square. | Anticiper le résultat d’une série d’instructions et modifier la séquence, si nécessaire, afin d’atteindre le résultat voulu, par exemple dessiner un carré rouge. |
| `d7_path_c3` | Program Floor, the console | program (build) | 3 | 7b | Anticipate the result of a series of instructions and modify the sequence, if necessary, to achieve the desired result. For example, drawing a red square. | Anticiper le résultat d’une série d’instructions et modifier la séquence, si nécessaire, afin d’atteindre le résultat voulu, par exemple dessiner un carré rouge. |
| `d7_loop_c2` | Program Floor (back room), the painting robot | predict | 2 | 7b | Watch an animation from a digital resource provided by the teacher and identify the actions or sequences that repeat. | Observer une animation issue d’une ressource numérique proposée et repérer les actions ou séquences qui se répètent. |
| `d7_loop_c3` | Program Floor (back room), the painting robot | predict | 3 | 7b | Watch an animation from a digital resource provided by the teacher and identify the actions or sequences that repeat. | Observer une animation issue d’une ressource numérique proposée et repérer les actions ou séquences qui se répètent. |
| `d7_predict_c2` | Debug Den, the board | program (predict) | 2 | 7b | Anticipate the result of a series of instructions and modify the sequence, if necessary, to achieve the desired result. For example, drawing a red square. | Anticiper le résultat d’une série d’instructions et modifier la séquence, si nécessaire, afin d’atteindre le résultat voulu, par exemple dessiner un carré rouge. |
| `d7_predict_c3` | Debug Den, the board | program (predict) | 3 | 7b | Anticipate the result of a series of instructions and modify the sequence, if necessary, to achieve the desired result. For example, drawing a red square. | Anticiper le résultat d’une série d’instructions et modifier la séquence, si nécessaire, afin d’atteindre le résultat voulu, par exemple dessiner un carré rouge. |
| `d7_errors_c2` | Debug Den, the workbench | sort | 2 | 7b | Identify the incorrect instruction in a sequence when it does not produce the expected result. | Identifier l’instruction erronée dans une séquence lorsque celle-ci ne permet pas d’obtenir le résultat attendu. |
| `d7_errors_c3` | Debug Den, the workbench | sort | 3 | 7b | Identify the incorrect instruction in a sequence when it does not produce the expected result. | Identifier l’instruction erronée dans une séquence lorsque celle-ci ne permet pas d’obtenir le résultat attendu. |
| `d7_fix_c2` | Debug Den, the console | program (fix) | 2 | 7b | Identify the incorrect instruction in a sequence when it does not produce the expected result. | Identifier l’instruction erronée dans une séquence lorsque celle-ci ne permet pas d’obtenir le résultat attendu. |
| `d7_fix_c3` | Debug Den, the console | program (fix) | 3 | 7b | Identify the incorrect instruction in a sequence when it does not produce the expected result. | Identifier l’instruction erronée dans une séquence lorsque celle-ci ne permet pas d’obtenir le résultat attendu. |
| `d7_keywords_c2` | Studio, the computer | choice | 2 | 7a | Search for images using relevant keywords and incorporate them into a presentation to enhance it. | Rechercher des images à l’aide de mots-clés pertinents et les intégrer dans une présentation pour la bonifier. |
| `d7_keywords_c3` | Studio, the computer | choice | 3 | 7a | Search for images using relevant keywords and incorporate them into a presentation to enhance it. | Rechercher des images à l’aide de mots-clés pertinents et les intégrer dans une présentation pour la bonifier. |
| `d7_media_c2` | Studio, the easel | match | 2 | 7a | Integrate different multimodal elements into a narrative production: text, images or interactive content. | Intégrer différents éléments modaux dans une production narrative : texte, images ou contenu interactifs. |
| `d7_media_c3` | Studio, the easel | match | 3 | 7a | Use animation as a multimodal element to support understanding of a process or concept. | Utiliser l’animation comme élément modal pour soutenir la compréhension d’un processus ou d’une notion. |
| `d7_credit_c2` | Studio, the credits board | choice | 2 | 7a | Select multimodal elements from available libraries or resources to enhance their production. | Sélectionner des éléments modaux à partir de banques ou de ressources proposées afin d’enrichir sa production. |
| `d7_credit_c3` | Studio, the credits board | sort | 3 | 7a | Select multimodal elements from available libraries or resources to enhance their production. | Sélectionner des éléments modaux à partir de banques ou de ressources proposées afin d’enrichir sa production. |
| `d7_boss1_c2` | Copycat Gallery, the Copycat (trick 1) | choice | 2 | 7a | Select multimodal elements from available libraries or resources to enhance their production. | Sélectionner des éléments modaux à partir de banques ou de ressources proposées afin d’enrichir sa production. |
| `d7_boss1_c3` | Copycat Gallery, the Copycat (trick 1) | choice | 3 | 7a | Select multimodal elements from available libraries or resources to enhance their production. | Sélectionner des éléments modaux à partir de banques ou de ressources proposées afin d’enrichir sa production. |
| `d7_boss2_c2` | Copycat Gallery, the Copycat (trick 2) | choice | 2 | 7b | Identify the incorrect instruction in a sequence when it does not produce the expected result. | Identifier l’instruction erronée dans une séquence lorsque celle-ci ne permet pas d’obtenir le résultat attendu. |
| `d7_boss2_c3` | Copycat Gallery, the Copycat (trick 2) | choice | 3 | 7b | Identify the incorrect instruction in a sequence when it does not produce the expected result. | Identifier l’instruction erronée dans une séquence lorsque celle-ci ne permet pas d’obtenir le résultat attendu. |
| `d7_boss3_c2` | Copycat Gallery, the Copycat (trick 3) | choice | 2 | 7a | Select multimodal elements from available libraries or resources to enhance their production. | Sélectionner des éléments modaux à partir de banques ou de ressources proposées afin d’enrichir sa production. |
| `d7_boss3_c3` | Copycat Gallery, the Copycat (trick 3) | choice | 3 | 7a | Select multimodal elements from available libraries or resources to enhance their production. | Sélectionner des éléments modaux à partir de banques ou de ressources proposées afin d’enrichir sa production. |

Notes on the Dungeon 7 puzzles:

- **The `program` type** (new in v0.5.0, `src/systems/programPuzzle.js`) is the robot floor: *build* (tap commands, run, adjust), *fix* (one instruction is wrong: find it and replace it) and *predict* (tap where the robot will stop). The checker runs every program with the same robot as the game (`src/systems/robot.js`), so a puzzle that cannot be solved, or a "fix" with more than one wrong step, is refused.
- **Cycles, following the WQSB Progression for sheet 7.** Sequences, events and decomposition are owned by Grade 2, so Cycle 2 builds and fixes programs with arrows only (up, down, left, right) and spots the repeat in an animation. Loops, debugging and the imagine–create–test–improve cycle are owned by Grade 4, so Cycle 3 reinvests them in a harder setting: forward and turns (the robot's own point of view), a loop row with a repeat count, a staircase of gears that needs a loop, and a bug inside a loop. The sheet's own example, "drawing a red square", is the Cycle 3 painting robot.
- **The role of errors** (sheet 7 knowledge) is the Debug Den's sort (helpful and unhelpful ways to react when a program fails) and the Copycat's second trick.
- **Responsible use of content** (sheet 7 knowledge, "rules for the responsible use of digital content"): Cycle 2 asks before using a friend's drawing and writes who made it (credit to creators, Grade 2 to 5 in the Progression). Cycle 3 sorts resources into use with credit, ask first, or find something else, with a Creative Commons photo, a public-domain painting and an AI picture from the class tool (public domain and Creative Commons start in Grade 4; inspiration versus copying starts in Grade 5, which is the Copycat's third Cycle 3 trick).
- **AI.** Woven in, not a separate topic: the Cycle 3 credit sort says to name AI help, and the last Cycle 3 trick is an AI drawing "exactly like Mira's" passed off as original. No AI service is used.
- **Media.** Cycle 2 builds a narrative (a frog story with a title, a picture, a sound and an animation: the 7a narrative application). Cycle 3 builds a science presentation on the water cycle where the animation explains the process (the 7a animation application). Both searches (the keywords puzzle) find their pictures in the school's image library.
- The final room's three tricks are a chain of `choice` puzzles marked `"finale": true`, like Dungeon 2's.

## Thinking-time questions (reflections)

One short question after each part, answered by tapping (see `content-schema.md`, Thinking time).
Every option is a valid answer taken from the sheet's ideas for that element; none is "the right
one". The student then says how they feel about it (could explain it, still practising, would like
help). Both go to the Journal and, in a progress code, to the teacher dashboard.

| Family | File | Appears after | Element | Cycle 2 question | Cycle 3 question |
|---|---|---|---|---|---|
| `r_hub_fixit` | `hub.json` | Théo's Fix-it shop is done | 4b | My tablet works again! Next time something stops working, which step will help you most? | You followed a plan to repair my app. When a tool stops working for you, which part of the plan is the hardest to remember? |
| `r_hub_sound` | `hub.json` | Gus is helped | 3a | Which part of a device would you like to understand better? | Gus learned that each part of a device has its own job. Which part would you like to understand better? |
| `r_hub_kind` | `hub.json` | Noor is helped | 1a | Before you send a message, what helps you choose your words? | Before you post a comment or send a message, what helps you choose respectful words? |
| `r_hub_files` | `hub.json` | Zoé is helped | 4a | How do you find your work on a device? | Which strategy helps you find your work quickly on a device? |
| `r_hub_green` | `hub.json` | Fern is helped | 1b | Which habit could you try this week? | Devices use energy and materials from the earth. Which habit could you try this week? |
| `r_hub_real` | `hub.json` | Sami is helped | 1a | When you see a surprising picture online, what could you do first? | When you see a surprising image online, what could you do before you believe it or share it? |
| `r_hub_wifi` | `hub.json` | Pip is helped | 3a | What do you check when something will not load? | When a page or a message will not load, what do you check first? |
| `r_hub_ding` | `hub.json` | Bruno is helped | 1c | What pulls you back to a screen most often? | Many apps are designed to grab your attention. What pulls you back to a screen most often? |
| `r_hub_voice` | `hub.json` | Rosa is helped | 3b | Which helper would you like to try? | Accessibility tools can help everyone, not just some people. Which one would you like to try? |
| `r_2a` | `area2.json` | Hall of Traces chest (piece 1) | 2a | You saw how traces show things about a person. What will you do before you post something? | Your traces shape your digital identity, even after you delete a post. What will you remember the next time you post, like or comment? |
| `r_2b` | `area2.json` | Vault of Keys chest (piece 2) | 2b | Someone online asks for your name or your address. What will you do? | You sorted personal information, recognized a suspicious request and evaluated passwords. Which habit matters most to you right now? |
| `r_2c` | `area2.json` | Window Gallery chest (piece 3) | 2c | Photos, cameras and apps can show more than we think. What will you check from now on? | Protecting your privacy online depends on a few habits. Which one will you practise first? |
| `r_area2` | `area2.json` | The Digital Identity Badge | Sheet 2 (2a, 2b, 2c) | You earned the Digital Identity Badge! What would you tell a friend who is new online? | You earned the Digital Identity Badge! Which idea will you bring with you outside the game? |
| `r_7_program` | `area7.json` | Program Floor chest (gear 1) | 7b | Bolt followed your steps. When do you give steps to someone in real life? | Programs need precise steps in the right order. Where could precise instructions help you outside the game? |
| `r_7_debug` | `area7.json` | Debug Den chest (gear 2) | 7b | When something you make doesn't work, what will you do? | Errors are part of learning. What will you do the next time your work doesn't turn out as you expected? |
| `r_7_studio` | `area7.json` | Studio chest (gear 3) | 7a | Your story can have words, pictures and sounds. What would you add to your next story? | Before you use a picture or a song in your next project, what will you check? |
| `r_area7` | `area7.json` | The Creator Badge | Sheet 7 (7a, 7b) | You beat the Copycat! What will you remember most? | You earned the Creator Badge! Which idea will you use in your next digital project? |

## Flavour lines that are not puzzles

Some village dialogue touches sheet themes without being a puzzle, so it does not claim to cover an element:

- Rosa (pond): she is taking photos of the ducks with her tablet, then closes her apps, locks it and puts it in its case before crossing the bridge (device care near water; a "question to consider" on sheet 4, element 4a). After the Window Gallery she notices her house number in a duck photo and crops it out (a reminder of 2c, not a puzzle).
- Mika (gates): a teaser for the Lantern of Traces before Dungeon 2; once the player has the lantern, a line about likes and comments as traces (2a reminder).
- The well (four wishes, one each time), the village board (a note for whoever needs a hand right now), the floppy-disk statue (where the Save icon comes from), the mailbox, the scarecrow, the stump, and the signs on the empty lots that become the garden, the mail stall and the bakery: village life and jokes, tied to what is in front of the player. They are not puzzles.
- The animals (ducks, Pixel the cat, chickens, Pip's pigeon): a short funny line each. The pigeon carries "paper mail" (a wink at communication channels, sheet 6, not a puzzle).
- The secret grove: the Lantern of Traces shows duck tracks that lead through a thicket to a chest (a golden feather). It rewards exploring with the Dungeon 2 item and recalls that traces can be followed (2a reminder).
- Arrival scenes (`arrivals` in `hub.json`): one or two lines each time someone moves in, so the player knows who is new and where they are.
- Ada and Théo: point to the next thing to do (Théo's shop, the purple gate), and notice when the village grows after the Digital Identity Badge comes home.
- The Robot Foundry gate: after the Digital Identity Badge, a short arrival scene says the gate at the far right has opened. After the Creator Badge, Bolt moves into the village and tells a literal-minded joke each time (three in turn; the second unlocks *Bolt's friend*).
- Dungeon 7 signs: the Program Floor poster ("Robots do EXACTLY what you say"), the Debug Den poster (the 1947 moth, the first real computer bug), and the Copycat's copied paintings. Each has its own Cycle 2 and Cycle 3 wording.

Rule for all dialogue: what a character says must follow from where they are, what they are doing and how far the player has got. Characters change their lines with story flags (see `content-schema.md`, People), so nobody repeats advice the player has already acted on.
