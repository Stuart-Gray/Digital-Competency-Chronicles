"""Builds maps/area6.tmj, Dungeon 6 (Communicating using digital technology), as a Tiled map.

Like make_area1_map.py: once someone edits the map in Tiled, stop running this script.

    python3 tools/art/make_area6_map.py

Rooms (see docs/content-mapping.md for the puzzles in each):
    Post Hall         start, Marisol gives the Message Builder, exit back to the village
    Channel Tower     west wing (6a: who a message is for, which tool, a message with a picture)
    Message Workshop  north wing (6a: tone, writing an email, an invitation)
    Bottle Cove       east wing (6b: saved messages, consent, checking before sending)
    Parrot's Perch    final room, north of Bottle Cove, with the great lamp

In each wing: the helper's puzzle, then a sign puzzle that opens an inner door, then a signal lamp.
When the wing's three puzzles are done, the lens chest appears by the lamp. The lens of one wing
opens the next wing; all three open the stairs to the Parrot's Perch.
"""
import json
import os

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", ".."))
W, H, T = 46, 38, 16

# Tile indices: 0-24 as in make_area2_map.py (recoloured in lighthouse.png), 25+ the Lighthouse Post's own
# (make_dungeon_art.py, LIGHTHOUSE_EXTRA).
FLOOR, CRACKED, RUG, TOP, FACE, TORCH, DOOR, DOOR_OPEN, CRACK, PILLAR = 0, 1, 2, 3, 4, 5, 6, 7, 8, 9
STONE, STONE_DOWN, BOARD, MIRROR, EASEL, CHEST, CHEST_OPEN, EXIT, WINDOW, SHELF = 10, 11, 12, 13, 14, 15, 16, 17, 18, 19
VAULT, PLANT, PLANKS, VFLOOR, TOP_EDGE = 20, 21, 22, 23, 24
(WATER, SAND, LAMP, LAMP_LIT, SWITCHBOARD, TOOL_DESK, MAIL_SHELF, WORKBENCH, BOTTLES,
 GREAT_LAMP, GREAT_LAMP_LIT, PERCH, MAILBAGS, ROCKS, NOTE_BIN, PIER) = range(25, 41)
COLLIDES = [3, 4, 5, 6, 8, 9, 12, 13, 14, 15, 16, 18, 19, 20, 21, 24,
            25, 27, 28, 29, 30, 31, 32, 33, 34, 35, 36, 37, 38, 39]
EMPTY = -1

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


def lamp(name, x, y, dialogue, done_flag):
    """A signal lamp: dark until its puzzle is done, then lit (a deco that follows the flag)."""
    s(x, y, LAMP)
    obj(name, "sign", x, y, dialogue=dialogue, label="lamp")
    obj(name + "_lit", "deco", x, y, tile=LAMP_LIT, ifFlag=done_flag)


# ---------------------------------------------------------------- rooms
room(18, 27, 29, 35)                 # Post Hall
room(3, 30, 15, 35)                  # Channel Tower, ground floor
room(3, 21, 15, 27, VFLOOR)          # Channel Tower, the lamp room upstairs (behind the stairs door)
room(16, 32, 17, 33)                 # passage Hall -> Channel Tower (always open)
room(18, 18, 29, 24)                 # Message Workshop
room(20, 13, 27, 15, VFLOOR)         # the workshop's back room (behind the back door)
room(32, 27, 43, 35, SAND)           # Bottle Cove
room(33, 14, 42, 23, VFLOOR)         # Parrot's Perch (final room)

# Doors cut through the walls (the door objects below draw them)
for (x, y) in [(23, 25), (23, 26), (23, 16), (23, 17), (30, 31), (31, 31), (37, 24), (37, 25), (37, 26), (9, 28), (9, 29)]:
    ground[y][x] = FLOOR

# Front-facing walls: a wall tile with floor just below it shows bricks.
for y in range(H - 1):
    for x in range(W):
        if struct[y][x] == TOP and ground[y + 1][x] != EMPTY and struct[y + 1][x] == EMPTY:
            struct[y][x] = FACE

# Bottle Cove: the sea fills the east side; a pier goes out to the cove's lamp (behind the pier gate)
for y in range(27, 36):
    for x in range(40, 44):
        s(x, y, WATER)
for y in range(33, 36):
    for x in range(37, 40):
        s(x, y, WATER)
for x in range(40, 44):
    for y in (31, 32):
        s(x, y, EMPTY); g(x, y, PIER)

# Decoration
for x in range(21, 27):          # a blue rug in the Post Hall
    for y in range(30, 34):
        g(x, y, RUG)
for x in (19, 20, 27, 28):        # pigeonholes on the hall's back wall
    if struct[26][x] == FACE:
        s(x, 26, MAIL_SHELF)
s(19, 33, MAILBAGS); s(18, 35, PLANT); s(29, 35, PLANT)
s(14, 29, WINDOW); s(4, 20, WINDOW); s(14, 20, WINDOW)
s(18, 18, SHELF); s(29, 24, PLANT); s(3, 35, PLANT)
s(34, 28, ROCKS); s(32, 35, ROCKS); s(36, 35, ROCKS)
s(36, 13, WINDOW); s(39, 13, WINDOW)
s(33, 15, PLANT); s(42, 15, PLANT)
for y in range(16, 23):          # a red carpet up the middle of the perch
    g(37, y, RUG); g(38, y, RUG)

# ---------------------------------------------------------------- post hall
obj("from_village", "spawn", 23, 33, facing="up")
g(23, 35, EXIT); g(24, 35, EXIT)
obj("exit_a", "exit", 23, 35, to="Hub", spawn="from_dungeon6")
obj("exit_b", "exit", 24, 35, to="Hub", spawn="from_dungeon6")
obj("marisol", "npc", 22, 29, npc="marisol", sprite=20, ifNotFlag="area6_done")
obj("door_workshop", "door", 23, 25, h=2, flag="got_piece_tower", dialogue="door_workshop_closed")
obj("door_cove", "door", 30, 31, w=2, flag="got_piece_workshop", dialogue="door_cove_closed", closed=6, closedTop=6)
s(26, 28, BOARD)
obj("post_board", "sign", 26, 28, dialogue="post_board", label="board")
obj("mailbags", "sign", 19, 33, dialogue="mailbags", label="mailbags")
s(28, 33, NOTE_BIN)
obj("chain_note", "sign", 28, 33, dialogue="chain_note", label="note")

# ---------------------------------------------------------------- channel tower (6a)
obj("omar", "npc", 12, 32, npc="omar", sprite=21)
s(6, 29, SWITCHBOARD)
obj("switchboard", "sign", 6, 29, dialogue="switchboard", label="switchboard")
s(13, 30, TOOL_DESK)
obj("tool_desk", "sign", 13, 30, dialogue="tool_desk", label="desk")
obj("door_stairs", "door", 9, 28, h=2, flag="d6_tool_done", dialogue="door_stairs_closed")
lamp("lamp_tower", 9, 22, "lamp_tower", "d6_tower_done")
obj("chest_tower", "chest", 11, 22, flag="opened_chest_tower", dialogue="chest_tower", ifFlag="d6_who_done,d6_tool_done,d6_tower_done")

# ---------------------------------------------------------------- message workshop (6a)
obj("lila", "npc", 20, 21, npc="lila", sprite=22)
s(21, 18, WORKBENCH)
obj("workbench", "sign", 21, 18, dialogue="workbench", label="bench")
s(27, 18, SHELF)
obj("stamp_shelf", "sign", 27, 18, dialogue="stamp_shelf", label="stamps")
obj("door_back", "door", 23, 16, h=2, flag="d6_email_done", dialogue="door_back_closed")
lamp("lamp_workshop", 25, 13, "lamp_workshop", "d6_party_done")
obj("chest_workshop", "chest", 26, 14, flag="opened_chest_workshop", dialogue="chest_workshop", ifFlag="d6_tone_done,d6_email_done,d6_party_done")

# ---------------------------------------------------------------- bottle cove (6b)
obj("finn", "npc", 36, 29, npc="finn", sprite=23, ifNotFlag="area6_done")
s(33, 33, BOTTLES)
obj("bottle_pile", "sign", 33, 33, dialogue="bottle_pile", label="bottles")
obj("door_pier", "door", 40, 31, h=2, flag="d6_consent_done", dialogue="door_pier_closed", openTile=-1)
lamp("lamp_cove", 43, 31, "lamp_cove", "d6_check_done")
obj("chest_cove", "chest", 43, 32, flag="opened_chest_cove", dialogue="chest_cove", ifFlag="d6_saved_done,d6_consent_done,d6_check_done")
obj("door_top", "door", 37, 24, h=3, flag="got_piece_tower,got_piece_workshop,got_piece_cove", dialogue="door_top_closed")

# ---------------------------------------------------------------- parrot's perch (final room)
s(37, 14, GREAT_LAMP); s(38, 14, GREAT_LAMP)
obj("great_lamp", "sign", 37, 14, dialogue="great_lamp", label="greatlamp")
obj("great_lamp_b", "sign", 38, 14, dialogue="great_lamp", label="greatlamp")
obj("great_lamp_lit", "deco", 37, 14, tile=GREAT_LAMP_LIT, ifFlag="area6_done")
obj("great_lamp_lit_b", "deco", 38, 14, tile=GREAT_LAMP_LIT, ifFlag="area6_done")
obj("perch_window", "sign", 36, 13, dialogue="perch_window", label="window")
s(39, 16, PERCH)
obj("parrot", "npc", 37, 17, npc="parrot", sprite=24, ifNotFlag="area6_done")
obj("marisol_end", "npc", 37, 17, npc="marisol", sprite=20, ifFlag="area6_done")
obj("finn_end", "npc", 39, 18, npc="finn", sprite=23, ifFlag="area6_done")
# The way home appears when the area is done
obj("portal_c", "deco", 37, 22, tile=EXIT, layer="ground", ifFlag="area6_done")
obj("portal_d", "deco", 38, 22, tile=EXIT, layer="ground", ifFlag="area6_done")
obj("exit_c", "exit", 37, 22, to="Hub", spawn="from_dungeon6", ifFlag="area6_done")
obj("exit_d", "exit", 38, 22, to="Hub", spawn="from_dungeon6", ifFlag="area6_done")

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
                    "value": "Dungeon 6: the Lighthouse Post. Object types are listed in src/scenes/WorldScene.js and docs/content-schema.md."}],
    "tilesets": [{
        "firstgid": 1, "name": "lighthouse", "image": "../assets/tiles/lighthouse.png",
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

out = os.path.join(ROOT, "maps", "area6.tmj")
with open(out, "w", encoding="utf-8") as f:
    json.dump(tmj, f, indent=1)
print("wrote", os.path.relpath(out, ROOT), f"({W}x{H}, {len(objects)} objects)")
