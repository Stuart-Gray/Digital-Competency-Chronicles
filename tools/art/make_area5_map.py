"""Builds maps/area5.tmj, Dungeon 5 (Using a digital tool to interact and co-create), as a Tiled map.

Like make_area6_map.py: once someone edits the map in Tiled, stop running this script.

    python3 tools/art/make_area5_map.py

Rooms (see docs/content-mapping.md for the puzzles in each):
    Studio Hall   start, Hazel gives the Team Quill, the guest book, exit back to the village
    Story Loft    west wing: Pia (rules), the laptops (writing at the same time), then upstairs the story board
    Map Room      north wing: Ravi (feedback), the class wall (evidence of learning), then the back room's idea map
    Film Deck     east wing: Dash (roles), the camera (suggesting), then across the rope bridge the film board
    Treetop       final room, up the lift at the back of the Film Deck, with the great screen

In each wing: the helper's puzzle, then a second puzzle that opens an inner door, then the team board
(a co-create puzzle) that lights up. When the wing's three puzzles are done, the leaf chest appears by
the board. The leaf of one wing opens the next wing; all three start the lift.
"""
import json
import os

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", ".."))
W, H, T = 46, 38, 16

# Tile indices: 0-24 as in make_area2_map.py (recoloured in treehouse.png), 25+ the studio's own
# (make_dungeon_art.py, TREEHOUSE_EXTRA).
FLOOR, CRACKED, RUG, TOP, FACE, TORCH, DOOR, DOOR_OPEN, CRACK, PILLAR = 0, 1, 2, 3, 4, 5, 6, 7, 8, 9
STONE, STONE_DOWN, BOARD0, MIRROR, EASEL, CHEST, CHEST_OPEN, EXIT, WINDOW, SHELF = 10, 11, 12, 13, 14, 15, 16, 17, 18, 19
VAULT, PLANT, PLANKS, VFLOOR, TOP_EDGE = 20, 21, 22, 23, 24
(LEAVES, DECK, BOARD, BOARD_LIT, LAPTOPS, CLASS_WALL, MAP_TABLE, CAMERA, GUESTBOOK,
 SCREEN, SCREEN_LIT, BEANBAG, PAINT, LIFT, LIFT_OPEN, BRIDGE) = range(25, 41)
COLLIDES = [3, 4, 5, 6, 8, 9, 12, 13, 14, 15, 16, 18, 19, 20, 21, 24,
            25, 27, 28, 29, 30, 31, 32, 33, 34, 35, 36, 37, 38]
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


def team_board(name, x, y, dialogue, done_flag, label):
    """A team board: blank until its co-create puzzle is done, then glowing (a deco that follows the flag)."""
    s(x, y, BOARD)
    obj(name, "sign", x, y, dialogue=dialogue, label=label)
    obj(name + "_lit", "deco", x, y, tile=BOARD_LIT, ifFlag=done_flag)


# ---------------------------------------------------------------- rooms
room(18, 27, 29, 35)                 # Studio Hall
room(3, 30, 15, 35)                  # Story Loft, ground floor
room(3, 21, 15, 27, VFLOOR)          # Story Loft, upstairs (behind the stairs door)
room(16, 32, 17, 33)                 # passage Hall -> Story Loft (always open)
room(18, 18, 29, 24)                 # Map Room
room(20, 13, 27, 15, VFLOOR)         # the Map Room's back room (behind the back door)
room(32, 27, 43, 35, DECK)           # Film Deck
room(33, 14, 42, 23, VFLOOR)         # Treetop (final room)

# Doors cut through the walls (the door objects below draw them)
for (x, y) in [(23, 25), (23, 26), (23, 16), (23, 17), (30, 31), (31, 31), (37, 24), (37, 25), (37, 26), (9, 28), (9, 29)]:
    ground[y][x] = FLOOR

# Front-facing walls: a wall tile with floor just below it shows bricks.
for y in range(H - 1):
    for x in range(W):
        if struct[y][x] == TOP and ground[y + 1][x] != EMPTY and struct[y + 1][x] == EMPTY:
            struct[y][x] = FACE

# Film Deck: the forest canopy fills the east side; a rope bridge crosses it to the film board (behind the gate)
for y in range(27, 36):
    for x in range(40, 44):
        s(x, y, LEAVES)
for y in range(33, 36):
    for x in range(37, 40):
        s(x, y, LEAVES)
for x in range(40, 44):
    for y in (31, 32):
        s(x, y, EMPTY); g(x, y, BRIDGE)

# Decoration
for x in range(21, 27):          # a green rug in the Studio Hall
    for y in range(30, 34):
        g(x, y, RUG)
for x in (19, 20, 27, 28):        # bookshelves on the hall's back wall
    if struct[26][x] == FACE:
        s(x, 26, SHELF)
s(19, 33, BEANBAG); s(18, 35, PLANT); s(29, 35, PLANT)
s(14, 29, WINDOW); s(4, 20, WINDOW); s(14, 20, WINDOW)
s(3, 33, BEANBAG); s(3, 35, PLANT)
s(18, 18, SHELF); s(29, 24, PLANT); s(27, 18, MAP_TABLE)
s(34, 28, PAINT); s(32, 35, PLANT); s(36, 35, BEANBAG)
s(36, 13, WINDOW); s(39, 13, WINDOW)
s(33, 15, PLANT); s(42, 15, PLANT)
for y in range(16, 23):          # a green carpet up the middle of the treetop
    g(37, y, RUG); g(38, y, RUG)

# ---------------------------------------------------------------- studio hall
obj("from_village", "spawn", 23, 33, facing="up")
g(23, 35, EXIT); g(24, 35, EXIT)
obj("exit_a", "exit", 23, 35, to="Hub", spawn="from_dungeon5")
obj("exit_b", "exit", 24, 35, to="Hub", spawn="from_dungeon5")
obj("hazel", "npc", 22, 29, npc="hazel", sprite=25, ifNotFlag="area5_done")
obj("door_map", "door", 23, 25, h=2, flag="got_piece_story", dialogue="door_map_closed")
obj("door_deck", "door", 30, 31, w=2, flag="got_piece_map", dialogue="door_deck_closed", closed=6, closedTop=6)
s(26, 28, BOARD0)
obj("studio_board", "sign", 26, 28, dialogue="studio_board", label="board")
s(28, 33, GUESTBOOK)
obj("guestbook", "sign", 28, 33, dialogue="guestbook", label="guestbook")

# ---------------------------------------------------------------- story loft
obj("pia", "npc", 12, 32, npc="pia", sprite=26)
s(13, 30, LAPTOPS)
obj("laptops", "sign", 13, 30, dialogue="laptops", label="laptops")
obj("door_loft", "door", 9, 28, h=2, flag="d5_together_done", dialogue="door_loft_closed")
team_board("board_story", 9, 22, "board_story", "d5_story_done", "storyboard")
obj("chest_story", "chest", 11, 22, flag="opened_chest_story", dialogue="chest_story", ifFlag="d5_rules_done,d5_together_done,d5_story_done")

# ---------------------------------------------------------------- map room
obj("ravi", "npc", 20, 21, npc="ravi", sprite=27)
s(25, 24, CLASS_WALL)
obj("class_wall", "sign", 25, 24, dialogue="class_wall", label="wall")
obj("door_back", "door", 23, 16, h=2, flag="d5_evidence_done", dialogue="door_back_closed")
team_board("board_map", 25, 13, "board_map", "d5_map_done", "mapboard")
obj("chest_map", "chest", 26, 14, flag="opened_chest_map", dialogue="chest_map", ifFlag="d5_feedback_done,d5_evidence_done,d5_map_done")

# ---------------------------------------------------------------- film deck
obj("dash", "npc", 36, 29, npc="dash", sprite=28, ifNotFlag="area5_done")
s(33, 33, CAMERA)
obj("camera", "sign", 33, 33, dialogue="camera", label="camera")
obj("door_gate", "door", 40, 31, h=2, flag="d5_suggest_done", dialogue="door_gate_closed", openTile=-1)
team_board("board_film", 43, 31, "board_film", "d5_film_done", "filmboard")
obj("chest_film", "chest", 43, 32, flag="opened_chest_film", dialogue="chest_film", ifFlag="d5_roles_done,d5_suggest_done,d5_film_done")
obj("door_lift", "door", 37, 24, h=3, flag="got_piece_story,got_piece_map,got_piece_film", dialogue="door_lift_closed",
    closed=LIFT, closedTop=LIFT, openTile=LIFT_OPEN)

# ---------------------------------------------------------------- treetop (final room)
s(37, 14, SCREEN); s(38, 14, SCREEN)
obj("great_screen", "sign", 37, 14, dialogue="great_screen", label="screen")
obj("great_screen_b", "sign", 38, 14, dialogue="great_screen", label="screen")
obj("great_screen_lit", "deco", 37, 14, tile=SCREEN_LIT, ifFlag="area5_done")
obj("great_screen_lit_b", "deco", 38, 14, tile=SCREEN_LIT, ifFlag="area5_done")
obj("treetop_window", "sign", 36, 13, dialogue="treetop_window", label="window")
obj("sprite", "npc", 37, 17, npc="sprite", sprite=29, ifNotFlag="area5_done")
obj("hazel_end", "npc", 37, 17, npc="hazel", sprite=25, ifFlag="area5_done")
obj("dash_end", "npc", 39, 18, npc="dash", sprite=28, ifFlag="area5_done")
# The way home appears when the area is done
obj("portal_c", "deco", 37, 22, tile=EXIT, layer="ground", ifFlag="area5_done")
obj("portal_d", "deco", 38, 22, tile=EXIT, layer="ground", ifFlag="area5_done")
obj("exit_c", "exit", 37, 22, to="Hub", spawn="from_dungeon5", ifFlag="area5_done")
obj("exit_d", "exit", 38, 22, to="Hub", spawn="from_dungeon5", ifFlag="area5_done")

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
                    "value": "Dungeon 5: the Treehouse Studio. Object types are listed in src/scenes/WorldScene.js and docs/content-schema.md."}],
    "tilesets": [{
        "firstgid": 1, "name": "treehouse", "image": "../assets/tiles/treehouse.png",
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

out = os.path.join(ROOT, "maps", "area5.tmj")
with open(out, "w", encoding="utf-8") as f:
    json.dump(tmj, f, indent=1)
print("wrote", os.path.relpath(out, ROOT), f"({W}x{H}, {len(objects)} objects)")
