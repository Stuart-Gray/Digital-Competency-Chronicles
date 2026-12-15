"""Builds maps/area1.tmj, Dungeon 1 (Understanding the effects of using technology), as a Tiled map.

Like make_area7_map.py: once someone edits the map in Tiled, stop running this script.

    python3 tools/art/make_area1_map.py

Rooms (see docs/content-mapping.md for the puzzles in each):
    Arcade Hall      start, Wren gives the Quiet Charm, exit back to the village
    Hall of Echoes   west wing (1a: behaviour in different places, finding help, using tech to learn)
    Recycling Forge  north wing (1b: a device's life, what it is made of, energy habits)
    Endless Feed     east wing (1c: what pulls us back, recommendations, balance)
    Baron's Theatre  final room, north of the Endless Feed

Notification bells are doors with "ring": they ring, pull a walking player a little toward them,
and block the way until the player silences them with the Quiet Charm (their dialogue sets the flag).
Bell 4, in the Endless Feed, blocks nothing: silencing it anyway is an achievement.
"""
import json
import os

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", ".."))
W, H, T = 46, 38, 16

# Tile indices: 0-24 as in make_area2_map.py (recoloured in arcade.png), 25+ the arcade's own
# (make_dungeon_art.py, ARCADE_EXTRA).
FLOOR, CRACKED, RUG, TOP, FACE, TORCH, DOOR, DOOR_OPEN, CRACK, PILLAR = 0, 1, 2, 3, 4, 5, 6, 7, 8, 9
STONE, STONE_DOWN, BOARD, MIRROR, EASEL, CHEST, CHEST_OPEN, EXIT, WINDOW, SHELF = 10, 11, 12, 13, 14, 15, 16, 17, 18, 19
VAULT, PLANT, PLANKS, VFLOOR, TOP_EDGE = 20, 21, 22, 23, 24
BELL, CABINET, SCREEN_WALL, RECYCLE_BIN, FORGE, REPAIR_BENCH, NEON, SEATS, POPCORN, BIG_SCREEN, EWASTE = range(25, 36)
COLLIDES = [3, 4, 5, 6, 8, 9, 12, 13, 14, 15, 16, 18, 19, 20, 21, 24, 25, 26, 27, 28, 29, 30, 32, 33, 34, 35]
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


def bell(name, x, y, n, **more):
    """A ringing notification bell (a door that rings). Its dialogue silences it with the Quiet Charm."""
    obj(name, "door", x, y, flag=f"bell_{n}_quiet", dialogue=f"bell_{n}", ring=True,
        closed=BELL, closedTop=BELL, openTile=-1, **more)


# ---------------------------------------------------------------- rooms
room(18, 27, 29, 35)                 # Arcade Hall
room(3, 30, 15, 35)                  # Hall of Echoes, front
room(3, 21, 15, 27)                  # Hall of Echoes, the Echo Wall (behind bell 2)
room(16, 32, 17, 33)                 # passage Hall -> Hall of Echoes (bell 1)
room(18, 18, 29, 24, VFLOOR)         # Recycling Forge
room(21, 13, 26, 15, VFLOOR)         # the forge's storeroom (behind bell 3)
room(32, 27, 43, 35, NEON)           # Endless Feed
room(33, 14, 42, 23)                 # Baron's Theatre (final room)

# Doors and bells cut through the walls (the door objects below draw them)
for (x, y) in [(23, 25), (23, 26), (23, 16), (23, 17), (30, 31), (31, 31), (37, 24), (37, 25), (37, 26), (9, 28), (9, 29)]:
    ground[y][x] = FLOOR

# Front-facing walls: a wall tile with floor just below it shows bricks.
for y in range(H - 1):
    for x in range(W):
        if struct[y][x] == TOP and ground[y + 1][x] != EMPTY and struct[y + 1][x] == EMPTY:
            struct[y][x] = FACE

# Decoration: neon carpet in the hall, arcade machines, the feed's screens, the theatre
for x in range(20, 28):
    for y in range(30, 34):
        g(x, y, NEON)
for x in (19, 20, 27, 28):
    s(x, 28, CABINET)
s(19, 31, CABINET); s(28, 31, CABINET)
for x in range(33, 43):          # the Endless Feed: a wall of screens
    if struct[26][x] == FACE:
        s(x, 26, SCREEN_WALL)
for x in range(34, 42):          # the theatre's giant screen
    if struct[13][x] == FACE:
        s(x, 13, BIG_SCREEN)
for y in range(15, 24):          # a red carpet up the middle of the theatre
    g(37, y, RUG); g(38, y, RUG)
for x in (34, 35, 36, 39, 40, 41):
    s(x, 19, SEATS); s(x, 21, SEATS)
s(42, 21, POPCORN); s(33, 15, PLANT); s(42, 15, PLANT)
s(18, 18, EWASTE); s(29, 24, EWASTE); s(19, 24, RECYCLE_BIN); s(3, 35, PLANT); s(15, 21, PLANT)
s(43, 27, PLANT); s(32, 35, CABINET)

# ---------------------------------------------------------------- arcade hall
obj("from_village", "spawn", 23, 33, facing="up")
g(23, 35, EXIT); g(24, 35, EXIT)
obj("exit_a", "exit", 23, 35, to="Hub", spawn="from_dungeon1")
obj("exit_b", "exit", 24, 35, to="Hub", spawn="from_dungeon1")
obj("wren", "npc", 22, 29, npc="wren", sprite=15)
obj("door_forge", "door", 23, 25, h=2, flag="got_piece_echoes", dialogue="door_forge_closed")
obj("door_feed", "door", 30, 31, w=2, flag="got_piece_forge", dialogue="door_feed_closed", closed=6, closedTop=6)
s(26, 28, BOARD)
obj("arcade_plaque", "sign", 26, 28, dialogue="arcade_plaque", label="plaque")
obj("cabinet_hall", "sign", 19, 31, dialogues="cabinet_1,cabinet_2", label="cabinet")
bell("bell_1", 16, 32, 1, h=2)

# ---------------------------------------------------------------- hall of echoes (1a)
obj("kofi", "npc", 12, 32, npc="kofi", sprite=16)
s(6, 30, BOARD)
obj("rules_board", "sign", 6, 30, dialogue="rules_board", label="board")
bell("bell_2", 9, 28, 2, h=2)
# The Echo Wall room: what you post echoes back
s(5, 21, MIRROR); s(6, 21, MIRROR); s(7, 21, MIRROR)
obj("echo_wall", "sign", 6, 21, dialogue="echo_wall", label="echowall")
s(12, 21, SHELF)
obj("class_tablet", "sign", 12, 21, dialogue="class_tablet", label="tablet")
obj("chest_echoes", "chest", 4, 24, flag="opened_chest_echoes", dialogue="chest_echoes", ifFlag="d1_learn_done")

# ---------------------------------------------------------------- recycling forge (1b)
obj("ines", "npc", 20, 21, npc="ines", sprite=17)
s(21, 18, REPAIR_BENCH)
obj("repair_bench", "sign", 21, 18, dialogue="repair_bench", label="bench")
s(26, 17, FORGE)
obj("forge", "sign", 26, 17, dialogue="forge_fire", label="forge")
s(28, 21, BOARD)
obj("energy_board", "sign", 28, 21, dialogue="energy_board", label="board")
bell("bell_3", 23, 16, 3, h=2)
obj("chest_forge", "chest", 23, 14, flag="opened_chest_forge", dialogue="chest_forge", ifFlag="d1_cycle_done,d1_inside_done,d1_habits_done")

# ---------------------------------------------------------------- endless feed (1c)
obj("jade", "npc", 36, 28, npc="jade", sprite=18, ifNotFlag="area1_done")
obj("feed_screen", "sign", 38, 26, dialogue="feed_screen", label="screen")
s(43, 31, SHELF)
obj("game_shelf", "sign", 43, 31, dialogue="game_shelf", label="shelf")
bell("bell_4", 39, 32, 4)
obj("chest_feed", "chest", 42, 34, flag="opened_chest_feed", dialogue="chest_feed", ifFlag="d1_pull_done,d1_feed_done,d1_balance_done")
obj("door_final", "door", 37, 24, h=3, flag="got_piece_echoes,got_piece_forge,got_piece_feed", dialogue="door_final_closed")

# ---------------------------------------------------------------- baron's theatre (final room)
obj("baron", "npc", 37, 16, npc="baron", sprite=19, ifNotFlag="area1_done")
obj("wren_end", "npc", 37, 16, npc="wren", sprite=15, ifFlag="area1_done")
obj("jade_end", "npc", 39, 17, npc="jade", sprite=18, ifFlag="area1_done")
obj("big_screen", "sign", 38, 13, dialogues="big_screen_1,big_screen_2", label="bigscreen")
obj("popcorn", "sign", 42, 21, dialogue="popcorn", label="popcorn")
# The way home appears when the area is done
obj("portal_c", "deco", 37, 22, tile=EXIT, layer="ground", ifFlag="area1_done")
obj("portal_d", "deco", 38, 22, tile=EXIT, layer="ground", ifFlag="area1_done")
obj("exit_c", "exit", 37, 22, to="Hub", spawn="from_dungeon1", ifFlag="area1_done")
obj("exit_d", "exit", 38, 22, to="Hub", spawn="from_dungeon1", ifFlag="area1_done")

# Keep people, spawns and exits on free floor
for o in objects:
    if o["type"] in ("spawn", "npc", "exit", "keystone", "trace", "deco"):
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
                    "value": "Dungeon 1: the Echo Arcade. Object types are listed in src/scenes/WorldScene.js and docs/content-schema.md."}],
    "tilesets": [{
        "firstgid": 1, "name": "arcade", "image": "../assets/tiles/arcade.png",
        "imagewidth": 128, "imageheight": 80, "tilewidth": T, "tileheight": T,
        "tilecount": 40, "columns": 8, "margin": 0, "spacing": 0,
        "tiles": [{"id": i, "properties": [{"name": "collides", "type": "bool", "value": True}]} for i in COLLIDES],
    }],
    "layers": [
        layer(1, "ground", ground),
        layer(2, "structures", struct),
        {"id": 3, "name": "objects", "type": "objectgroup", "x": 0, "y": 0,
         "opacity": 1, "visible": True, "draworder": "topdown", "objects": objects},
    ],
}

out = os.path.join(ROOT, "maps", "area1.tmj")
with open(out, "w", encoding="utf-8") as f:
    json.dump(tmj, f, indent=1)
print("wrote", os.path.relpath(out, ROOT), f"({W}x{H}, {len(objects)} objects)")
