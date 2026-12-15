"""Builds maps/area3.tmj, Dungeon 3 (Understanding one's digital environment), as a Tiled map.

Like make_area4_map.py: once someone edits the map in Tiled, stop running this script.

    python3 tools/art/make_area3_map.py

Rooms (see docs/content-mapping.md for the puzzles in each):
    Lobby            start, dark until the Settings Glove turns the brightness up (lightAfter), Nadia,
                     the notice board, the tiny plaque, exit back to the village
    Hardware Hall    west wing (3a: compare devices, the noisy speakers block the back door (ringing doors),
                     then the Gadget Bench in the back room)
    Icon Gallery     north wing (3b: icons, the tiny plaque (zoom or shortcuts) opens the back gallery,
                     then the big browser screen)
    Helper Wing      east wing (3b: sign in, the helper kiosk (assistive features), then the robot desk (AI)
                     in the top room)
    Control Room     final room, through the gear door at the back of the Helper Wing

In each wing: the helper's puzzle, then a second puzzle that opens an inner door, then a third puzzle.
When the wing's three puzzles are done, the cog chest appears. The cog of one wing opens the next
wing; all three open the gear door.
"""
import json
import os

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", ".."))
W, H, T = 46, 38, 16

# Tile indices: 0-24 as in make_area2_map.py (recoloured in workshop.png), 25+ the workshop's own
# (make_dungeon_art.py, WORKSHOP_EXTRA).
FLOOR, CRACKED, RUG, TOP, FACE, TORCH, DOOR, DOOR_OPEN, CRACK, PILLAR = 0, 1, 2, 3, 4, 5, 6, 7, 8, 9
STONE, STONE_DOWN, BOARD0, MIRROR, EASEL, CHEST, CHEST_OPEN, EXIT, WINDOW, SHELF = 10, 11, 12, 13, 14, 15, 16, 17, 18, 19
VAULT, PLANT, PLANKS, VFLOOR, TOP_EDGE = 20, 21, 22, 23, 24
(GADGET_SHELF, WORKBENCH, GADGET_BENCH, SPEAKER, FRAME_FOLDER, FRAME_GEAR, FRAME_TRASH, PLAQUE,
 PLAQUE_ZOOMED, BROWSER_SCREEN, KIOSK, KIOSK_ON, SIGNIN_PAD, AI_DESK, DEVICE_TABLE, CONTROL_PANEL,
 CONTROL_PANEL_FIXED, CABLES, GEAR_DOOR, GEAR_DOOR_OPEN, PARTS_BIN, TOOL_RACK) = range(25, 47)
COLLIDES = [3, 4, 5, 6, 8, 9, 12, 13, 14, 15, 16, 18, 19, 20, 21, 24,
            25, 26, 27, 28, 29, 30, 31, 32, 33, 34, 35, 36, 37, 38, 39, 40, 41, 43, 45, 46]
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


def lit_sign(name, x, y, tile, lit_tile, dialogue, done_flag, label):
    """A piece of furniture that changes once its puzzle is done (a deco that follows the flag)."""
    s(x, y, tile)
    obj(name, "sign", x, y, dialogue=dialogue, label=label)
    obj(name + "_lit", "deco", x, y, tile=lit_tile, ifFlag=done_flag)


# ---------------------------------------------------------------- rooms
room(18, 27, 29, 35)                 # Lobby
room(3, 30, 15, 35)                  # Hardware Hall, front
room(3, 21, 15, 27, VFLOOR)          # Hardware Hall, the back room (behind the noisy speakers)
room(16, 32, 17, 33)                 # passage Lobby -> Hardware Hall (always open)
room(18, 18, 29, 24)                 # Icon Gallery
room(20, 13, 27, 15, VFLOOR)         # the back gallery (behind the plaque door)
room(32, 27, 43, 35)                 # Helper Wing, ground floor
room(35, 21, 43, 24, VFLOOR)         # the Helper Wing's top room
room(32, 9, 43, 16, VFLOOR)          # the Control Room (final room)

# Doors cut through the walls (the door objects below draw them)
for (x, y) in [(23, 25), (23, 26), (23, 16), (23, 17), (30, 31), (31, 31), (9, 28), (9, 29),
               (40, 25), (40, 26), (38, 17), (38, 18), (38, 19), (38, 20)]:
    ground[y][x] = FLOOR

# Front-facing walls: a wall tile with floor just below it shows bricks.
for y in range(H - 1):
    for x in range(W):
        if struct[y][x] == TOP and ground[y + 1][x] != EMPTY and struct[y + 1][x] == EMPTY:
            struct[y][x] = FACE

# Gadget shelves along the walls
for (x, y) in [(19, 26), (20, 26), (27, 26), (28, 26),
               (4, 29), (5, 29), (13, 29), (14, 29),
               (4, 20), (5, 20), (13, 20), (14, 20),
               (18, 17), (19, 17), (28, 17), (29, 17),
               (21, 12), (27, 12),
               (32, 26), (33, 26), (42, 26), (43, 26)]:
    if struct[y][x] == FACE:
        s(x, y, GADGET_SHELF)

# Decoration
for y in range(28, 35):          # a rug up the middle of the Lobby
    g(23, y, RUG); g(24, y, RUG)
s(19, 31, WORKBENCH); s(28, 31, WORKBENCH); s(18, 35, PLANT); s(29, 35, PLANT)
s(3, 35, PLANT); s(4, 33, WORKBENCH)
s(29, 21, WORKBENCH); s(18, 24, PLANT)
s(43, 35, PLANT); s(32, 35, PLANT); s(43, 33, WORKBENCH)
for (x, y) in [(5, 23), (6, 23), (12, 25), (33, 14), (34, 14), (41, 14), (36, 9)]:
    g(x, y, CABLES)              # cables on the floor (you can walk over them)
for y in range(10, 16):          # a path to the Gremlin
    g(37, y, RUG); g(38, y, RUG)

# ---------------------------------------------------------------- lobby
obj("from_village", "spawn", 23, 33, facing="up")
g(23, 35, EXIT); g(24, 35, EXIT)
obj("exit_a", "exit", 23, 35, to="Hub", spawn="from_dungeon3")
obj("exit_b", "exit", 24, 35, to="Hub", spawn="from_dungeon3")
obj("nadia", "npc", 21, 29, npc="nadia", sprite=35, ifNotFlag="area3_done")
obj("door_gallery", "door", 23, 25, h=2, flag="got_piece_hardware", dialogue="door_gallery_closed")
obj("door_helper", "door", 30, 31, w=2, flag="got_piece_icons", dialogue="door_helper_closed", closed=6, closedTop=6)
s(26, 28, BOARD0)
obj("workshop_board", "sign", 26, 28, dialogue="workshop_board", label="board")
lit_sign("tiny_plaque", 21, 26, PLAQUE, PLAQUE_ZOOMED, "tiny_plaque", "d3_zoom_done", "plaque")
s(28, 33, PARTS_BIN)
obj("parts_bin", "sign", 28, 33, dialogue="parts_bin", label="parts")
s(26, 26, TOOL_RACK)
obj("tool_rack", "sign", 26, 26, dialogue="tool_rack", label="tools")

# ---------------------------------------------------------------- hardware hall
obj("felix", "npc", 11, 32, npc="felix", sprite=36)
s(13, 31, DEVICE_TABLE)
obj("device_table", "sign", 13, 31, dialogue="device_table", label="devices")
# The noisy speakers block the back room: doors that "ring" (notes pop out) until the sound is fixed
obj("speakers", "door", 9, 28, h=2, flag="d3_mute_done", dialogue="speaker", ring=True,
    closed=SPEAKER, closedTop=SPEAKER, openTile=-1, label="speaker")
s(9, 22, GADGET_BENCH)
obj("gadget_bench", "sign", 9, 22, dialogue="gadget_bench", label="bench")
obj("chest_hardware", "chest", 11, 22, flag="opened_chest_hardware", dialogue="chest_hardware", ifFlag="d3_compare_done,d3_mute_done,d3_parts_done")

# ---------------------------------------------------------------- icon gallery
obj("amara", "npc", 20, 21, npc="amara", sprite=37)
for x, t in ((24, FRAME_FOLDER), (26, FRAME_GEAR), (28, FRAME_TRASH)):
    s(x, 17, t)
    obj("icon_frame_" + str(x), "sign", x, 17, dialogue="icon_frame", label="frame")
lit_sign("gallery_plaque", 22, 17, PLAQUE, PLAQUE_ZOOMED, "gallery_plaque", "d3_zoom_done", "plaque")
obj("door_backgallery", "door", 23, 16, h=2, flag="d3_zoom_done", dialogue="door_backgallery_closed")
s(24, 13, BROWSER_SCREEN)
obj("browser_screen", "sign", 24, 13, dialogue="browser_screen", label="browser")
obj("chest_icons", "chest", 26, 14, flag="opened_chest_icons", dialogue="chest_icons", ifFlag="d3_icons_done,d3_zoom_done,d3_browser_done")

# ---------------------------------------------------------------- helper wing
obj("sol", "npc", 36, 30, npc="sol", sprite=38, ifNotFlag="area3_done")
s(34, 28, SIGNIN_PAD)
obj("signin_pad", "sign", 34, 28, dialogue="signin_pad", label="signin")
lit_sign("kiosk", 37, 26, KIOSK, KIOSK_ON, "kiosk", "d3_helpers_done", "kiosk")
s(35, 26, BOARD0)
obj("helper_poster", "sign", 35, 26, dialogue="helper_poster", label="poster")
obj("door_top", "door", 40, 25, h=2, flag="d3_helpers_done", dialogue="door_top_closed")
s(42, 21, AI_DESK)
obj("ai_desk", "sign", 42, 21, dialogue="ai_desk", label="aidesk")
obj("chest_helpers", "chest", 43, 22, flag="opened_chest_helpers", dialogue="chest_helpers", ifFlag="d3_signin_done,d3_helpers_done,d3_ai_done")
obj("door_control", "door", 38, 17, h=4, flag="got_piece_hardware,got_piece_icons,got_piece_helpers", dialogue="door_control_closed",
    closed=GEAR_DOOR, closedTop=GEAR_DOOR, openTile=GEAR_DOOR_OPEN)

# ---------------------------------------------------------------- the control room (final room)
for x in (34, 35, 41, 42):
    lit_sign("control_panel_" + str(x), x, 10, CONTROL_PANEL, CONTROL_PANEL_FIXED, "control_panel", "area3_done", "panel")
s(33, 13, PARTS_BIN)
obj("gremlin_bed", "sign", 33, 13, dialogue="gremlin_bed", label="bed")
obj("gremlin", "npc", 38, 11, npc="gremlin", sprite=39, ifNotFlag="area3_done")
obj("nadia_end", "npc", 37, 12, npc="nadia", sprite=35, ifFlag="area3_done")
obj("sol_end", "npc", 39, 12, npc="sol", sprite=38, ifFlag="area3_done")
# The way home appears when the area is done
obj("portal_c", "deco", 34, 15, tile=EXIT, layer="ground", ifFlag="area3_done")
obj("portal_d", "deco", 35, 15, tile=EXIT, layer="ground", ifFlag="area3_done")
obj("exit_c", "exit", 34, 15, to="Hub", spawn="from_dungeon3", ifFlag="area3_done")
obj("exit_d", "exit", 35, 15, to="Hub", spawn="from_dungeon3", ifFlag="area3_done")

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
                    "value": "Dungeon 3: the Gadget Workshop. Object types are listed in src/scenes/WorldScene.js and docs/content-schema.md."}],
    "tilesets": [{
        "firstgid": 1, "name": "workshop", "image": "../assets/tiles/workshop.png",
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

out = os.path.join(ROOT, "maps", "area3.tmj")
with open(out, "w", encoding="utf-8") as f:
    json.dump(tmj, f, indent=1)
print("wrote", os.path.relpath(out, ROOT), f"({W}x{H}, {len(objects)} objects)")
