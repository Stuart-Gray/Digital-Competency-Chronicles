"""Builds maps/area4.tmj, Dungeon 4 (Getting organized with digital technology), as a Tiled map.

Like make_area5_map.py: once someone edits the map in Tiled, stop running this script.

    python3 tools/art/make_area4_map.py

Rooms (see docs/content-mapping.md for the puzzles in each):
    Reading Room      start, Oona gives the Search Lens, the card catalogue, a secret shelf (Search Lens only),
                      exit back to the village
    Hall of Names     west wing (4a: meaningful names, the Sorting Chest, then upstairs the Find-It name board)
    Search Stacks     north wing (4a: the folder tree, the Sky Window (cloud storage), then the back stacks'
                      search computer)
    Help Desk Tower   east wing (4b: help routine, the tutorial screens, then the top room's Who Knows What board)
    Dragon's Hoard    final room, through the round vault door at the back of the tower

In each wing: the helper's puzzle, then a second puzzle that opens an inner door, then a third puzzle.
When the wing's three puzzles are done, the bookmark chest appears. The bookmark of one wing opens the
next wing; all three open the vault.
"""
import json
import os

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", ".."))
W, H, T = 46, 38, 16

# Tile indices: 0-24 as in make_area2_map.py (recoloured in archive.png), 25+ the archive's own
# (make_dungeon_art.py, ARCHIVE_EXTRA).
FLOOR, CRACKED, RUG, TOP, FACE, TORCH, DOOR, DOOR_OPEN, CRACK, PILLAR = 0, 1, 2, 3, 4, 5, 6, 7, 8, 9
STONE, STONE_DOWN, BOARD0, MIRROR, EASEL, CHEST, CHEST_OPEN, EXIT, WINDOW, SHELF = 10, 11, 12, 13, 14, 15, 16, 17, 18, 19
VAULT, PLANT, PLANKS, VFLOOR, TOP_EDGE = 20, 21, 22, 23, 24
(BOOKCASE, RUNNER, CATALOGUE, SORT_CHEST, SORT_CHEST_OPEN, NAME_BOARD, NAME_BOARD_LIT, SKY_WINDOW,
 SEARCH_PC, SCREENS, HELP_DESK, WHO_BOARD, PAPER_PILE, FOLDERS, DRAGON_BED, READING_TABLE,
 ROUND_VAULT, ROUND_VAULT_OPEN) = range(25, 43)
COLLIDES = [3, 4, 5, 6, 8, 9, 12, 13, 14, 15, 16, 18, 19, 20, 21, 24,
            25, 27, 28, 29, 30, 31, 32, 33, 34, 35, 36, 37, 38, 39, 40, 41]
EMPTY = -1
LENS = "search_lens"   # things only the Search Lens shows (like the lantern in Dungeon 2)

ground = [[EMPTY] * W for _ in range(H)]
struct = [[TOP] * W for _ in range(H)]
objects = []


def room(x0, y0, x1, y1, tile=FLOOR):
    for y in range(y0, y1 + 1):
        for x in range(x0, x1 + 1):
            ground[y][x] = tile
            struct[y][x] = EMPTY


def g(x, y, t):
    ground[y][x] = t


def s(x, y, t):
    struct[y][x] = t


def obj(name, typ, x, y, **props):
    o = {
        "id": len(objects) + 1, "name": name, "type": typ,
        "x": x * T + T / 2, "y": y * T + T / 2, "point": True,
        "width": 0, "height": 0, "rotation": 0, "visible": True,
    }
    if props:
        o["properties"] = [
            {"name": k, "type": "bool" if isinstance(v, bool) else "int" if isinstance(v, int) else "string", "value": v}
            for k, v in props.items()
        ]
    objects.append(o)


def lit_sign(name, x, y, tile, lit_tile, dialogue, done_flag, label):
    """A piece of furniture that changes once its puzzle is done (a deco that follows the flag)."""
    s(x, y, tile)
    obj(name, "sign", x, y, dialogue=dialogue, label=label)
    obj(name + "_lit", "deco", x, y, tile=lit_tile, ifFlag=done_flag)


# ---------------------------------------------------------------- rooms
room(18, 27, 29, 35)                 # Reading Room
room(3, 30, 15, 35)                  # Hall of Names, ground floor
room(3, 21, 15, 27, VFLOOR)          # Hall of Names, the name-board room upstairs (behind the back door)
room(16, 32, 17, 33)                 # passage Reading Room -> Hall of Names (always open)
room(18, 18, 29, 24)                 # Search Stacks
room(20, 13, 27, 15, VFLOOR)         # the back stacks (behind the back door)
room(32, 27, 43, 35)                 # Help Desk Tower, ground floor
room(35, 21, 43, 24, VFLOOR)         # the tower's top room
room(32, 9, 43, 16, VFLOOR)          # the Dragon's Hoard (final room)

# Doors cut through the walls (the door objects below draw them)
for (x, y) in [(23, 25), (23, 26), (23, 16), (23, 17), (30, 31), (31, 31), (9, 28), (9, 29),
               (40, 25), (40, 26), (38, 17), (38, 18), (38, 19), (38, 20)]:
    ground[y][x] = FLOOR

# Front-facing walls: a wall tile with floor just below it shows bricks.
for y in range(H - 1):
    for x in range(W):
        if struct[y][x] == TOP and ground[y + 1][x] != EMPTY and struct[y + 1][x] == EMPTY:
            struct[y][x] = FACE

# Bookcases along the walls
for (x, y) in [(19, 26), (20, 26), (21, 26), (26, 26), (27, 26), (28, 26),
               (4, 29), (5, 29), (6, 29), (12, 29), (13, 29), (14, 29),
               (4, 20), (5, 20), (13, 20), (14, 20),
               (18, 17), (19, 17), (20, 17), (21, 17), (25, 17), (28, 17), (29, 17),
               (21, 12), (22, 12), (26, 12), (27, 12),
               (32, 26), (33, 26), (42, 26), (43, 26)]:
    if struct[y][x] == FACE:
        s(x, y, BOOKCASE)

# Decoration
for y in range(28, 35):          # a red carpet up the middle of the Reading Room
    g(23, y, RUNNER); g(24, y, RUNNER)
s(19, 31, READING_TABLE); s(28, 31, READING_TABLE); s(18, 35, PLANT); s(29, 35, PLANT)
s(3, 35, PLANT); s(4, 33, READING_TABLE)
s(29, 21, READING_TABLE); s(18, 24, PLANT)
s(43, 35, PLANT); s(32, 35, PLANT); s(43, 33, READING_TABLE)
for y in range(10, 16):          # a gold-edged path to the dragon
    g(37, y, RUG); g(38, y, RUG)

# ---------------------------------------------------------------- reading room
obj("from_village", "spawn", 23, 33, facing="up")
g(23, 35, EXIT); g(24, 35, EXIT)
obj("exit_a", "exit", 23, 35, to="Hub", spawn="from_dungeon4")
obj("exit_b", "exit", 24, 35, to="Hub", spawn="from_dungeon4")
obj("oona", "npc", 21, 29, npc="oona", sprite=30, ifNotFlag="area4_done")
obj("door_stacks", "door", 23, 25, h=2, flag="got_piece_names", dialogue="door_stacks_closed")
obj("door_tower", "door", 30, 31, w=2, flag="got_piece_stacks", dialogue="door_tower_closed", closed=6, closedTop=6)
s(26, 28, BOARD0)
obj("archive_board", "sign", 26, 28, dialogue="archive_board", label="board")
s(28, 33, CATALOGUE)
obj("catalogue", "sign", 28, 33, dialogue="catalogue", label="catalogue")
# The secret shelf: a glint on a bookcase that only the Search Lens shows
obj("secret_shelf", "sign", 20, 26, dialogue="secret_shelf", label="shelf", lantern=LENS, fx=42)

# ---------------------------------------------------------------- hall of names
obj("tariq", "npc", 11, 32, npc="tariq", sprite=31)
lit_sign("sorting_chest", 13, 31, SORT_CHEST, SORT_CHEST_OPEN, "sorting_chest", "d4_save_done", "sortchest")
obj("door_back", "door", 9, 28, h=2, flag="d4_save_done", dialogue="door_back_closed")
lit_sign("name_board", 9, 22, NAME_BOARD, NAME_BOARD_LIT, "name_board", "d4_peer_done", "nameboard")
obj("chest_names", "chest", 11, 22, flag="opened_chest_names", dialogue="chest_names", ifFlag="d4_names_done,d4_save_done,d4_peer_done")

# ---------------------------------------------------------------- search stacks
obj("lucie", "npc", 20, 21, npc="lucie", sprite=32)
s(26, 17, SKY_WINDOW)
obj("sky_window", "sign", 26, 17, dialogue="sky_window", label="window")
obj("door_backstacks", "door", 23, 16, h=2, flag="d4_cloud_done", dialogue="door_backstacks_closed")
s(24, 13, SEARCH_PC)
obj("search_pc", "sign", 24, 13, dialogue="search_pc", label="searchpc")
obj("chest_stacks", "chest", 26, 14, flag="opened_chest_stacks", dialogue="chest_stacks", ifFlag="d4_tree_done,d4_cloud_done,d4_search_done")
obj("stacks_glint", "sign", 28, 17, dialogue="stacks_glint", label="tag", lantern=LENS, fx=42)

# ---------------------------------------------------------------- help desk tower
obj("mei", "npc", 36, 30, npc="mei", sprite=33, ifNotFlag="area4_done")
s(36, 28, HELP_DESK)
obj("help_desk", "sign", 36, 28, dialogue="help_desk", label="desk")
s(35, 26, SCREENS); s(36, 26, SCREENS)
obj("tutorial_screens", "sign", 35, 26, dialogue="tutorial_screens", label="screens")
obj("tutorial_screens_b", "sign", 36, 26, dialogue="tutorial_screens", label="screens")
obj("door_top", "door", 40, 25, h=2, flag="d4_tutorial_done", dialogue="door_top_closed")
s(42, 21, WHO_BOARD)
obj("who_board", "sign", 42, 21, dialogue="who_board", label="whoboard")
obj("chest_help", "chest", 43, 22, flag="opened_chest_help", dialogue="chest_help", ifFlag="d4_stuck_done,d4_tutorial_done,d4_ask_done")
obj("door_vault", "door", 38, 17, h=4, flag="got_piece_names,got_piece_stacks,got_piece_help", dialogue="door_vault_closed",
    closed=ROUND_VAULT, closedTop=ROUND_VAULT, openTile=ROUND_VAULT_OPEN)

# ---------------------------------------------------------------- the dragon's hoard (final room)
for x in (34, 35, 41, 42):
    lit_sign("hoard_" + str(x), x, 10, PAPER_PILE, FOLDERS, "hoard", "area4_done", "hoard")
s(33, 13, DRAGON_BED)
obj("dragon_bed", "sign", 33, 13, dialogue="dragon_bed", label="bed")
obj("dragon", "npc", 38, 11, npc="dragon", sprite=34, ifNotFlag="area4_done")
obj("oona_end", "npc", 37, 12, npc="oona", sprite=30, ifFlag="area4_done")
obj("mei_end", "npc", 39, 12, npc="mei", sprite=33, ifFlag="area4_done")
# The way home appears when the area is done
obj("portal_c", "deco", 34, 15, tile=EXIT, layer="ground", ifFlag="area4_done")
obj("portal_d", "deco", 35, 15, tile=EXIT, layer="ground", ifFlag="area4_done")
obj("exit_c", "exit", 34, 15, to="Hub", spawn="from_dungeon4", ifFlag="area4_done")
obj("exit_d", "exit", 35, 15, to="Hub", spawn="from_dungeon4", ifFlag="area4_done")

# Keep people, spawns and exits on free floor (struct decos sit on their furniture and stay)
for o in objects:
    props = {p["name"]: p["value"] for p in o.get("properties", [])}
    if o["type"] in ("spawn", "npc", "exit") or (o["type"] == "deco" and props.get("layer") == "ground"):
        tx, ty = int(o["x"] // T), int(o["y"] // T)
        struct[ty][tx] = EMPTY


def layer(lid, name, grid):
    return {
        "id": lid, "name": name, "type": "tilelayer", "width": W, "height": H,
        "x": 0, "y": 0, "opacity": 1, "visible": True,
        "data": [(t + 1 if t >= 0 else 0) for row in grid for t in row],
    }


tmj = {
    "type": "map", "version": "1.10", "tiledversion": "1.10.2",
    "orientation": "orthogonal", "renderorder": "right-down", "infinite": False,
    "width": W, "height": H, "tilewidth": T, "tileheight": T,
    "nextlayerid": 4, "nextobjectid": len(objects) + 1,
    "properties": [{"name": "note", "type": "string",
                    "value": "Dungeon 4: the Great Archive. Object types are listed in src/scenes/WorldScene.js and docs/content-schema.md."}],
    "tilesets": [{
        "firstgid": 1, "name": "archive", "image": "../assets/tiles/archive.png",
        "imagewidth": 128, "imageheight": 96, "tilewidth": T, "tileheight": T,
        "tilecount": 48, "columns": 8, "margin": 0, "spacing": 0,
        "tiles": [{"id": i, "properties": [{"name": "collides", "type": "bool", "value": True}]} for i in COLLIDES],
    }],
    "layers": [
        layer(1, "ground", ground),
        layer(2, "structures", struct),
        {"id": 3, "name": "objects", "type": "objectgroup", "x": 0, "y": 0,
         "opacity": 1, "visible": True, "draworder": "topdown", "objects": objects},
    ],
}

out = os.path.join(ROOT, "maps", "area4.tmj")
with open(out, "w", encoding="utf-8") as f:
    json.dump(tmj, f, indent=1)
print("wrote", os.path.relpath(out, ROOT), f"({W}x{H}, {len(objects)} objects)")
