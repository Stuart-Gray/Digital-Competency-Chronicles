"""Builds maps/area7.tmj, Dungeon 7 (Using available digital resources), as a Tiled map.

Like make_area2_map.py: once someone edits the map in Tiled, stop running this script.

    python3 tools/art/make_area7_map.py

Rooms (see docs/content-mapping.md for the puzzles in each):
    Foundry Hall    start, Tink gives the Command Scroll, exit back to the village
    Program Floor   west wing (7b: steps, programs, loops); Bolt opens the back half
    Debug Den       north wing (7b: predict, errors, fix); Bolt opens the parts vault
    Studio          east wing (7a: keywords, multimodal elements, credit)
    Copycat Gallery final room, north of the Studio

Bolt the robot is an npc with a "route" and a "walkFlag": when a program puzzle is solved, he
walks his route on the map and stands on a button, and the door it opens is the puzzle's flag.
"""
import json
import os

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", ".."))
W, H, T = 46, 38, 16

# Tile indices: 0-24 as in make_area2_map.py (recoloured in foundry.png), 25+ the foundry's own
# (make_dungeon_art.py, FOUNDRY_EXTRA).
FLOOR, CRACKED, RUG, TOP, FACE, TORCH, DOOR, DOOR_OPEN, CRACK, PILLAR = 0, 1, 2, 3, 4, 5, 6, 7, 8, 9
STONE, STONE_DOWN, BOARD, MIRROR, EASEL, CHEST, CHEST_OPEN, EXIT, WINDOW, SHELF = 10, 11, 12, 13, 14, 15, 16, 17, 18, 19
VAULT, PLANT, PLANKS, VFLOOR, TOP_EDGE = 20, 21, 22, 23, 24
CONVEYOR, GEAR_WALL, BUTTON, BUTTON_DOWN, BENCH, CRATE, CONSOLE, GRID, PIPES, DOCK = range(25, 35)
COLLIDES = [3, 4, 5, 6, 8, 9, 12, 13, 14, 15, 16, 18, 19, 20, 21, 24, 26, 29, 30, 31, 33]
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


# ---------------------------------------------------------------- rooms
room(18, 27, 29, 35)                 # Foundry Hall
room(3, 30, 15, 35)                  # Program Floor, front
room(3, 21, 15, 27)                  # Program Floor, back (behind Bolt's door)
room(16, 32, 17, 33)                 # passage Hall -> Program Floor
room(18, 18, 29, 24, VFLOOR)         # Debug Den
room(21, 13, 26, 15, VFLOOR)         # parts vault
room(32, 27, 43, 35, PLANKS)         # Studio
room(33, 14, 42, 23)                 # Copycat Gallery (final room)

# Doors cut through the walls (the door objects below draw them open or closed)
for (x, y) in [(23, 25), (23, 26), (23, 16), (23, 17), (30, 31), (31, 31), (37, 24), (37, 25), (37, 26), (9, 28), (9, 29)]:
    ground[y][x] = FLOOR

# Front-facing walls: a wall tile with floor just below it shows bricks.
for y in range(H - 1):
    for x in range(W):
        if struct[y][x] == TOP and ground[y + 1][x] != EMPTY and struct[y + 1][x] == EMPTY:
            struct[y][x] = FACE

# Decoration: conveyor belts, pipes and gears on the walls, crates and benches
for x in range(19, 29):
    g(x, 35, CONVEYOR)
g(23, 35, FLOOR); g(24, 35, FLOOR)
for (x, y) in [(20, 26), (27, 26), (6, 29), (13, 29), (20, 17), (27, 17), (35, 26), (40, 26), (35, 13), (40, 13)]:
    if struct[y][x] == FACE:
        s(x, y, GEAR_WALL)
for (x, y) in [(19, 26), (28, 26), (4, 29), (14, 29), (4, 20), (14, 20), (19, 17), (28, 17), (33, 26), (42, 26)]:
    if struct[y][x] == FACE:
        s(x, y, PIPES)
for (x, y) in [(7, 20), (8, 20), (11, 20)]:
    if struct[y][x] == FACE:
        s(x, y, SHELF)
for x in range(4, 9):          # the grid on the Program Floor, where Bolt practises
    for y in range(31, 35):
        g(x, y, GRID)
s(18, 27, CRATE); s(29, 27, CRATE); s(3, 35, CRATE); s(15, 21, CRATE); s(43, 27, PLANT); s(32, 35, PLANT)
s(18, 24, CRATE); s(29, 18, PILLAR); s(33, 14, PILLAR); s(42, 14, PILLAR)

# ---------------------------------------------------------------- foundry hall
obj("from_village", "spawn", 23, 33, facing="up")
g(23, 35, EXIT); g(24, 35, EXIT)
obj("exit_a", "exit", 23, 35, to="Hub", spawn="from_dungeon7")
obj("exit_b", "exit", 24, 35, to="Hub", spawn="from_dungeon7")
obj("tink", "npc", 21, 28, npc="tink", sprite=9)
g(26, 29, DOCK)
obj("bolt_hall", "npc", 26, 29, npc="bolt", sprite=14, ifNotFlag="met_tink")
obj("door_den", "door", 23, 25, h=2, flag="got_piece_program", dialogue="door_den_closed")
obj("door_studio", "door", 30, 31, w=2, flag="got_piece_debug", dialogue="door_studio_closed", closed=6, closedTop=6)
s(28, 28, BOARD)
obj("foundry_plaque", "sign", 28, 28, dialogue="foundry_plaque", label="plaque")

# ---------------------------------------------------------------- program floor (7b)
obj("rivet_a", "npc", 12, 32, npc="rivet", sprite=10, ifNotFlag="d7_path_done")
s(6, 30, CONSOLE)
obj("console_path", "sign", 6, 30, dialogue="console_path", label="console")
s(14, 34, BOARD)
obj("floor_poster", "sign", 14, 34, dialogue="floor_poster", label="poster")
# Bolt walks across the grid to the button, and the back door opens
g(10, 30, BUTTON)
obj("button_floor", "deco", 10, 30, tile=BUTTON_DOWN, layer="ground", ifFlag="d7_path_done")
obj("bolt_floor", "npc", 5, 33, npc="bolt", sprite=14, route="R5,U3", walkFlag="d7_path_done", ifFlag="met_tink", ifNotFlag="got_piece_program")
obj("floor_door", "door", 9, 28, h=2, flag="d7_path_done", dialogue="floor_door_closed")
# The back half: the fence-painting machine (loops) and the wing's chest
obj("rivet_b", "npc", 10, 25, npc="rivet", sprite=10, ifFlag="d7_path_done")
s(6, 21, BENCH)
obj("painter", "sign", 6, 21, dialogue="painter", label="painter")
obj("chest_program", "chest", 4, 24, flag="opened_chest_program", dialogue="chest_program", ifFlag="d7_loop_done")

# ---------------------------------------------------------------- debug den (7b)
obj("dot", "npc", 20, 21, npc="dot", sprite=11)
s(21, 18, BOARD)
obj("predict_board", "sign", 21, 18, dialogue="predict_board", label="board")
s(26, 18, BENCH)
obj("bug_bench", "sign", 26, 18, dialogue="bug_bench", label="bench")
s(28, 22, CONSOLE)
obj("console_fix", "sign", 28, 22, dialogue="console_fix", label="console")
s(18, 20, SHELF)
obj("den_poster", "sign", 18, 20, dialogue="den_poster", label="poster")
g(25, 20, BUTTON)
obj("button_den", "deco", 25, 20, tile=BUTTON_DOWN, layer="ground", ifFlag="d7_fix_done")
obj("bolt_den", "npc", 27, 23, npc="bolt", sprite=14, route="L2,U3", walkFlag="d7_fix_done", ifFlag="got_piece_program", ifNotFlag="got_piece_debug")
obj("vault_door", "door", 23, 16, h=2, flag="d7_fix_done", closed=VAULT, dialogue="vault_door_closed")
obj("chest_debug", "chest", 23, 14, flag="opened_chest_debug", dialogue="chest_debug")

# ---------------------------------------------------------------- studio (7a)
obj("mira", "npc", 35, 30, npc="mira", sprite=12)
s(42, 30, CONSOLE)
obj("search_pc", "sign", 42, 30, dialogue="search_pc", label="computer")
s(38, 27, EASEL)
obj("easel", "sign", 38, 27, dialogue="easel_media", label="easel")
s(33, 34, BOARD)
obj("credits_board", "sign", 33, 34, dialogue="credits_board", label="board")
obj("bolt_studio", "npc", 40, 32, npc="bolt", sprite=14, ifFlag="got_piece_debug", ifNotFlag="got_piece_studio")
obj("chest_studio", "chest", 42, 34, flag="opened_chest_studio", dialogue="chest_studio", ifFlag="d7_keywords_done,d7_media_done,d7_credit_done")
obj("door_final", "door", 37, 24, h=3, flag="got_piece_program,got_piece_debug,got_piece_studio", dialogue="door_final_closed")

# ---------------------------------------------------------------- copycat gallery (final room)
obj("copycat", "npc", 37, 17, npc="copycat", sprite=13, ifNotFlag="area7_done")
obj("tink_end", "npc", 37, 17, npc="tink", sprite=9, ifFlag="area7_done")
obj("bolt_end", "npc", 39, 18, npc="bolt", sprite=14, ifFlag="got_piece_studio")
s(35, 14, EASEL)
obj("copy_art1", "sign", 35, 14, dialogue="copy_art1", label="painting")
s(40, 14, EASEL)
obj("copy_art2", "sign", 40, 14, dialogue="copy_art2", label="painting")
# The way home appears when the area is done
obj("portal_c", "deco", 37, 22, tile=EXIT, layer="ground", ifFlag="area7_done")
obj("portal_d", "deco", 38, 22, tile=EXIT, layer="ground", ifFlag="area7_done")
obj("exit_c", "exit", 37, 22, to="Hub", spawn="from_dungeon7", ifFlag="area7_done")
obj("exit_d", "exit", 38, 22, to="Hub", spawn="from_dungeon7", ifFlag="area7_done")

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
                    "value": "Dungeon 7: the Robot Foundry. Object types are listed in src/scenes/WorldScene.js and docs/content-schema.md."}],
    "tilesets": [{
        "firstgid": 1, "name": "foundry", "image": "../assets/tiles/foundry.png",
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

out = os.path.join(ROOT, "maps", "area7.tmj")
with open(out, "w", encoding="utf-8") as f:
    json.dump(tmj, f, indent=1)
print("wrote", os.path.relpath(out, ROOT), f"({W}x{H}, {len(objects)} objects)")
