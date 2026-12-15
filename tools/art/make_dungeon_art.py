"""Draws the placeholder art for the dungeons, the puzzle pictures and the icons.

Everything here is drawn by this script (CC0, see assets/CREDITS.md). Run it again
after changing something:

    python3 tools/art/make_dungeon_art.py

Needs Pillow. Writes:
    assets/tiles/dungeon.png      16x16 dungeon tiles, 8 per row (index list in TILES)
    assets/tiles/foundry.png      the Robot Foundry (Dungeon 7): the same tiles recoloured, then FOUNDRY_EXTRA
    assets/tiles/arcade.png       the Echo Arcade (Dungeon 1): the same tiles recoloured, then ARCADE_EXTRA
    assets/tiles/lighthouse.png   the Lighthouse Post (Dungeon 6): the same tiles recoloured, then LIGHTHOUSE_EXTRA
    assets/tiles/treehouse.png    the Treehouse Studio (Dungeon 5): the same tiles recoloured, then TREEHOUSE_EXTRA
    assets/tiles/archive.png      the Great Archive (Dungeon 4): the same tiles recoloured, then ARCHIVE_EXTRA
    assets/tiles/workshop.png     the Gadget Workshop (Dungeon 3): the same tiles recoloured, then WORKSHOP_EXTRA
    assets/sprites/fx.png         16x16 world sprites: traces, key stones, lantern, pieces
    assets/sprites/icons.png      16x16 icons used in puzzle cards (names in ICONS)
    assets/pictures/*.png         pictures for "spot" and "predict" puzzles (no words in
                                  the pictures: any text is laid over them from /content,
                                  so it can be English or French)
"""
import os
import random
from PIL import Image, ImageDraw

import make_placeholder_art as base

ROOT = base.ROOT
T = 16
P = base.P
hexc = base.hexc
put, rect, circle, outline, over = base.put, base.rect, base.circle, base.outline, base.over
rnd = random.Random(11)

D = {
    "f1": hexc("5a5470"), "f2": hexc("4e4863"), "f3": hexc("67607e"),
    "wt": hexc("2a2538"), "wT": hexc("3a3450"),
    "b1": hexc("7a6f96"), "b2": hexc("665c80"), "b3": hexc("8f84ab"),
    "ru": hexc("7a3a8a"), "rU": hexc("9a52ac"), "rg": hexc("e0b440"),
    "pl": hexc("a48a5e"), "pL": hexc("bca06e"), "pD": hexc("806a46"),
    "vt": hexc("3a5a8a"), "vT": hexc("4a6ea4"), "vD": hexc("2c4670"),
    "glow": hexc("ffe680"), "glow2": hexc("fff4c0"), "cyan": hexc("8ff0ff"),
}


def tile(fn=None):
    im = Image.new("RGBA", (T, T), (0, 0, 0, 0))
    if fn:
        for y in range(T):
            for x in range(T):
                im.putpixel((x, y), fn(x, y))
    return im


def floor():
    im = tile(lambda x, y: rnd.choices([D["f1"], D["f2"], D["f3"]], [75, 15, 10])[0])
    rect(im, 0, 0, 15, 0, D["f2"]); rect(im, 0, 0, 0, 15, D["f2"])
    rect(im, 8, 8, 15, 8, D["f2"]); rect(im, 8, 0, 8, 7, D["f2"])
    return im


def floor_cracked():
    im = floor()
    for (x, y) in [(3, 4), (4, 5), (5, 5), (6, 6), (6, 7), (7, 8), (11, 11), (12, 12)]:
        put(im, x, y, D["wt"])
    return im


def rug():
    im = tile(lambda x, y: D["ru"])
    rect(im, 0, 0, 15, 0, D["rg"]); rect(im, 0, 15, 15, 15, D["rg"])
    for x in range(1, 16, 4):
        put(im, x, 7, D["rU"]); put(im, x + 1, 8, D["rU"])
    return im


def wall_top():
    im = tile(lambda x, y: D["wt"])
    for x in range(0, 16, 5):
        put(im, x, rnd.randint(0, 15), D["wT"])
    return im


def bricks(c1="b1", c2="b2", c3="b3"):
    im = tile(lambda x, y: D[c1])
    for y in (3, 7, 11, 15):
        rect(im, 0, y, 15, y, D[c2])
    for row, y0 in enumerate((0, 4, 8, 12)):
        off = 0 if row % 2 == 0 else 4
        for x in range(off, 16, 8):
            rect(im, x, y0, x, y0 + 2, D[c2])
        rect(im, off + 1, y0, off + 3, y0, D[c3])
    return im


def wall_face():
    return bricks()


def wall_torch():
    im = bricks()
    rect(im, 7, 7, 8, 12, P["wD"])
    rect(im, 6, 4, 9, 7, P["k"])
    rect(im, 7, 2, 8, 6, D["glow"]); put(im, 7, 1, D["glow2"]); put(im, 8, 3, P["ro"])
    return im


def door_closed():
    im = bricks()
    rect(im, 2, 1, 13, 15, P["k"])
    rect(im, 3, 2, 12, 15, P["wd"])
    for x in (5, 8, 11):
        rect(im, x, 2, x, 15, P["wD"])
    rect(im, 3, 7, 12, 8, P["r3"])
    put(im, 10, 10, D["glow"])
    return im


def door_open():
    im = bricks()
    rect(im, 2, 1, 13, 15, P["k"])
    rect(im, 3, 2, 12, 15, hexc("15121e"))
    rect(im, 3, 14, 12, 15, D["f2"])
    return im


def wall_crack():
    """Looks like a wall. In lantern light a door-shaped crack shows (drawn by the fx sprite)."""
    im = bricks()
    for (x, y) in [(5, 3), (6, 4), (6, 5), (5, 6), (6, 8), (7, 9), (6, 11)]:
        put(im, x, y, D["b2"])
    return im


def pillar():
    im = floor()
    top = Image.new("RGBA", (T, T), (0, 0, 0, 0))
    rect(top, 4, 1, 11, 15, D["b1"]); rect(top, 4, 1, 5, 15, D["b3"]); rect(top, 10, 1, 11, 15, D["b2"])
    rect(top, 3, 0, 12, 2, D["b3"]); rect(top, 3, 13, 12, 15, D["b2"])
    outline(top)
    return over(im, top)


def keystone(pressed=False):
    im = floor()
    top = Image.new("RGBA", (T, T), (0, 0, 0, 0))
    if pressed:
        rect(top, 3, 6, 12, 13, D["vD"]); rect(top, 4, 7, 11, 12, D["vt"])
        rect(top, 6, 8, 9, 11, D["glow"])
    else:
        rect(top, 3, 4, 12, 12, D["vT"]); rect(top, 3, 12, 12, 13, D["vD"]); rect(top, 4, 5, 11, 11, D["vt"])
        rect(top, 7, 6, 8, 10, D["b3"]); rect(top, 6, 6, 9, 6, D["b3"])  # a little key shape
    outline(top)
    return over(im, top)


def board():
    im = floor()
    top = Image.new("RGBA", (T, T), (0, 0, 0, 0))
    rect(top, 3, 11, 4, 15, P["wD"]); rect(top, 11, 11, 12, 15, P["wD"])
    rect(top, 1, 2, 14, 11, P["wd"]); rect(top, 2, 3, 13, 10, hexc("c9a46a"))
    rect(top, 3, 4, 7, 7, P["wh"]); rect(top, 9, 4, 12, 6, P["pk"]); rect(top, 8, 8, 12, 9, P["w4"])
    outline(top)
    return over(im, top)


def mirror():
    im = floor()
    top = Image.new("RGBA", (T, T), (0, 0, 0, 0))
    rect(top, 3, 1, 12, 14, D["rg"]); rect(top, 4, 2, 11, 13, hexc("a8d4ff"))
    rect(top, 5, 3, 6, 8, P["wh"]); rect(top, 2, 14, 13, 15, P["wD"])
    outline(top)
    return over(im, top)


def easel():
    im = planks()
    top = Image.new("RGBA", (T, T), (0, 0, 0, 0))
    rect(top, 3, 9, 3, 15, P["wD"]); rect(top, 12, 9, 12, 15, P["wD"])
    rect(top, 2, 1, 13, 10, P["wD"]); rect(top, 3, 2, 12, 9, hexc("a8d4ff"))
    rect(top, 3, 7, 12, 9, P["g2"]); circle(top, 10, 4, 1.5, P["ye"])
    outline(top)
    return over(im, top)


def chest(open_=False):
    im = floor()
    top = Image.new("RGBA", (T, T), (0, 0, 0, 0))
    rect(top, 2, 6, 13, 14, P["wd"]); rect(top, 2, 9, 13, 9, P["wD"])
    rect(top, 2, 6, 2, 14, D["rg"]); rect(top, 13, 6, 13, 14, D["rg"])
    if open_:
        rect(top, 2, 3, 13, 6, P["wD"]); rect(top, 3, 6, 12, 8, D["glow"])
    else:
        rect(top, 2, 4, 13, 6, P["wd"]); rect(top, 7, 8, 8, 10, D["rg"])
    outline(top)
    return over(im, top)


def exit_tile():
    im = floor()
    circle(im, 7.5, 7.5, 6.5, hexc("3a2b5c"))
    circle(im, 7.5, 7.5, 4.5, hexc("5a3a8a"))
    circle(im, 7.5, 7.5, 2.5, P["g4"])
    return im


def window_wall():
    im = bricks()
    rect(im, 3, 2, 12, 12, P["k"]); rect(im, 4, 3, 11, 11, hexc("a8d4ff"))
    rect(im, 4, 9, 11, 11, P["g2"]); rect(im, 7, 3, 8, 11, P["k"]); rect(im, 4, 7, 11, 7, P["k"])
    return im


def shelf():
    im = bricks()
    rect(im, 1, 1, 14, 15, P["wD"])
    for y in (5, 10, 15):
        rect(im, 1, y, 14, y, P["wd"])
    for i, x in enumerate(range(2, 14, 2)):
        for y0 in (1, 6, 11):
            rect(im, x, y0 + (i % 2), x, y0 + 3, [P["ro"], P["bl"], P["g1"], P["ye"]][(i + y0) % 4])
    return im


def vault_door():
    im = bricks("vt", "vD", "vT")
    rect(im, 2, 1, 13, 15, P["k"]); rect(im, 3, 2, 12, 15, D["rg"])
    circle(im, 7.5, 8, 3.5, P["gd"]); circle(im, 7.5, 8, 1.5, P["k"])
    return im


def plant():
    im = floor()
    top = Image.new("RGBA", (T, T), (0, 0, 0, 0))
    rect(top, 5, 10, 10, 15, P["rd"]); rect(top, 4, 10, 11, 11, P["ro"])
    circle(top, 7.5, 6, 4.5, P["t2"]); circle(top, 6, 5, 2, P["t3"])
    outline(top)
    return over(im, top)


def planks():
    im = tile(lambda x, y: D["pl"])
    for y in (3, 7, 11, 15):
        rect(im, 0, y, 15, y, D["pD"])
    for row, y0 in enumerate((0, 4, 8, 12)):
        x = (row * 5) % 16
        rect(im, x, y0, x, y0 + 2, D["pD"]); put(im, (x + 7) % 16, y0 + 1, D["pL"])
    return im


def vault_floor():
    im = tile(lambda x, y: D["vt"])
    rect(im, 0, 0, 15, 0, D["vD"]); rect(im, 0, 0, 0, 15, D["vD"])
    rect(im, 1, 1, 15, 1, D["vT"]); rect(im, 1, 1, 1, 15, D["vT"])
    return im


def wall_top_edge():
    im = wall_top()
    rect(im, 0, 13, 15, 15, D["b2"])
    return im


TILES = [
    ("floor", floor, False),              # 0
    ("floor_cracked", floor_cracked, False),  # 1
    ("rug", rug, False),                  # 2
    ("wall_top", wall_top, True),         # 3
    ("wall_face", wall_face, True),       # 4
    ("wall_torch", wall_torch, True),     # 5
    ("door_closed", door_closed, True),   # 6
    ("door_open", door_open, False),      # 7
    ("wall_crack", wall_crack, True),     # 8
    ("pillar", pillar, True),             # 9
    ("keystone", keystone, False),        # 10
    ("keystone_down", lambda: keystone(True), False),  # 11
    ("board", board, True),               # 12
    ("mirror", mirror, True),             # 13
    ("easel", easel, True),               # 14
    ("chest", chest, True),               # 15
    ("chest_open", lambda: chest(True), True),  # 16
    ("exit", exit_tile, False),           # 17
    ("window_wall", window_wall, True),   # 18
    ("shelf", shelf, True),               # 19
    ("vault_door", vault_door, True),     # 20
    ("plant", plant, True),               # 21
    ("planks", planks, False),            # 22
    ("vault_floor", vault_floor, False),  # 23
    ("wall_top_edge", wall_top_edge, True),  # 24
]


def build_tiles():
    cols = 8
    rows = (len(TILES) + cols - 1) // cols
    sheet = Image.new("RGBA", (cols * T, rows * T), (0, 0, 0, 0))
    for i, (_, fn, _) in enumerate(TILES):
        sheet.paste(fn(), ((i % cols) * T, (i // cols) * T))
    path = os.path.join(ROOT, "assets", "tiles", "dungeon.png")
    sheet.save(path)
    return path


# ---------------------------------------------------------------- fx sprites
def fx_footprints(n=2, color="glow"):
    im = tile()
    spots = [(4, 11), (10, 7), (5, 3)][:n] if n <= 3 else [(4, 12), (10, 9), (4, 6), (10, 2)]
    for (x, y) in spots:
        rect(im, x, y, x + 2, y + 3, D[color]); put(im, x + 1, y - 1, D[color])
    return im


def fx_trace_door():
    im = tile()
    for y in range(2, 16):
        put(im, 3, y, D["glow"]); put(im, 12, y, D["glow"])
    for x in range(4, 12):
        put(im, x, 1, D["glow"])
    put(im, 10, 9, D["glow2"])
    return im


def fx_sparkle(big=False):
    im = tile()
    c = 7
    r = 5 if big else 3
    for i in range(-r, r + 1):
        put(im, c + i, c, D["glow2"] if abs(i) < 2 else D["glow"])
        put(im, c, c + i, D["glow2"] if abs(i) < 2 else D["glow"])
    return im


def fx_lantern():
    im = tile()
    rect(im, 6, 1, 9, 2, P["k"]); rect(im, 5, 3, 10, 13, P["k"])
    rect(im, 6, 4, 9, 12, D["glow"]); rect(im, 7, 5, 8, 10, D["glow2"])
    rect(im, 4, 13, 11, 14, D["rg"])
    return outline(im)


def fx_piece(i):
    """One third of the area badge, as a gem shard."""
    im = tile()
    colours = [P["pk"], hexc("8ff0ff"), D["glow"]]
    c = colours[i % 3]
    pts = [(7, 2), (12, 7), (7, 14), (3, 7)]
    ImageDraw.Draw(im).polygon(pts, fill=c)
    rect(im, 6, 5, 7, 8, P["wh"])
    return outline(im)


def fx_badge():
    im = tile()
    circle(im, 7.5, 7.5, 6.5, D["rg"]); circle(im, 7.5, 7.5, 5, hexc("7a3a8a"))
    rect(im, 6, 4, 9, 11, D["glow"]); rect(im, 5, 6, 10, 9, D["glow"])
    return outline(im)


def fx_glow_ring():
    im = tile()
    for y in range(T):
        for x in range(T):
            d = ((x - 7.5) ** 2 + (y - 7.5) ** 2) ** 0.5
            if 5.5 < d < 7.5:
                im.putpixel((x, y), (255, 230, 128, 140))
    return im


def fx_quest_mark():
    """A small speech bubble with a star: this villager could use a hand."""
    im = tile()
    rect(im, 3, 2, 12, 10, P["wh"]); rect(im, 4, 1, 11, 11, P["wh"])
    rect(im, 6, 11, 8, 12, P["wh"]); put(im, 7, 13, P["wh"])
    rect(im, 7, 3, 8, 7, D["rg"]); rect(im, 7, 9, 8, 9, D["rg"])
    return outline(im)


def fx_feather():
    """The golden feather, a gift from the ducks."""
    im = tile()
    for i in range(10):
        put(im, 3 + i, 13 - i, P["wd"])
    ImageDraw.Draw(im).polygon([(6, 10), (5, 5), (10, 2), (13, 3), (12, 7), (8, 11)], fill=D["rg"])
    for i in range(5):
        put(im, 7 + i, 8 - i, D["glow2"])
    return outline(im)


def fx_duck_tracks():
    """Webbed footprints that only the lantern shows."""
    im = tile()
    for (x, y) in [(4, 11), (10, 5)]:
        put(im, x, y - 2, D["glow"]); put(im, x - 2, y, D["glow"]); put(im, x + 2, y, D["glow"])
        put(im, x - 1, y - 1, D["glow"]); put(im, x + 1, y - 1, D["glow"]); put(im, x, y - 1, D["glow2"]); put(im, x, y, D["glow"])
        put(im, x, y + 1, D["glow"])
    return im


def fx_scroll():
    """The Command Scroll: a rolled-up paper with arrows on it."""
    im = tile()
    rect(im, 3, 3, 12, 12, P["f1"]); rect(im, 2, 2, 13, 3, P["f2"]); rect(im, 2, 12, 13, 13, P["f2"])
    for (x, y) in [(5, 6), (6, 5), (6, 6), (6, 7), (7, 6)]:
        put(im, x, y, P["bl"])
    for (x, y) in [(10, 8), (9, 9), (10, 9), (11, 9), (10, 10)]:
        put(im, x, y, P["ro"])
    rect(im, 5, 10, 8, 10, P["r3"])
    return outline(im)


def gear(im, cx, cy, r, c, hole=None):
    for a in range(8):
        import math
        x = cx + math.cos(a * math.pi / 4) * (r + 1.2)
        y = cy + math.sin(a * math.pi / 4) * (r + 1.2)
        rect(im, int(round(x - 1)), int(round(y - 1)), int(round(x)), int(round(y)), c)
    circle(im, cx, cy, r, c)
    if hole:
        circle(im, cx, cy, max(1, r / 2.6), hole)


def fx_gear_piece(i):
    """One third of the Digital Resources Badge, as a gear."""
    im = tile()
    colours = [hexc("e8783a"), hexc("3ab0e8"), hexc("6ad04a")]
    gear(im, 7.5, 7.5, 4.6, colours[i % 3], (0, 0, 0, 0))
    return outline(im)


def fx_badge7():
    im = tile()
    circle(im, 7.5, 7.5, 6.5, D["rg"]); circle(im, 7.5, 7.5, 5, hexc("2c4670"))
    gear(im, 7.5, 7.5, 2.6, D["glow"], hexc("2c4670"))
    return outline(im)


def fx_charm():
    """The Quiet Charm: a small bell with a line through it, on a string."""
    im = tile()
    rect(im, 7, 0, 8, 3, P["r3"])
    rect(im, 5, 5, 10, 10, hexc("8ff0ff")); rect(im, 6, 4, 9, 4, hexc("8ff0ff")); rect(im, 3, 11, 12, 12, hexc("8ff0ff"))
    rect(im, 4, 10, 11, 10, hexc("8ff0ff")); rect(im, 7, 13, 8, 14, hexc("3a6a8a"))
    for i in range(12):
        put(im, 2 + i, 13 - i, P["ro"])
    return outline(im)


def fx_token(i):
    """One third of the Balance Badge: an arcade token."""
    im = tile()
    colours = [hexc("f27aa8"), hexc("6ad04a"), hexc("3ab0e8")]
    circle(im, 7.5, 7.5, 6, colours[i % 3]); circle(im, 7.5, 7.5, 4, P["wh"]); circle(im, 7.5, 7.5, 3, colours[i % 3])
    put(im, 5, 4, P["wh"]); put(im, 4, 5, P["wh"])
    return outline(im)


def fx_badge1():
    """The Balance Badge: a scale with one side a screen, the other a tree."""
    im = tile()
    circle(im, 7.5, 7.5, 6.5, D["rg"]); circle(im, 7.5, 7.5, 5, hexc("3a2b5c"))
    rect(im, 7, 4, 8, 11, P["wh"]); rect(im, 3, 5, 12, 5, P["wh"])
    rect(im, 3, 7, 5, 8, hexc("8ff0ff")); rect(im, 10, 7, 12, 8, P["g2"]); rect(im, 5, 11, 10, 11, P["wh"])
    return outline(im)



def fx_ding():
    """What a ringing bell gives off: a note and two sound waves."""
    im = tile()
    yel, pink = hexc("ffe14a"), hexc("ff6ec7")
    rect(im, 6, 3, 7, 10, yel); rect(im, 8, 3, 10, 4, yel); rect(im, 10, 5, 10, 5, yel)
    circle(im, 5, 11, 2.2, yel)
    for (x, y) in [(12, 6), (13, 7), (13, 8), (12, 9), (1, 6), (0, 7), (0, 8), (1, 9)]:
        put(im, x, y, pink)
    return outline(im)


def fx_builder():
    """The Message Builder: an envelope with a pencil."""
    im = tile()
    rect(im, 1, 5, 12, 13, P["wh"])
    for i in range(6):
        put(im, 1 + i, 5 + i, P["r3"]); put(im, 12 - i, 5 + i, P["r3"])
    for i in range(7):
        rect(im, 8 + i, 7 - i, 9 + i, 8 - i, P["ye"])
    put(im, 8, 9, P["k"]); put(im, 15, 1, P["pk"])
    return outline(im)


def fx_lens(i):
    """One of the three lenses of the great lamp: blue, gold or green glass in a brass ring."""
    im = tile()
    colours = [hexc("3ab0e8"), hexc("ffd84a"), hexc("6ad04a")]
    circle(im, 7.5, 7.5, 6.5, hexc("b8902a")); circle(im, 7.5, 7.5, 5, colours[i % 3])
    put(im, 5, 4, P["wh"]); put(im, 4, 5, P["wh"]); put(im, 6, 4, P["wh"])
    return outline(im)


def fx_badge6():
    """The Beacon Badge: a lighthouse with its light on."""
    im = tile()
    circle(im, 7.5, 7.5, 6.5, D["rg"]); circle(im, 7.5, 7.5, 5, hexc("1d3466"))
    rect(im, 6, 6, 9, 12, P["wh"]); rect(im, 6, 8, 9, 9, P["ro"]); rect(im, 6, 4, 9, 5, P["ye"])
    put(im, 4, 4, P["ye"]); put(im, 11, 4, P["ye"]); put(im, 3, 3, P["ye"]); put(im, 12, 3, P["ye"])
    return outline(im)


def fx_quill():
    """The Team Quill: a feather pen with four coloured stripes, one for each teammate."""
    im = tile()
    for i in range(10):
        rect(im, 3 + i, 12 - i, 4 + i, 13 - i, P["wh"])
    for i, c in enumerate((hexc("f2a65a"), hexc("7fc8f0"), hexc("a8d86a"), hexc("d8a0e8"))):
        put(im, 7 + i * 2, 9 - i * 2, c); put(im, 8 + i * 2, 9 - i * 2, c)
    rect(im, 1, 14, 2, 15, P["k"]); put(im, 3, 13, P["gd"])
    return outline(im)


def fx_leaf(i):
    """One of the three golden leaves of the treetop lift: a pointed leaf with a vein and a stem."""
    im = tile()
    width = (3.6, 4.0, 3.3)[i % 3]
    for y in range(T):
        for x in range(T):
            a = (x - y) / 1.414          # along the leaf, bottom-left to top-right
            b = (x + y - 15) / 1.414     # across the leaf
            if abs(a) < 7.5 and abs(b) < width * (1 - (a / 7.5) ** 2):
                put(im, x, y, hexc("ffd84a") if b < -0.6 else hexc("e0b440"))
    for k in range(3, 12):
        put(im, k, 15 - k, hexc("b8902a"))
    put(im, 1, 14, hexc("8a6a20")); put(im, 2, 13, hexc("8a6a20"))
    return outline(im)


def fx_badge5():
    """The Teamwork Badge: four coloured hands around a golden leaf."""
    im = tile()
    circle(im, 7.5, 7.5, 6.5, D["rg"]); circle(im, 7.5, 7.5, 5, hexc("2c5a2a"))
    for (x, y, c) in [(7, 2, "f2a65a"), (12, 7, "7fc8f0"), (7, 12, "a8d86a"), (2, 7, "d8a0e8")]:
        rect(im, x, y, x + 1, y + 1, hexc(c))
    circle(im, 7.5, 7.5, 2.5, P["ye"])
    return outline(im)


def fx_search_lens():
    """The Search Lens: a big brass magnifying glass."""
    im = tile()
    circle(im, 6, 6, 5, P["gd"]); circle(im, 6, 6, 3.6, hexc("bfe8ff")); put(im, 4, 4, P["wh"]); put(im, 5, 4, P["wh"])
    for i in range(5):
        rect(im, 9 + i, 9 + i, 10 + i, 10 + i, P["wd"])
    return outline(im)


def fx_bookmark(i):
    """A golden bookmark with a coloured jewel (one per wing)."""
    im = tile()
    rect(im, 5, 1, 10, 14, D["rg"]); rect(im, 6, 2, 9, 13, P["ye"])
    put(im, 7, 14, (0, 0, 0, 0)); put(im, 8, 14, (0, 0, 0, 0)); put(im, 7, 13, D["rg"]); put(im, 8, 13, D["rg"])
    circle(im, 7.5, 5.5, 1.6, hexc(["c0453b", "3a64b8", "4c9a3f"][i]))
    return outline(im)


def fx_badge4():
    """The Organizer Badge: a folder with a golden check, in a gold ring."""
    im = tile()
    circle(im, 7.5, 7.5, 6.5, D["rg"]); circle(im, 7.5, 7.5, 5, hexc("5a2a2a"))
    rect(im, 4, 5, 7, 6, P["gd"]); rect(im, 4, 6, 11, 10, P["ye"])
    put(im, 6, 8, P["g1"]); put(im, 7, 9, P["g1"]); put(im, 8, 8, P["g1"]); put(im, 9, 7, P["g1"])
    return outline(im)


def fx_glint():
    """A shining tag, seen only through the Search Lens."""
    im = tile()
    rect(im, 4, 6, 11, 10, P["wh"]); put(im, 4, 6, (0, 0, 0, 0)); put(im, 5, 8, P["k"])
    rect(im, 7, 8, 10, 8, P["r1"])
    for (x, y) in [(2, 3), (13, 3), (2, 13), (13, 13), (7, 2)]:
        put(im, x, y, D["glow2"])
    return outline(im)


def fx_glove():
    """The Settings Glove: an orange work glove with a little panel of switches on the back."""
    im = tile()
    for x in (3, 5, 7, 9):
        rect(im, x, 1, x + 1, 6, hexc("e8783a"))
    rect(im, 3, 5, 11, 12, hexc("e8783a")); rect(im, 11, 6, 13, 9, hexc("e8783a"))
    rect(im, 4, 13, 10, 14, hexc("b85a2a"))
    rect(im, 5, 7, 9, 10, P["r3"]); put(im, 6, 8, P["ye"]); put(im, 8, 8, hexc("8ff0ff")); put(im, 6, 9, P["g2"]); put(im, 8, 9, P["pk"])
    return outline(im)


def fx_cog(i):
    """A golden cog with a coloured centre (one per wing): a piece of the Gadget Badge."""
    im = tile()
    d = ImageDraw.Draw(im)
    for (x, y) in [(7, 1), (7, 12), (1, 7), (12, 7), (3, 3), (11, 3), (3, 11), (11, 11)]:
        rect(im, x, y, x + 1, y + 1, P["ye"]) if (x, y) in [(7, 1), (7, 12), (1, 7), (12, 7)] else rect(im, x, y, x + 1, y + 1, P["gd"])
    circle(im, 7.5, 7.5, 5, P["ye"]); circle(im, 7.5, 7.5, 2.6, hexc(["e8783a", "3a64b8", "8a4ab0"][i]))
    put(im, 7, 7, P["wh"])
    return outline(im)


def fx_badge3():
    """The Gadget Badge: a glowing switch in a gold ring."""
    im = tile()
    circle(im, 7.5, 7.5, 6.5, D["rg"]); circle(im, 7.5, 7.5, 5, hexc("1e3a4a"))
    rect(im, 4, 6, 11, 9, P["wh"]); rect(im, 8, 5, 11, 10, P["g2"]); put(im, 9, 7, P["wh"])
    return outline(im)


FX = [
    ("traces1", lambda: fx_footprints(1)),   # 0
    ("traces2", lambda: fx_footprints(2)),   # 1
    ("traces3", lambda: fx_footprints(3)),   # 2
    ("trace_door", fx_trace_door),           # 3
    ("sparkle", fx_sparkle),                 # 4
    ("sparkle_big", lambda: fx_sparkle(True)),  # 5
    ("lantern", fx_lantern),                 # 6
    ("piece0", lambda: fx_piece(0)),         # 7
    ("piece1", lambda: fx_piece(1)),         # 8
    ("piece2", lambda: fx_piece(2)),         # 9
    ("badge", fx_badge),                     # 10
    ("glow_ring", fx_glow_ring),             # 11
    ("traces_cyan", lambda: fx_footprints(4, "cyan")),  # 12
    ("quest_mark", fx_quest_mark),           # 13
    ("feather", fx_feather),                 # 14
    ("duck_tracks", fx_duck_tracks),         # 15
    # Dungeon 7, the Robot Foundry
    ("scroll", fx_scroll),                   # 16
    ("gear0", lambda: fx_gear_piece(0)),     # 17
    ("gear1", lambda: fx_gear_piece(1)),     # 18
    ("gear2", lambda: fx_gear_piece(2)),     # 19
    ("badge7", fx_badge7),                   # 20
    # Dungeon 1, the Echo Arcade
    ("charm", fx_charm),                     # 21
    ("token0", lambda: fx_token(0)),         # 22
    ("token1", lambda: fx_token(1)),         # 23
    ("token2", lambda: fx_token(2)),         # 24
    ("badge1", fx_badge1),                   # 25
    ("ding", fx_ding),                       # 26
    # Dungeon 6, the Lighthouse Post
    ("builder", fx_builder),                 # 27
    ("lens0", lambda: fx_lens(0)),           # 28
    ("lens1", lambda: fx_lens(1)),           # 29
    ("lens2", lambda: fx_lens(2)),           # 30
    ("badge6", fx_badge6),                   # 31
    # Dungeon 5, the Treehouse Studio
    ("quill", fx_quill),                     # 32
    ("leaf0", lambda: fx_leaf(0)),           # 33
    ("leaf1", lambda: fx_leaf(1)),           # 34
    ("leaf2", lambda: fx_leaf(2)),           # 35
    ("badge5", fx_badge5),                   # 36
    # Dungeon 4, the Great Archive
    ("search_lens", fx_search_lens),         # 37
    ("bookmark0", lambda: fx_bookmark(0)),   # 38
    ("bookmark1", lambda: fx_bookmark(1)),   # 39
    ("bookmark2", lambda: fx_bookmark(2)),   # 40
    ("badge4", fx_badge4),                   # 41
    ("glint", fx_glint),                     # 42
    # Dungeon 3, the Gadget Workshop
    ("glove", fx_glove),                     # 43
    ("cog0", lambda: fx_cog(0)),             # 44
    ("cog1", lambda: fx_cog(1)),             # 45
    ("cog2", lambda: fx_cog(2)),             # 46
    ("badge3", fx_badge3),                   # 47
]


def build_fx():
    sheet = Image.new("RGBA", (len(FX) * T, T), (0, 0, 0, 0))
    for i, (_, fn) in enumerate(FX):
        sheet.paste(fn(), (i * T, 0))
    path = os.path.join(ROOT, "assets", "sprites", "fx.png")
    sheet.save(path)
    return path


# ---------------------------------------------------------------- icons for puzzle cards
def ic():
    return Image.new("RGBA", (T, T), (0, 0, 0, 0))


def i_post():
    im = ic(); rect(im, 1, 2, 14, 13, P["wh"]); rect(im, 2, 3, 13, 8, P["w2"]); rect(im, 2, 6, 13, 8, P["g2"])
    circle(im, 10, 4, 1, P["ye"]); rect(im, 2, 10, 10, 10, P["r1"]); rect(im, 2, 12, 7, 12, P["r1"]); return outline(im)


def i_like():
    im = ic(); circle(im, 5, 6, 3, P["pk"]); circle(im, 10, 6, 3, P["pk"])
    ImageDraw.Draw(im).polygon([(2, 7), (13, 7), (7.5, 13)], fill=P["pk"]); put(im, 4, 5, P["wh"]); return outline(im)


def i_comment():
    im = ic(); rect(im, 1, 2, 14, 10, P["wh"]); ImageDraw.Draw(im).polygon([(4, 10), (8, 10), (4, 14)], fill=P["wh"])
    for x in (4, 7, 10):
        rect(im, x, 6, x + 1, 6, P["r3"])
    return outline(im)


def i_photo():
    im = ic(); rect(im, 1, 4, 14, 13, P["k"]); rect(im, 2, 5, 13, 12, P["r1"]); circle(im, 7.5, 8.5, 3, P["k"])
    circle(im, 7.5, 8.5, 2, P["w2"]); rect(im, 4, 2, 7, 4, P["k"]); return outline(im)


def i_game():
    im = ic(); rect(im, 1, 5, 14, 11, P["r1"]); rect(im, 3, 7, 5, 7, P["k"]); rect(im, 4, 6, 4, 8, P["k"])
    put(im, 10, 7, P["ro"]); put(im, 12, 8, P["bl"]); return outline(im)


def i_house():
    im = ic(); ImageDraw.Draw(im).polygon([(1, 8), (7.5, 2), (14, 8)], fill=P["ro"]); rect(im, 3, 8, 12, 14, P["wa"])
    rect(im, 6, 10, 9, 14, P["wd"]); return outline(im)


def i_cake():
    im = ic(); rect(im, 2, 8, 13, 14, P["pk"]); rect(im, 2, 8, 13, 9, P["wh"]); rect(im, 7, 4, 8, 7, P["ye"])
    put(im, 7, 3, P["ro"]); return outline(im)


def i_star():
    im = ic(); ImageDraw.Draw(im).polygon([(7.5, 1), (9.5, 6), (14, 6), (10.5, 9), (12, 14), (7.5, 11), (3, 14), (4.5, 9), (1, 6), (5.5, 6)], fill=P["ye"])
    return outline(im)


def i_person():
    im = ic(); circle(im, 7.5, 5, 3, P["d3"]); rect(im, 3, 9, 12, 14, P["bl"]); return outline(im)


def i_avatar():
    im = ic(); circle(im, 7.5, 7.5, 6.5, P["g4"]); circle(im, 5, 6, 1, P["k"]); circle(im, 10, 6, 1, P["k"])
    rect(im, 5, 10, 10, 10, P["k"]); put(im, 4, 9, P["k"]); put(im, 11, 9, P["k"]); return outline(im)


def i_face():
    im = ic(); rect(im, 1, 1, 14, 14, P["w4"]); circle(im, 7.5, 7, 4.5, P["d3"]); rect(im, 3, 2, 12, 4, P["wD"])
    put(im, 6, 7, P["k"]); put(im, 9, 7, P["k"]); rect(im, 6, 9, 9, 9, P["rd"]); rect(im, 3, 12, 12, 14, P["ro"]); return outline(im)


def i_pet():
    im = ic(); circle(im, 7.5, 9, 4.5, P["d2"]); ImageDraw.Draw(im).polygon([(3, 6), (4, 1), (7, 5)], fill=P["d2"])
    ImageDraw.Draw(im).polygon([(12, 6), (11, 1), (8, 5)], fill=P["d2"]); put(im, 6, 8, P["k"]); put(im, 9, 8, P["k"]); put(im, 7, 10, P["pk"]); return outline(im)


def i_lock():
    im = ic(); rect(im, 3, 7, 12, 14, D["rg"]); rect(im, 5, 2, 10, 3, P["r1"]); rect(im, 4, 3, 5, 7, P["r1"])
    rect(im, 10, 3, 11, 7, P["r1"]); rect(im, 7, 9, 8, 12, P["k"]); return outline(im)


def i_key():
    im = ic(); circle(im, 4.5, 7.5, 3.5, D["rg"]); circle(im, 4.5, 7.5, 1.5, (0, 0, 0, 0)); rect(im, 8, 7, 14, 8, D["rg"])
    rect(im, 12, 9, 12, 10, D["rg"]); rect(im, 10, 9, 10, 10, D["rg"]); return outline(im)


def i_chat():
    im = ic(); rect(im, 1, 1, 10, 7, P["w2"]); rect(im, 5, 6, 14, 12, P["wh"]); put(im, 3, 8, P["w2"])
    put(im, 12, 13, P["wh"]); return outline(im)


def i_camera():
    im = ic(); rect(im, 1, 4, 10, 12, P["r3"]); ImageDraw.Draw(im).polygon([(10, 8), (15, 4), (15, 12)], fill=P["r3"])
    circle(im, 4, 7, 1.2, P["ro"]); return outline(im)


def i_mic():
    im = ic(); rect(im, 6, 1, 9, 9, P["r1"]); rect(im, 6, 1, 6, 9, P["r2"]); rect(im, 4, 7, 4, 10, P["r3"])
    rect(im, 11, 7, 11, 10, P["r3"]); rect(im, 5, 11, 10, 11, P["r3"]); rect(im, 7, 12, 8, 14, P["r3"]); return outline(im)


def i_location():
    im = ic(); circle(im, 7.5, 6, 5, P["ro"]); ImageDraw.Draw(im).polygon([(3, 8), (12, 8), (7.5, 15)], fill=P["ro"])
    circle(im, 7.5, 6, 2, P["wh"]); return outline(im)


def i_school():
    im = ic(); rect(im, 2, 6, 13, 14, P["ye"]); ImageDraw.Draw(im).polygon([(1, 6), (7.5, 1), (14, 6)], fill=P["ro"])
    rect(im, 6, 10, 9, 14, P["wd"]); rect(im, 3, 8, 4, 9, P["w2"]); rect(im, 11, 8, 12, 9, P["w2"]); return outline(im)


def i_trash():
    im = ic(); rect(im, 3, 4, 12, 14, P["r1"]); rect(im, 2, 2, 13, 3, P["r3"]); rect(im, 6, 1, 9, 1, P["r3"])
    for x in (5, 8, 11):
        rect(im, x, 6, x, 12, P["r3"])
    return outline(im)


def i_screenshot():
    im = ic(); rect(im, 3, 1, 12, 14, P["k"]); rect(im, 4, 2, 11, 12, P["w4"])
    for (x, y) in [(1, 1), (14, 1), (1, 14), (14, 14)]:
        put(im, x, y, P["ye"])
    rect(im, 5, 4, 10, 4, P["r3"]); rect(im, 5, 6, 8, 6, P["r3"]); return outline(im)


def i_tablet():
    im = ic(); rect(im, 2, 1, 13, 14, P["k"]); rect(im, 3, 2, 12, 12, P["w2"]); put(im, 7, 13, P["r2"]); return outline(im)


def i_book():
    im = ic(); rect(im, 2, 2, 13, 13, P["g1"]); rect(im, 2, 2, 3, 13, P["t1"]); rect(im, 5, 5, 11, 6, P["wh"]); return outline(im)


def i_question():
    im = ic(); circle(im, 7.5, 7.5, 6.5, P["bl"])
    for (x, y) in [(6, 4), (7, 3), (8, 3), (9, 4), (9, 5), (8, 6), (7, 7), (7, 8), (7, 11)]:
        put(im, x, y, P["wh"])
    return outline(im)


def i_globe():
    im = ic(); circle(im, 7.5, 7.5, 6.5, P["w2"]); rect(im, 4, 4, 7, 7, P["g2"]); rect(im, 9, 9, 11, 12, P["g2"]); return outline(im)


def i_eye():
    im = ic(); ImageDraw.Draw(im).ellipse([1, 4, 14, 11], fill=P["wh"]); circle(im, 7.5, 7.5, 2.5, P["bl"]); circle(im, 7.5, 7.5, 1, P["k"]); return outline(im)


def i_gift():
    im = ic(); rect(im, 2, 6, 13, 14, P["ro"]); rect(im, 1, 4, 14, 6, P["rd"]); rect(im, 7, 4, 8, 14, P["ye"])
    put(im, 5, 2, P["ye"]); put(im, 6, 3, P["ye"]); put(im, 10, 2, P["ye"]); put(im, 9, 3, P["ye"]); return outline(im)


def i_mask():
    im = ic(); ImageDraw.Draw(im).ellipse([1, 3, 14, 12], fill=D["rg"]); circle(im, 5, 7, 1.5, P["k"]); circle(im, 10, 7, 1.5, P["k"]); return outline(im)


def i_number():
    im = ic(); rect(im, 1, 3, 14, 12, P["wh"])
    for (x, y) in [(3, 5), (4, 5), (5, 5), (5, 6), (4, 7), (3, 8), (3, 9), (4, 9), (5, 9)]:
        put(im, x, y, P["k"])
    for (x, y) in [(8, 5), (8, 6), (8, 7), (9, 7), (10, 7), (10, 5), (10, 6), (10, 8), (10, 9)]:
        put(im, x, y, P["k"])
    return outline(im)


def i_palette():
    im = ic(); ImageDraw.Draw(im).ellipse([1, 2, 14, 13], fill=P["d3"]); circle(im, 4, 6, 1.2, P["ro"]); circle(im, 7, 4, 1.2, P["bl"])
    circle(im, 11, 5, 1.2, P["ye"]); circle(im, 10, 10, 1.5, (0, 0, 0, 0)); return outline(im)


def i_ball():
    im = ic(); circle(im, 7.5, 7.5, 6, P["wh"]); circle(im, 7.5, 7.5, 2, P["k"])
    for (x, y) in [(3, 4), (12, 4), (3, 11), (12, 11)]:
        put(im, x, y, P["k"])
    return outline(im)


def i_phone():
    im = ic(); rect(im, 4, 1, 11, 14, P["k"]); rect(im, 5, 2, 10, 11, P["w4"]); put(im, 7, 13, P["r2"]); return outline(im)


def i_email():
    im = ic(); rect(im, 1, 3, 14, 12, P["wh"])
    for i in range(7):
        put(im, 1 + i, 3 + i // 1 if i < 5 else 8, P["r3"]); put(im, 14 - i, 3 + i if i < 5 else 8, P["r3"])
    return outline(im)


def i_speaker(muted=False):
    im = ic(); rect(im, 2, 6, 4, 9, P["r2"])
    ImageDraw.Draw(im).polygon([(4, 6), (8, 2), (8, 13), (4, 9)], fill=P["r2"])
    if muted:
        for i in range(5):
            put(im, 10 + i, 5 + i, P["ro"]); put(im, 14 - i, 5 + i, P["ro"])
    else:
        for (x, y0, y1) in [(10, 6, 9), (12, 4, 11), (14, 2, 13)]:
            rect(im, x, y0, x, y1, P["w2"])
    return outline(im)


def i_wifi(off=False):
    im = ic(); d = ImageDraw.Draw(im)
    c = P["r1"] if off else P["w2"]
    d.arc([0, 2, 15, 17], 215, 325, fill=c, width=2)
    d.arc([3, 6, 12, 15], 215, 325, fill=c, width=2)
    rect(im, 7, 11, 8, 12, c)
    if off:
        for i in range(12):
            put(im, 2 + i, 13 - i, P["ro"]); put(im, 3 + i, 13 - i, P["ro"])
    return outline(im)


def i_battery():
    im = ic(); rect(im, 1, 4, 12, 11, P["wh"]); rect(im, 13, 6, 14, 9, P["wh"])
    rect(im, 2, 5, 9, 10, P["g2"]); return outline(im)


def i_folder():
    im = ic(); rect(im, 1, 3, 6, 5, P["gd"]); rect(im, 1, 5, 14, 12, P["ye"]); rect(im, 1, 5, 14, 6, P["gd"]); return outline(im)


def i_file():
    im = ic(); rect(im, 3, 1, 12, 14, P["wh"]); rect(im, 10, 1, 12, 3, P["r2"])
    for y in (5, 7, 9, 11):
        rect(im, 5, y, 10, y, P["r1"])
    return outline(im)


def i_keyboard():
    im = ic(); rect(im, 0, 4, 15, 12, P["r2"])
    for y in (6, 8):
        for x in range(2, 14, 2):
            put(im, x, y, P["k"])
    rect(im, 4, 10, 11, 10, P["k"]); return outline(im)


def i_mouse():
    im = ic(); rect(im, 5, 4, 10, 13, P["wh"]); rect(im, 6, 3, 9, 14, P["wh"])
    rect(im, 7, 4, 8, 7, P["r1"]); rect(im, 5, 8, 10, 8, P["r2"]); rect(im, 7, 0, 8, 2, P["r3"]); return outline(im)


def i_screen():
    im = ic(); rect(im, 1, 2, 14, 10, P["r3"]); rect(im, 2, 3, 13, 9, P["w2"]); put(im, 3, 4, P["w4"]); put(im, 4, 4, P["w4"])
    rect(im, 7, 11, 8, 12, P["r3"]); rect(im, 4, 13, 11, 13, P["r3"]); return outline(im)


def i_touchpad():
    im = ic(); rect(im, 2, 3, 13, 12, P["r2"]); rect(im, 2, 10, 13, 10, P["r3"]); rect(im, 7, 10, 7, 12, P["r3"])
    circle(im, 6, 6, 1.5, P["wh"]); return outline(im)


def i_plug():
    im = ic(); rect(im, 5, 5, 10, 10, P["r2"]); rect(im, 6, 2, 6, 4, P["r3"]); rect(im, 9, 2, 9, 4, P["r3"])
    rect(im, 7, 11, 8, 14, P["k"]); put(im, 7, 7, P["ye"]); put(im, 8, 8, P["ye"]); put(im, 8, 7, P["ye"]); return outline(im)


def i_leaf():
    im = ic(); ImageDraw.Draw(im).polygon([(3, 12), (4, 5), (10, 2), (13, 3), (12, 9), (7, 13)], fill=P["g2"])
    for i in range(7):
        put(im, 4 + i, 11 - i, P["g3"])
    return outline(im)


def i_bell():
    im = ic(); rect(im, 5, 4, 10, 10, P["ye"]); rect(im, 6, 3, 9, 3, P["ye"]); rect(im, 3, 11, 12, 11, P["ye"]); rect(im, 4, 10, 11, 10, P["ye"])
    rect(im, 7, 1, 8, 2, D["rg"]); rect(im, 7, 13, 8, 13, D["rg"]); return outline(im)


def i_play():
    im = ic(); rect(im, 1, 2, 14, 13, P["r3"]); ImageDraw.Draw(im).polygon([(6, 4), (11, 7), (11, 8), (6, 11)], fill=P["wh"]); return outline(im)


def i_bread():
    im = ic(); rect(im, 2, 6, 13, 12, P["d1"]); rect(im, 3, 5, 12, 5, P["d1"]); rect(im, 2, 6, 13, 7, P["d3"])
    for x in (5, 8, 11):
        put(im, x, 8, P["d2"]); put(im, x - 1, 9, P["d2"])
    return outline(im)


def i_plane():
    im = ic(); d = ImageDraw.Draw(im)
    d.polygon([(7, 1), (9, 1), (9, 14), (7, 14)], fill=P["wh"])
    d.polygon([(1, 9), (7, 5), (9, 5), (15, 9), (15, 10), (1, 10)], fill=P["wh"])
    rect(im, 5, 13, 11, 14, P["wh"]); return outline(im)


def i_text():
    """Letters getting bigger: text size."""
    im = ic(); rect(im, 1, 9, 1, 13, P["wh"]); rect(im, 4, 9, 4, 13, P["wh"]); rect(im, 2, 8, 3, 8, P["wh"]); rect(im, 2, 11, 3, 11, P["wh"])
    rect(im, 7, 4, 8, 13, P["wh"]); rect(im, 13, 4, 14, 13, P["wh"]); rect(im, 9, 2, 12, 3, P["wh"]); rect(im, 9, 8, 12, 9, P["wh"])
    return outline(im)


def i_robot():
    """Bolt: a friendly box robot with an antenna."""
    im = ic()
    rect(im, 7, 0, 8, 2, P["r3"]); put(im, 7, 0, P["ro"]); put(im, 8, 0, P["ro"])
    rect(im, 3, 3, 12, 9, P["r2"]); rect(im, 4, 4, 11, 8, P["w4"])
    rect(im, 5, 5, 6, 6, P["k"]); rect(im, 9, 5, 10, 6, P["k"]); rect(im, 6, 8, 9, 8, P["bl"])
    rect(im, 4, 10, 11, 14, P["r2"]); rect(im, 6, 11, 9, 12, P["ye"])
    rect(im, 2, 10, 3, 13, P["r3"]); rect(im, 12, 10, 13, 13, P["r3"])
    rect(im, 4, 15, 6, 15, P["k"]); rect(im, 9, 15, 11, 15, P["k"])
    return outline(im)


def i_arrow(way):
    """A thick arrow (drawn pointing up, then turned)."""
    im = ic()
    ImageDraw.Draw(im).polygon([(7.5, 1), (14, 8), (10, 8), (10, 14), (5, 14), (5, 8), (1, 8)], fill=P["bl"])
    rect(im, 6, 8, 9, 13, P["bL"])
    turn = {"up": None, "right": Image.ROTATE_270, "down": Image.ROTATE_180, "left": Image.ROTATE_90}[way]
    if turn is not None:
        im = im.transpose(turn)
    return outline(im)


def i_forward():
    """Go forward: a green arrow with motion lines."""
    im = ic()
    ImageDraw.Draw(im).polygon([(7.5, 1), (14, 8), (10, 8), (10, 14), (5, 14), (5, 8), (1, 8)], fill=P["g2"])
    rect(im, 6, 8, 9, 13, P["g4"])
    return outline(im)


def i_turn(right):
    """Turn on the spot: an arrow that goes up, then bends to the side."""
    im = ic()
    rect(im, 3, 7, 6, 14, P["ye"]); rect(im, 3, 5, 10, 8, P["ye"]); rect(im, 4, 6, 9, 7, P["gd"])
    ImageDraw.Draw(im).polygon([(10, 1), (15, 6.5), (10, 12)], fill=P["ye"])
    if not right:
        im = im.transpose(Image.FLIP_LEFT_RIGHT)
    return outline(im)


def i_repeat():
    """A loop: two arrows chasing each other in a circle."""
    im = ic()
    d = ImageDraw.Draw(im)
    d.arc([1, 1, 14, 14], 200, 340, fill=hexc("7a3a8a"), width=2)
    d.arc([1, 1, 14, 14], 20, 160, fill=hexc("7a3a8a"), width=2)
    d.polygon([(12, 1), (15, 5), (10, 6)], fill=hexc("7a3a8a"))
    d.polygon([(3, 14), (0, 10), (5, 9)], fill=hexc("7a3a8a"))
    return outline(im)


def i_crate():
    im = ic()
    rect(im, 1, 1, 14, 14, P["wd"]); rect(im, 2, 2, 13, 13, P["d1"])
    for i in range(12):
        put(im, 2 + i, 2 + i, P["wd"]); put(im, 13 - i, 2 + i, P["wd"])
    rect(im, 1, 1, 14, 1, P["wD"]); rect(im, 1, 14, 14, 14, P["wD"])
    return outline(im)


def i_gear():
    im = ic(); gear(im, 7.5, 7.5, 4.6, P["r2"], (0, 0, 0, 0)); return outline(im)


def i_goal():
    """The goal: a checkered flag on a pole."""
    im = ic()
    rect(im, 3, 1, 3, 15, P["wD"])
    for y in range(2, 9):
        for x in range(4, 14):
            put(im, x, y, P["k"] if ((x // 2) + (y // 2)) % 2 == 0 else P["wh"])
    return outline(im)


def i_brush():
    im = ic()
    for i in range(8):
        rect(im, 8 + i // 2, 7 - i, 9 + i // 2, 7 - i, P["wd"])
    rect(im, 5, 8, 9, 10, P["r2"])
    ImageDraw.Draw(im).polygon([(2, 15), (4, 10), (8, 11), (6, 14)], fill=P["ro"])
    return outline(im)


def i_music():
    im = ic()
    rect(im, 6, 2, 6, 11, P["k"]); rect(im, 12, 1, 12, 9, P["k"]); rect(im, 6, 1, 12, 2, P["k"])
    circle(im, 4.5, 11.5, 2, P["bl"]); circle(im, 10.5, 9.5, 2, P["bl"])
    return outline(im)


def i_film():
    """An animation: a strip of film frames."""
    im = ic()
    rect(im, 1, 3, 14, 12, P["k"])
    for x in range(2, 14, 3):
        put(im, x, 4, P["wh"]); put(im, x, 11, P["wh"])
    rect(im, 2, 6, 6, 9, P["w4"]); rect(im, 9, 6, 13, 9, P["w4"])
    put(im, 4, 7, P["ro"]); put(im, 11, 8, P["ro"])
    return outline(im)


def i_cloud():
    im = ic()
    circle(im, 5, 9, 3.2, P["wh"]); circle(im, 9, 7, 4, P["wh"]); circle(im, 12, 10, 2.5, P["wh"])
    rect(im, 3, 10, 13, 12, P["wh"]); rect(im, 4, 12, 12, 12, P["w4"])
    return outline(im)


def i_sun():
    im = ic(); circle(im, 7.5, 7.5, 3.5, P["ye"])
    for (x, y) in [(7, 0), (7, 14), (0, 7), (14, 7), (2, 2), (12, 2), (2, 12), (12, 12)]:
        rect(im, x, y, x + 1, y + 1, P["ye"])
    return outline(im)


def i_power():
    im = ic(); d = ImageDraw.Draw(im)
    d.arc([2, 3, 13, 14], 300, 240, fill=P["g2"], width=2); rect(im, 7, 1, 8, 8, P["g2"]); return outline(im)


def i_download():
    im = ic(); rect(im, 6, 1, 9, 7, P["w2"]); ImageDraw.Draw(im).polygon([(3, 7), (12, 7), (7.5, 11.5)], fill=P["w2"])
    rect(im, 2, 13, 13, 14, P["r2"]); return outline(im)


def i_upload():
    im = ic(); rect(im, 6, 6, 9, 11, P["g2"]); ImageDraw.Draw(im).polygon([(3, 6), (12, 6), (7.5, 1.5)], fill=P["g2"])
    rect(im, 2, 13, 13, 14, P["r2"]); return outline(im)


def i_reload():
    im = ic(); d = ImageDraw.Draw(im)
    d.arc([2, 2, 13, 13], 40, 340, fill=P["w2"], width=2)
    d.polygon([(10, 1), (14, 5), (9, 6)], fill=P["w2"]); return outline(im)


def i_back():
    im = ic(); rect(im, 6, 6, 13, 9, P["w2"]); ImageDraw.Draw(im).polygon([(6, 2), (6, 13), (1, 7.5)], fill=P["w2"]); return outline(im)


def i_zoom():
    im = ic(); circle(im, 6, 6, 4.8, P["k"]); circle(im, 6, 6, 3.3, P["wh"])
    rect(im, 4, 6, 8, 6, P["g2"]); rect(im, 6, 4, 6, 8, P["g2"])
    for i in range(5):
        rect(im, 9 + i, 9 + i, 10 + i, 10 + i, P["wd"])
    return outline(im)


def i_headphones():
    im = ic(); d = ImageDraw.Draw(im)
    d.arc([2, 1, 13, 14], 180, 360, fill=P["r3"], width=2)
    rect(im, 1, 8, 4, 13, P["pk"]); rect(im, 11, 8, 14, 13, P["pk"]); return outline(im)


def i_usb():
    im = ic(); rect(im, 4, 1, 11, 7, P["r1"]); rect(im, 5, 2, 6, 3, P["k"]); rect(im, 9, 2, 10, 3, P["k"])
    rect(im, 3, 7, 12, 14, P["w2"]); return outline(im)


def i_hdmi():
    im = ic(); ImageDraw.Draw(im).polygon([(1, 4), (14, 4), (14, 9), (11, 12), (4, 12), (1, 9)], fill=P["r3"])
    rect(im, 3, 6, 12, 8, P["k"]); return outline(im)


def i_laptop():
    im = ic(); rect(im, 3, 2, 12, 9, P["r3"]); rect(im, 4, 3, 11, 8, P["w2"]); rect(im, 1, 10, 14, 12, P["r2"]); rect(im, 6, 11, 9, 11, P["r3"]); return outline(im)


def i_desktop():
    im = ic(); rect(im, 0, 1, 11, 9, P["r3"]); rect(im, 1, 2, 10, 8, P["w4"]); rect(im, 5, 10, 6, 11, P["r3"]); rect(im, 2, 12, 9, 12, P["r3"])
    rect(im, 12, 3, 15, 13, P["r2"]); put(im, 13, 5, P["g2"]); return outline(im)


def i_whiteboard():
    im = ic(); rect(im, 0, 1, 15, 11, P["r3"]); rect(im, 1, 2, 14, 10, P["wh"])
    rect(im, 3, 4, 8, 4, P["w2"]); rect(im, 3, 6, 11, 6, P["ro"]); rect(im, 3, 8, 6, 8, P["g2"]); rect(im, 4, 12, 5, 14, P["r3"]); rect(im, 10, 12, 11, 14, P["r3"]); return outline(im)


def i_bold():
    im = ic(); rect(im, 3, 2, 5, 13, P["k"]); rect(im, 3, 2, 10, 4, P["k"]); rect(im, 3, 7, 10, 8, P["k"]); rect(im, 3, 11, 11, 13, P["k"])
    rect(im, 10, 4, 11, 7, P["k"]); rect(im, 11, 8, 12, 11, P["k"]); return outline(im)


def i_bigtext():
    im = ic(); ImageDraw.Draw(im).polygon([(1, 14), (5, 2), (7, 2), (11, 14), (9, 14), (6, 5), (3, 14)], fill=P["k"])
    rect(im, 3, 10, 9, 11, P["k"]); rect(im, 11, 3, 15, 4, P["g2"]); rect(im, 12, 1, 13, 6, P["g2"]); return outline(im)


def i_bullets():
    im = ic()
    for y in (2, 7, 12):
        rect(im, 1, y, 3, y + 2, P["ro"]); rect(im, 5, y + 1, 14, y + 1, P["k"])
    return outline(im)


def i_spell():
    im = ic(); rect(im, 1, 2, 3, 7, P["k"]); rect(im, 5, 2, 7, 7, P["k"]); rect(im, 9, 2, 11, 7, P["k"])
    rect(im, 2, 3, 2, 4, P["wh"]); rect(im, 6, 3, 6, 4, P["wh"])
    for i in range(4):
        put(im, 4 + i, 10 + i, P["g2"]); put(im, 4 + i, 11 + i, P["g2"])
    for i in range(6):
        put(im, 8 + i, 13 - i, P["g2"]); put(im, 8 + i, 12 - i, P["g2"])
    return outline(im)


def i_center():
    im = ic()
    for (y, a, b) in [(2, 2, 13), (5, 4, 11), (8, 1, 14), (11, 5, 10), (14, 3, 12)]:
        rect(im, a, y, b, y, P["k"])
    return outline(im)


def i_translate():
    im = ic(); rect(im, 0, 1, 8, 9, P["w2"]); rect(im, 7, 6, 15, 14, P["g2"])
    rect(im, 3, 3, 5, 3, P["wh"]); rect(im, 4, 3, 4, 7, P["wh"]); rect(im, 10, 9, 12, 9, P["wh"]); rect(im, 10, 11, 12, 11, P["wh"]); rect(im, 10, 9, 10, 12, P["wh"]); return outline(im)


def i_undo():
    im = ic(); d = ImageDraw.Draw(im)
    d.arc([3, 3, 15, 15], 180, 450, fill=P["w2"], width=2)
    d.polygon([(0, 9), (6, 9), (3, 5)], fill=P["w2"]); return outline(im)


def i_copy():
    im = ic(); rect(im, 1, 1, 9, 10, P["w4"]); rect(im, 5, 5, 14, 14, P["wh"])
    for y in (8, 10, 12):
        rect(im, 7, y, 12, y, P["r1"])
    return outline(im)


def i_save():
    im = ic(); rect(im, 1, 1, 14, 14, P["w2"]); rect(im, 4, 1, 11, 5, P["wh"]); rect(im, 9, 2, 10, 4, P["w2"]); rect(im, 3, 8, 12, 14, P["wh"]); return outline(im)


def i_glove():
    im = ic()
    for x in (3, 5, 7, 9):
        rect(im, x, 1, x + 1, 6, hexc("e8783a"))
    rect(im, 3, 5, 11, 13, hexc("e8783a")); rect(im, 11, 6, 13, 9, hexc("e8783a")); rect(im, 5, 8, 9, 10, P["r3"]); put(im, 6, 9, P["ye"]); put(im, 8, 9, P["g2"])
    return outline(im)


def i_search():
    im = ic()
    circle(im, 6, 6, 4.8, P["k"]); circle(im, 6, 6, 3.3, P["w4"])
    for i in range(5):
        rect(im, 9 + i, 9 + i, 10 + i, 10 + i, P["wd"])
    return outline(im)


def i_cc():
    """A credit badge: a round seal with a little ribbon."""
    im = ic()
    circle(im, 7.5, 6.5, 5.5, P["gd"]); circle(im, 7.5, 6.5, 3.8, P["ye"])
    ImageDraw.Draw(im).polygon([(4, 10), (6, 15), (7.5, 12), (9, 15), (11, 10)], fill=P["ro"])
    put(im, 7, 6, P["wd"]); put(im, 8, 6, P["wd"]); put(im, 7, 7, P["wd"])
    return outline(im)


def i_ai():
    """A picture made with AI: a frame with a sparkle."""
    im = ic()
    rect(im, 1, 4, 11, 14, P["wh"]); rect(im, 2, 5, 10, 13, P["w4"]); rect(im, 2, 10, 10, 13, P["g2"])
    for (x, y) in [(12, 0), (12, 1), (12, 2), (12, 3), (12, 4), (10, 2), (11, 2), (13, 2), (14, 2)]:
        put(im, x, y, P["gd"])
    return outline(im)


def i_chart():
    im = ic()
    rect(im, 1, 14, 14, 14, P["k"]); rect(im, 1, 1, 1, 14, P["k"])
    rect(im, 3, 9, 5, 13, P["bl"]); rect(im, 7, 5, 9, 13, P["ro"]); rect(im, 11, 7, 13, 13, P["g2"])
    return outline(im)


# Dungeon 1, the Echo Arcade
def i_recycle():
    im = ic(); g = hexc("3f8a37")
    ImageDraw.Draw(im).polygon([(8, 1), (13, 9), (3, 9)], outline=g)
    ImageDraw.Draw(im).polygon([(8, 3), (11, 8), (5, 8)], outline=hexc("6ad04a"))
    rect(im, 2, 11, 13, 12, g); put(im, 3, 10, g); put(im, 12, 10, g); rect(im, 6, 13, 9, 14, g)
    return outline(im)


def i_wrench():
    im = ic()
    for i in range(9):
        rect(im, 3 + i, 11 - i, 4 + i, 12 - i, P["r2"])
    circle(im, 12, 3, 2.6, P["r2"]); rect(im, 12, 1, 13, 3, (0, 0, 0, 0)); circle(im, 3.5, 12.5, 2.2, P["r2"])
    return outline(im)


def i_flame():
    im = ic()
    ImageDraw.Draw(im).polygon([(8, 1), (13, 8), (12, 13), (8, 15), (4, 13), (3, 8), (6, 5), (7, 8)], fill=P["ro"])
    ImageDraw.Draw(im).polygon([(8, 7), (11, 11), (8, 14), (5, 11)], fill=P["ye"])
    return outline(im)


def i_factory():
    im = ic()
    rect(im, 1, 8, 14, 14, P["r2"]); rect(im, 2, 3, 4, 8, P["r3"])
    ImageDraw.Draw(im).polygon([(5, 8), (8, 5), (8, 8), (11, 5), (11, 8), (14, 5), (14, 8)], fill=P["r2"])
    rect(im, 4, 10, 5, 12, P["w4"]); rect(im, 8, 10, 9, 12, P["w4"]); rect(im, 12, 10, 13, 12, P["w4"])
    rect(im, 2, 1, 3, 2, P["sL"])
    return outline(im)


def i_truck():
    im = ic()
    rect(im, 1, 4, 9, 11, P["bl"]); rect(im, 10, 6, 14, 11, P["ro"]); rect(im, 11, 7, 13, 8, P["w4"])
    circle(im, 4, 12.5, 1.8, P["k"]); circle(im, 12, 12.5, 1.8, P["k"])
    return outline(im)


def i_pickaxe():
    im = ic()
    for i in range(10):
        rect(im, 3 + i, 13 - i, 3 + i, 13 - i, P["wd"]); put(im, 4 + i, 13 - i, P["wd"])
    ImageDraw.Draw(im).arc([3, 1, 15, 11], 200, 340, fill=P["r2"], width=2)
    return outline(im)


def i_block():
    im = ic()
    circle(im, 7.5, 7.5, 6.5, P["ro"]); circle(im, 7.5, 7.5, 4.5, P["wh"])
    for i in range(8):
        rect(im, 4 + i, 3 + i, 5 + i, 4 + i, P["ro"])
    return outline(im)


def i_heart():
    im = ic()
    circle(im, 5, 6, 3, P["pk"]); circle(im, 10, 6, 3, P["pk"])
    ImageDraw.Draw(im).polygon([(2, 7), (13, 7), (7.5, 13)], fill=P["pk"]); put(im, 4, 5, P["wh"])
    return outline(im)


def i_adult():
    """A grown-up: a taller person with a lanyard (a teacher, a parent, a coach)."""
    im = ic()
    circle(im, 7.5, 3.5, 2.6, hexc("f2c8a0")); rect(im, 5, 1, 10, 2, P["wd"])
    rect(im, 4, 7, 11, 13, hexc("2a9d8f")); rect(im, 5, 14, 6, 15, P["bd"]); rect(im, 9, 14, 10, 15, P["bd"])
    put(im, 6, 8, P["ye"]); put(im, 7, 9, P["ye"]); put(im, 8, 9, P["ye"]); put(im, 9, 8, P["ye"]); rect(im, 7, 10, 8, 11, P["wh"])
    return outline(im)


def i_scrollfeed():
    """An endless feed: a phone with posts and an arrow down."""
    im = ic()
    rect(im, 3, 0, 12, 15, P["k"]); rect(im, 4, 1, 11, 13, P["w4"])
    for y in (2, 6, 10):
        rect(im, 5, y, 10, y + 2, P["wh"]); rect(im, 5, y, 6, y + 1, P["pk"])
    rect(im, 7, 14, 8, 14, P["r2"])
    return outline(im)


def i_ad():
    im = ic()
    rect(im, 1, 3, 14, 12, P["ye"]); rect(im, 2, 4, 13, 11, P["gd"])
    rect(im, 3, 6, 4, 10, P["k"]); rect(im, 5, 6, 5, 10, P["k"]); put(im, 4, 6, P["gd"]); put(im, 4, 7, P["gd"]); put(im, 4, 9, P["gd"]); put(im, 4, 10, P["gd"])
    rect(im, 3, 6, 5, 6, P["k"]); rect(im, 3, 8, 5, 8, P["k"])
    rect(im, 8, 6, 9, 10, P["k"]); rect(im, 10, 7, 11, 9, P["k"]); put(im, 9, 7, P["gd"]); put(im, 9, 8, P["gd"]); put(im, 9, 9, P["gd"])
    return outline(im)


def i_moon():
    im = ic()
    circle(im, 7.5, 7.5, 6, P["gl"]); circle(im, 10, 5.5, 5, (0, 0, 0, 0))
    put(im, 12, 11, P["wh"]); put(im, 13, 2, P["wh"])
    return outline(im)


def i_group():
    im = ic()
    circle(im, 4.5, 5, 2.3, P["d3"]); circle(im, 11, 5, 2.3, P["d1"]); circle(im, 7.5, 7, 2.5, P["d2"])
    rect(im, 1, 9, 6, 13, P["g2"]); rect(im, 9, 9, 14, 13, P["ro"]); rect(im, 4, 10, 11, 14, P["bl"])
    return outline(im)


def i_video():
    im = ic(); rect(im, 1, 4, 10, 12, P["bl"]); rect(im, 2, 5, 9, 11, P["w4"])
    ImageDraw.Draw(im).polygon([(10, 7), (14, 4), (14, 12), (10, 9)], fill=P["bl"])
    circle(im, 5.5, 7, 1.3, P["d3"]); rect(im, 4, 9, 7, 11, P["ro"])
    return outline(im)


def i_bottle():
    im = ic()
    rect(im, 6, 1, 9, 2, P["wd"]); rect(im, 6, 3, 9, 5, hexc("8fd1c0")); rect(im, 4, 6, 11, 14, hexc("8fd1c0"))
    rect(im, 5, 8, 10, 11, P["wh"]); rect(im, 6, 9, 9, 9, P["r3"]); rect(im, 6, 10, 8, 10, P["r3"])
    return outline(im)


def i_angry():
    im = ic(); circle(im, 7.5, 7.5, 6.5, P["ro"])
    for i in range(3):
        put(im, 3 + i, 4 + i, P["k"]); put(im, 12 - i, 4 + i, P["k"])
    put(im, 5, 7, P["k"]); put(im, 10, 7, P["k"]); rect(im, 5, 11, 10, 11, P["k"]); put(im, 4, 12, P["k"]); put(im, 11, 12, P["k"])
    return outline(im)


def i_sad():
    im = ic(); circle(im, 7.5, 7.5, 6.5, hexc("8fc0f0")); circle(im, 5, 6, 1, P["k"]); circle(im, 10, 6, 1, P["k"])
    rect(im, 5, 10, 10, 10, P["k"]); put(im, 4, 11, P["k"]); put(im, 11, 11, P["k"]); rect(im, 4, 8, 4, 9, P["bl"])
    return outline(im)


def i_clip():
    im = ic()
    for y in range(3, 13):
        put(im, 4, y, P["r3"]); put(im, 10, y, P["r3"])
    for y in range(5, 11):
        put(im, 7, y, P["r3"])
    rect(im, 5, 2, 9, 2, P["r3"]); rect(im, 5, 13, 9, 13, P["r3"]); put(im, 8, 4, P["r3"]); put(im, 8, 11, P["r3"])
    rect(im, 4, 12, 4, 12, P["r3"])
    return im


def i_send():
    im = ic()
    ImageDraw.Draw(im).polygon([(1, 2), (14, 8), (1, 14), (3, 8)], fill=P["bL"])
    rect(im, 3, 8, 8, 8, P["wh"])
    return outline(im)


def i_turtle():
    im = ic()
    circle(im, 7, 8, 4.8, P["g3"]); circle(im, 7, 8, 3, P["g2"])
    circle(im, 13, 9, 1.8, P["g4"]); put(im, 13, 8, P["k"])
    rect(im, 3, 12, 4, 13, P["g4"]); rect(im, 9, 12, 10, 13, P["g4"]); rect(im, 0, 9, 1, 9, P["g4"])
    return outline(im)


def i_bus():
    im = ic(); rect(im, 1, 3, 14, 11, P["ye"]); rect(im, 2, 4, 5, 7, P["w4"]); rect(im, 7, 4, 9, 7, P["w4"]); rect(im, 11, 4, 13, 7, P["w4"])
    rect(im, 1, 9, 14, 9, P["k"]); circle(im, 4, 12, 1.6, P["k"]); circle(im, 11, 12, 1.6, P["k"])
    return outline(im)


ICONS = [
    ("post", i_post), ("like", i_like), ("comment", i_comment), ("photo", i_photo),
    ("game", i_game), ("house", i_house), ("cake", i_cake), ("star", i_star),
    ("person", i_person), ("avatar", i_avatar), ("face", i_face), ("pet", i_pet),
    ("lock", i_lock), ("key", i_key), ("chat", i_chat), ("camera", i_camera),
    ("mic", i_mic), ("location", i_location), ("school", i_school), ("trash", i_trash),
    ("screenshot", i_screenshot), ("tablet", i_tablet), ("book", i_book), ("question", i_question),
    ("globe", i_globe), ("eye", i_eye), ("gift", i_gift), ("mask", i_mask),
    ("number", i_number), ("palette", i_palette), ("ball", i_ball), ("phone", i_phone),
    ("email", i_email), ("lantern", fx_lantern),
    # the village side quests
    ("speaker", i_speaker), ("mute", lambda: i_speaker(True)), ("wifi", i_wifi), ("nowifi", lambda: i_wifi(True)),
    ("battery", i_battery), ("folder", i_folder), ("file", i_file), ("keyboard", i_keyboard),
    ("mouse", i_mouse), ("screen", i_screen), ("touchpad", i_touchpad), ("plug", i_plug),
    ("leaf", i_leaf), ("bell", i_bell), ("play", i_play), ("bread", i_bread),
    ("plane", i_plane), ("text", i_text),
    # Dungeon 7, the Robot Foundry: the robot, its commands, and making things
    ("robot", i_robot), ("up", lambda: i_arrow("up")), ("down", lambda: i_arrow("down")), ("left", lambda: i_arrow("left")),
    ("right", lambda: i_arrow("right")), ("forward", i_forward), ("turnleft", lambda: i_turn(False)), ("turnright", lambda: i_turn(True)),
    ("repeat", i_repeat), ("crate", i_crate), ("gear", i_gear), ("goal", i_goal),
    ("brush", i_brush), ("music", i_music), ("film", i_film), ("search", i_search),
    ("cc", i_cc), ("ai", i_ai), ("chart", i_chart),
    # Dungeon 1, the Echo Arcade: kindness, devices' life cycle and habits
    ("recycle", i_recycle), ("wrench", i_wrench), ("flame", i_flame), ("factory", i_factory),
    ("truck", i_truck), ("pickaxe", i_pickaxe), ("block", i_block), ("heart", i_heart),
    ("adult", i_adult), ("scroll", i_scrollfeed), ("ad", i_ad), ("moon", i_moon),
    # Dungeon 6, the Lighthouse Post: groups, channels and feelings
    ("group", i_group), ("video", i_video), ("bottle", i_bottle), ("angry", i_angry),
    ("sad", i_sad), ("clip", i_clip), ("send", i_send), ("turtle", i_turtle),
    ("bus", i_bus),
    # Dungeon 4, the Great Archive
    ("cloud", i_cloud),
    # Dungeon 3, the Gadget Workshop
    ("sun", i_sun), ("power", i_power), ("download", i_download), ("upload", i_upload),
    ("reload", i_reload), ("back", i_back), ("zoom", i_zoom), ("headphones", i_headphones),
    ("usb", i_usb), ("hdmi", i_hdmi), ("laptop", i_laptop), ("desktop", i_desktop),
    ("whiteboard", i_whiteboard), ("bold", i_bold), ("bigtext", i_bigtext), ("bullets", i_bullets),
    ("spell", i_spell), ("center", i_center), ("translate", i_translate), ("undo", i_undo),
    ("copy", i_copy), ("save", i_save), ("glove", i_glove),
]


def build_icons():
    cols = 8
    rows = (len(ICONS) + cols - 1) // cols
    sheet = Image.new("RGBA", (cols * T, rows * T), (0, 0, 0, 0))
    for i, (_, fn) in enumerate(ICONS):
        sheet.paste(fn(), ((i % cols) * T, (i // cols) * T))
    path = os.path.join(ROOT, "assets", "sprites", "icons.png")
    sheet.save(path)
    # The names, in order, for src/ui/icons.js
    js = os.path.join(ROOT, "src", "ui", "icons.js")
    with open(js, "w", encoding="utf-8") as f:
        f.write("// Icon names in assets/sprites/icons.png (8 per row), written by tools/art/make_dungeon_art.py.\n")
        f.write("// Content files use these names in an \"icon\" field.\n")
        f.write("export const ICONS = " + str([n for n, _ in ICONS]).replace("'", '"') + ";\n")
        f.write("export const ICON_COLS = 8;\n")
    return path


# ---------------------------------------------------------------- pictures
PW, PH = 160, 96


def picture():
    return Image.new("RGBA", (PW, PH), P["w4"])


def prect(im, x0, y0, x1, y1, c):
    ImageDraw.Draw(im).rectangle([x0, y0, x1, y1], fill=c)


def digits(im, x, y, text, c, s=2):
    """Tiny 3x5 pixel digits (numbers read the same in English and French)."""
    font = {
        "0": ["111", "101", "101", "101", "111"], "1": ["010", "110", "010", "010", "111"],
        "2": ["111", "001", "111", "100", "111"], "3": ["111", "001", "111", "001", "111"],
        "4": ["101", "101", "111", "001", "001"], "5": ["111", "100", "111", "001", "111"],
        "6": ["111", "100", "111", "101", "111"], "7": ["111", "001", "010", "010", "010"],
        "8": ["111", "101", "111", "101", "111"], "9": ["111", "101", "111", "001", "111"],
    }
    for ch in text:
        for ry, row in enumerate(font[ch]):
            for rx, bit in enumerate(row):
                if bit == "1":
                    prect(im, x + rx * s, y + ry * s, x + rx * s + s - 1, y + ry * s + s - 1, c)
        x += 4 * s


def kid(im, x, y, shirt, hair, skin, logo=True):
    """A child seen from the front, about 22 px tall."""
    d = ImageDraw.Draw(im)
    d.ellipse([x + 3, y, x + 13, y + 10], fill=skin)
    d.rectangle([x + 3, y, x + 13, y + 3], fill=hair)
    d.point([(x + 6, y + 5), (x + 10, y + 5)], fill=P["k"])
    d.line([(x + 7, y + 8), (x + 9, y + 8)], fill=P["rd"])
    d.rectangle([x + 2, y + 11, x + 14, y + 22], fill=shirt)
    if logo:  # school crest on the shirt
        d.rectangle([x + 6, y + 13, x + 10, y + 17], fill=P["ye"])
        d.point([(x + 8, y + 15)], fill=P["ro"])
    d.rectangle([x + 4, y + 23, x + 7, y + 28], fill=P["bd"])
    d.rectangle([x + 9, y + 23, x + 12, y + 28], fill=P["bd"])


def house_scene(filtered=False):
    """A photo a classmate wants to post: kid and dog in front of a house.
    Clues: the house number, the street sign, the school crest on the shirt.
    Not clues: the dog, the tree, the sky, the flowers."""
    im = picture()
    # sky and clouds
    for (cx, cy) in [(20, 12), (120, 8)]:
        ImageDraw.Draw(im).ellipse([cx, cy, cx + 24, cy + 8], fill=P["wh"])
    # grass
    prect(im, 0, 66, PW, PH, P["g2"])
    # house
    prect(im, 48, 28, 124, 70, P["wa"])
    ImageDraw.Draw(im).polygon([(42, 30), (86, 6), (130, 30)], fill=P["ro"])
    prect(im, 80, 46, 94, 70, P["wd"])
    prect(im, 56, 38, 70, 50, P["w2"]); prect(im, 104, 38, 118, 50, P["w2"])
    # house number plate (clue)
    prect(im, 97, 52, 115, 62, P["wh"])
    digits(im, 99, 54, "24", P["k"], 2) if not filtered else digits(im, 99, 54, "24", hexc("3a2b5c"), 2)
    # street sign (clue): a green sign on a pole; the street name is laid over from content
    prect(im, 141, 34, 142, 80, P["r3"])
    prect(im, 128, 26, 158, 36, hexc("2f8a4a"))
    prect(im, 129, 27, 157, 35, hexc("3fa45a"))
    # tree (not a clue)
    prect(im, 18, 46, 22, 72, P["tk"])
    ImageDraw.Draw(im).ellipse([6, 22, 34, 52], fill=P["t2"])
    # flowers (not a clue)
    for x in range(8, 40, 6):
        prect(im, x, 76, x + 1, 77, P["pk"])
    # kid with school crest (clue) and dog (not a clue)
    kid(im, 62, 60, P["bl"], P["wD"], P["d3"])
    d = ImageDraw.Draw(im)
    d.ellipse([28, 78, 46, 90], fill=P["d2"])
    d.ellipse([42, 72, 52, 82], fill=P["d2"])
    d.point([(47, 76)], fill=P["k"])
    if filtered:
        # "AI cartoon filter": posterize, bold outlines, sparkles; the clues are still there
        px = im.load()
        for y in range(PH):
            for x in range(PW):
                r, g, b, a = px[x, y]
                px[x, y] = ((r // 64) * 64 + 40 if r > 30 else r, (g // 64) * 64 + 40 if g > 30 else g, min(255, (b // 64) * 64 + 70), a)
        for (sx, sy) in [(12, 10), (40, 60), (136, 70), (70, 16), (150, 12), (24, 88)]:
            for i in range(-2, 3):
                put_big(im, sx + i, sy, P["wh"]); put_big(im, sx, sy + i, P["wh"])
        d.ellipse([64, 58, 80, 63], outline=P["pk"])  # a cartoon crown over the kid
        d.polygon([(64, 58), (68, 52), (72, 58), (76, 52), (80, 58)], fill=P["ye"])
    return im


def put_big(im, x, y, c):
    if 0 <= x < PW and 0 <= y < PH:
        im.putpixel((x, y), c)


def classroom_call(light_on=True):
    """A laptop on a desk after a class video call. The camera light is on (predict puzzle)."""
    im = picture()
    prect(im, 0, 0, PW, PH, hexc("efe2c4"))
    prect(im, 0, 70, PW, PH, P["wd"])  # desk
    prect(im, 10, 10, 50, 40, P["g1"]); prect(im, 12, 12, 48, 38, P["g3"])  # chalkboard
    # laptop
    prect(im, 44, 14, 116, 62, P["k"]); prect(im, 48, 20, 112, 58, hexc("1d2a44"))
    prect(im, 36, 62, 124, 72, P["r2"]); prect(im, 36, 70, 124, 72, P["r3"])
    # camera dot and light
    prect(im, 78, 16, 81, 18, P["r3"])
    if light_on:
        prect(im, 84, 16, 86, 18, hexc("4cff6a"))
        ImageDraw.Draw(im).ellipse([82, 14, 88, 20], outline=hexc("4cff6a"))
    # "call ended" screen: a big rounded rectangle and a person icon
    ImageDraw.Draw(im).ellipse([70, 28, 90, 48], fill=P["r3"])
    ImageDraw.Draw(im).ellipse([76, 31, 84, 39], fill=P["r1"])
    prect(im, 74, 40, 86, 46, P["r1"])
    # mic icon on screen, not crossed out
    prect(im, 98, 46, 101, 52, P["wh"]); prect(im, 96, 50, 103, 51, P["wh"])
    return im


ORANGE = hexc("e8823a")


def paste_icon(im, icon, x, y, s=1):
    """Pastes a 16x16 icon into a picture, scaled s times."""
    ic_ = icon.resize((T * s, T * s), Image.NEAREST)
    im.alpha_composite(ic_, (x, y))


def tablet_offline(plane=False):
    """Pip's tablet: a message that will not send. The status bar shows why.
    Clues: Wi-Fi crossed out (and airplane mode on, in the Cycle 3 picture).
    Not clues: the battery (full), the sound, the message itself."""
    im = picture()
    prect(im, 0, 0, PW, PH, hexc("d8c7a0"))
    prect(im, 10, 4, 150, 92, P["k"]); prect(im, 14, 8, 146, 88, hexc("1d2a44"))
    prect(im, 14, 8, 146, 26, hexc("2c3c5c"))                       # status bar
    paste_icon(im, i_wifi(True), 20, 9)
    if plane:
        paste_icon(im, i_plane(), 44, 9)
    paste_icon(im, i_speaker(), 100, 9)
    paste_icon(im, i_battery(), 124, 9)
    # the message: an envelope with a little "waiting" ring beside it
    d = ImageDraw.Draw(im)
    prect(im, 46, 40, 98, 74, P["wh"])
    d.line([(46, 40), (72, 60), (98, 40)], fill=P["r3"], width=2)
    d.arc([106, 48, 124, 66], 30, 300, fill=P["ye"], width=3)
    return im


def giant_duck():
    """A picture made by generative AI: a giant duck in the village.
    Clues that it is not real: the duck is taller than the house, it has three legs,
    there are two suns. Not clues: the house, the pond, the tree."""
    im = picture()
    d = ImageDraw.Draw(im)
    prect(im, 0, 62, PW, PH, P["g2"])
    d.ellipse([114, 2, 128, 16], fill=P["ye"]); d.ellipse([134, 4, 148, 18], fill=P["ye"])   # two suns, side by side
    d.ellipse([8, 10, 32, 18], fill=P["wh"]); d.ellipse([52, 4, 72, 11], fill=P["wh"])
    # small house (left)
    prect(im, 10, 50, 40, 70, P["wa"]); d.polygon([(6, 51), (25, 36), (44, 51)], fill=P["ro"])
    prect(im, 22, 58, 28, 70, P["wd"]); prect(im, 13, 54, 19, 60, P["w2"])
    # tree (right)
    prect(im, 142, 52, 145, 72, P["tk"]); d.ellipse([132, 32, 156, 56], fill=P["t2"])
    # pond
    d.ellipse([92, 76, 150, 94], fill=P["w1"]); d.line([(104, 84), (116, 84)], fill=P["w4"]); d.line([(126, 88), (136, 88)], fill=P["w4"])
    # the giant duck: three legs
    for x in (60, 72, 84):
        prect(im, x, 66, x + 3, 80, ORANGE); prect(im, x - 3, 80, x + 6, 82, ORANGE)
    d.ellipse([44, 30, 104, 70], fill=P["ye"])
    d.polygon([(44, 46), (34, 38), (48, 40)], fill=P["ye"])
    d.ellipse([84, 10, 112, 38], fill=P["ye"])
    d.polygon([(110, 22), (124, 25), (110, 30)], fill=ORANGE)
    d.ellipse([99, 18, 103, 22], fill=P["k"])
    d.arc([54, 40, 84, 62], 20, 160, fill=D["rg"], width=2)
    return im


def build_pictures():
    out = os.path.join(ROOT, "assets", "pictures")
    os.makedirs(out, exist_ok=True)
    paths = []
    for name, im in [("photo_house.png", house_scene(False)), ("photo_house_ai.png", house_scene(True)),
                     ("call_camera_on.png", classroom_call(True)),
                     ("tablet_offline.png", tablet_offline(False)), ("tablet_offline_plane.png", tablet_offline(True)),
                     ("giant_duck.png", giant_duck())]:
        p = os.path.join(out, name)
        im.save(p)
        paths.append(p)
    return paths


# ---------------------------------------------------------------- the Robot Foundry (Dungeon 7)
# Same tile numbers as dungeon.png (0-24, recoloured to steel and teal), then foundry pieces.
FOUNDRY_COLOURS = {
    "f1": hexc("6a7384"), "f2": hexc("5c6476"), "f3": hexc("7a8496"),
    "wt": hexc("232a36"), "wT": hexc("323b4a"),
    "b1": hexc("56637a"), "b2": hexc("45506a"), "b3": hexc("6e7c96"),
    "ru": hexc("2a7a7a"), "rU": hexc("3aa0a0"), "rg": hexc("e8a33a"),
    "pl": hexc("8a8f9c"), "pL": hexc("a3a8b4"), "pD": hexc("6c717e"),
    "vt": hexc("3a6a5a"), "vT": hexc("4a8a72"), "vD": hexc("2c5044"),
}


def f_conveyor():
    im = tile(lambda x, y: hexc("2f3440"))
    for y in (0, 15):
        rect(im, 0, y, 15, y, hexc("1d212a"))
    for x in range(1, 16, 4):
        rect(im, x, 2, x + 1, 13, hexc("454c5c"))
    return im


def f_gear_wall():
    im = bricks()
    gear(im, 7.5, 7.5, 4, D["rg"], D["b2"])
    return im


def f_button(pressed=False):
    im = floor()
    top = Image.new("RGBA", (T, T), (0, 0, 0, 0))
    rect(top, 2, 4, 13, 13, hexc("e0b440")); rect(top, 3, 5, 12, 12, hexc("2f3440"))
    if pressed:
        circle(top, 7.5, 9, 3, hexc("2f6b2c")); circle(top, 7.5, 9, 1.5, hexc("6ad04a"))
    else:
        circle(top, 7.5, 7.5, 3.5, hexc("8f2e28")); circle(top, 7.5, 7, 3, hexc("c0453b")); put(top, 6, 6, P["wh"])
    outline(top)
    return over(im, top)


def f_workbench():
    im = floor()
    top = Image.new("RGBA", (T, T), (0, 0, 0, 0))
    rect(top, 1, 5, 14, 8, P["wd"]); rect(top, 2, 9, 3, 15, P["wD"]); rect(top, 12, 9, 13, 15, P["wD"])
    rect(top, 3, 3, 6, 4, P["r2"]); rect(top, 9, 2, 10, 4, P["ro"]); rect(top, 11, 3, 13, 4, P["ye"])
    outline(top)
    return over(im, top)


def f_crate():
    im = floor()
    top = Image.new("RGBA", (T, T), (0, 0, 0, 0))
    rect(top, 1, 2, 14, 15, P["wd"]); rect(top, 2, 3, 13, 14, P["d1"])
    for i in range(11):
        put(top, 2 + i, 3 + i, P["wd"]); put(top, 13 - i, 3 + i, P["wd"])
    outline(top)
    return over(im, top)


def f_console():
    """A robot console: a screen on a stand, where Bolt's programs are written."""
    im = floor()
    top = Image.new("RGBA", (T, T), (0, 0, 0, 0))
    rect(top, 6, 11, 9, 15, P["r3"]); rect(top, 3, 14, 12, 15, P["r3"])
    rect(top, 1, 1, 14, 11, P["k"]); rect(top, 2, 2, 13, 10, hexc("1d4a3a"))
    for (x, y) in [(4, 4), (5, 4), (6, 4), (4, 6), (5, 6), (8, 6), (9, 6), (4, 8), (5, 8), (6, 8), (7, 8)]:
        put(top, x, y, hexc("6ad04a"))
    outline(top)
    return over(im, top)


def f_grid_floor():
    im = tile(lambda x, y: D["f1"])
    rect(im, 0, 0, 15, 0, hexc("e0b440")); rect(im, 0, 0, 0, 15, hexc("e0b440"))
    return im


def f_pipes():
    im = bricks()
    rect(im, 0, 4, 15, 6, hexc("8a8f9c")); rect(im, 0, 5, 15, 5, hexc("a3a8b4"))
    rect(im, 10, 6, 12, 15, hexc("8a8f9c")); rect(im, 11, 6, 11, 15, hexc("a3a8b4"))
    put(im, 4, 4, P["ro"]); put(im, 4, 6, P["ro"])
    return im


def f_bot_dock():
    """Where Bolt charges: a glowing pad."""
    im = floor()
    circle(im, 7.5, 7.5, 6, hexc("2f3440")); circle(im, 7.5, 7.5, 4.5, hexc("3ab0e8")); circle(im, 7.5, 7.5, 2.5, hexc("a8e8ff"))
    return im


FOUNDRY_EXTRA = [
    ("conveyor", f_conveyor, False),       # 25
    ("gear_wall", f_gear_wall, True),      # 26
    ("button", f_button, False),           # 27
    ("button_down", lambda: f_button(True), False),  # 28
    ("workbench", f_workbench, True),      # 29
    ("crate", f_crate, True),              # 30
    ("console", f_console, True),          # 31
    ("grid_floor", f_grid_floor, False),   # 32
    ("pipes", f_pipes, True),              # 33
    ("bot_dock", f_bot_dock, False),       # 34
]


def build_foundry():
    """assets/tiles/foundry.png: the dungeon tiles recoloured, then the foundry's own pieces."""
    saved = dict(D)
    D.update(FOUNDRY_COLOURS)
    try:
        allt = TILES + FOUNDRY_EXTRA
        cols = 8
        rows = (len(allt) + cols - 1) // cols
        sheet = Image.new("RGBA", (cols * T, rows * T), (0, 0, 0, 0))
        for i, (_, fn, _) in enumerate(allt):
            sheet.paste(fn(), ((i % cols) * T, (i // cols) * T))
    finally:
        D.clear(); D.update(saved)
    path = os.path.join(ROOT, "assets", "tiles", "foundry.png")
    sheet.save(path)
    return path


# ---------------------------------------------------------------- the Echo Arcade (Dungeon 1)
# Same tile numbers as dungeon.png (0-24, recoloured to night-time arcade colours), then arcade pieces.
ARCADE_COLOURS = {
    "f1": hexc("3a3560"), "f2": hexc("312c52"), "f3": hexc("463f70"),
    "wt": hexc("1a1630"), "wT": hexc("2a2448"),
    "b1": hexc("5a3a78"), "b2": hexc("482e64"), "b3": hexc("70508e"),
    "ru": hexc("1f6a8a"), "rU": hexc("2a90b8"), "rg": hexc("f27aa8"),
    "pl": hexc("6a5a8a"), "pL": hexc("806ea0"), "pD": hexc("54466e"),
    "vt": hexc("6a3a3a"), "vT": hexc("8a4a42"), "vD": hexc("4e2c2c"),
}
NEON_PINK, NEON_CYAN, NEON_YELLOW = hexc("ff6ec7"), hexc("5ff0ff"), hexc("ffe14a")


def a_bell():
    """A ringing notification bell on the floor. It blocks the way until it is silenced."""
    im = floor()
    top = Image.new("RGBA", (T, T), (0, 0, 0, 0))
    rect(top, 5, 4, 10, 10, NEON_YELLOW); rect(top, 6, 3, 9, 3, NEON_YELLOW); rect(top, 3, 11, 12, 12, NEON_YELLOW)
    rect(top, 4, 10, 11, 10, NEON_YELLOW); rect(top, 7, 1, 8, 2, D["rg"]); rect(top, 7, 13, 8, 14, P["gd"])
    rect(top, 6, 5, 6, 8, P["wh"])
    outline(top)
    for (x, y) in [(1, 3), (0, 5), (1, 7), (14, 3), (15, 5), (14, 7)]:
        put(top, x, y, NEON_PINK)
    return over(im, top)


def a_cabinet():
    """An arcade machine: a screen, a joystick and two buttons."""
    im = floor()
    top = Image.new("RGBA", (T, T), (0, 0, 0, 0))
    rect(top, 2, 0, 13, 15, hexc("2a2448")); rect(top, 3, 1, 12, 2, NEON_PINK)
    rect(top, 4, 3, 11, 8, hexc("101020")); rect(top, 5, 4, 6, 5, NEON_CYAN); rect(top, 9, 6, 10, 7, NEON_YELLOW)
    rect(top, 3, 9, 12, 11, hexc("463f70")); rect(top, 5, 9, 5, 10, P["ro"]); put(top, 9, 10, NEON_CYAN); put(top, 11, 10, NEON_YELLOW)
    rect(top, 4, 12, 11, 15, hexc("3a3560"))
    outline(top)
    return over(im, top)


def a_screen_wall():
    """A wall with a big screen full of posts (the Endless Feed)."""
    im = bricks()
    rect(im, 1, 1, 14, 13, P["k"]); rect(im, 2, 2, 13, 12, hexc("1d2a4a"))
    for y in (3, 7):
        rect(im, 3, y, 12, y + 2, hexc("a8d4ff")); rect(im, 3, y, 4, y + 1, NEON_PINK)
    rect(im, 3, 11, 12, 11, hexc("a8d4ff"))
    return im


def a_recycle_bin():
    im = floor()
    top = Image.new("RGBA", (T, T), (0, 0, 0, 0))
    rect(top, 3, 3, 12, 15, hexc("2f6b2c")); rect(top, 2, 2, 13, 4, hexc("3f8a37"))
    rect(top, 6, 7, 9, 7, P["wh"]); rect(top, 5, 8, 5, 10, P["wh"]); rect(top, 10, 8, 10, 10, P["wh"]); rect(top, 6, 11, 9, 11, P["wh"])
    outline(top)
    return over(im, top)


def a_forge():
    """The recycling forge: a furnace where old metal is melted to be used again."""
    im = bricks()
    rect(im, 2, 5, 13, 15, P["k"]); rect(im, 3, 6, 12, 15, hexc("3a1a14"))
    rect(im, 4, 10, 11, 15, P["ro"]); rect(im, 5, 11, 10, 14, hexc("ff9a3a")); rect(im, 6, 12, 9, 13, P["ye"])
    rect(im, 1, 3, 14, 4, P["r3"])
    return im


def a_repair_bench():
    """Ines's repair bench: a tablet open for repair, a screwdriver and tiny parts."""
    im = floor()
    top = Image.new("RGBA", (T, T), (0, 0, 0, 0))
    rect(top, 1, 5, 14, 8, P["wd"]); rect(top, 2, 9, 3, 15, P["wD"]); rect(top, 12, 9, 13, 15, P["wD"])
    rect(top, 3, 2, 8, 5, P["k"]); rect(top, 4, 3, 7, 4, hexc("3ab0e8"))
    rect(top, 10, 3, 13, 3, P["ro"]); put(top, 9, 3, P["r2"]); put(top, 11, 6, P["ye"]); put(top, 13, 6, P["g2"])
    outline(top)
    return over(im, top)


def a_neon_floor():
    im = tile(lambda x, y: D["f2"] if (x // 8 + y // 8) % 2 else D["f1"])
    rect(im, 0, 0, 15, 0, NEON_CYAN); rect(im, 0, 15, 15, 15, NEON_PINK)
    return im


def a_seats():
    """Theatre seats facing the Baron's giant screen."""
    im = floor()
    top = Image.new("RGBA", (T, T), (0, 0, 0, 0))
    for x0 in (1, 8):
        rect(top, x0, 4, x0 + 6, 9, hexc("8f2e28")); rect(top, x0, 10, x0 + 6, 12, hexc("c0453b")); rect(top, x0 + 1, 13, x0 + 1, 15, P["k"]); rect(top, x0 + 5, 13, x0 + 5, 15, P["k"])
    outline(top)
    return over(im, top)


def a_popcorn():
    im = floor()
    top = Image.new("RGBA", (T, T), (0, 0, 0, 0))
    ImageDraw.Draw(top).polygon([(4, 6), (11, 6), (10, 15), (5, 15)], fill=P["wh"])
    for x in (5, 8):
        rect(top, x, 7, x, 14, P["ro"])
    for (x, y) in [(4, 4), (6, 3), (8, 4), (10, 3), (11, 5), (5, 5), (9, 2), (7, 5)]:
        rect(top, x, y, x + 1, y + 1, P["gl"])
    outline(top)
    return over(im, top)


def a_big_screen():
    """The Baron's giant screen, always playing the next video."""
    im = bricks()
    rect(im, 0, 1, 15, 14, P["k"]); rect(im, 1, 2, 14, 13, hexc("1d2a4a"))
    ImageDraw.Draw(im).polygon([(6, 4), (11, 7), (11, 8), (6, 11)], fill=P["wh"])
    rect(im, 2, 12, 9, 12, P["ro"]); rect(im, 10, 12, 13, 12, P["r3"])
    return im


def a_ewaste():
    """A pile of old devices waiting to be repaired, reused or recycled."""
    im = floor()
    top = Image.new("RGBA", (T, T), (0, 0, 0, 0))
    rect(top, 1, 9, 8, 14, P["k"]); rect(top, 2, 10, 7, 13, hexc("3a6a8a"))
    rect(top, 8, 6, 13, 14, P["r3"]); rect(top, 9, 7, 12, 10, P["k"])
    rect(top, 3, 4, 7, 8, P["r2"]); rect(top, 4, 5, 6, 7, P["w4"]); put(top, 5, 6, P["k"])
    rect(top, 12, 12, 14, 14, P["gd"])
    outline(top)
    return over(im, top)


ARCADE_EXTRA = [
    ("bell", a_bell, True),                # 25
    ("cabinet", a_cabinet, True),          # 26
    ("screen_wall", a_screen_wall, True),  # 27
    ("recycle_bin", a_recycle_bin, True),  # 28
    ("forge", a_forge, True),              # 29
    ("repair_bench", a_repair_bench, True),  # 30
    ("neon_floor", a_neon_floor, False),   # 31
    ("seats", a_seats, True),              # 32
    ("popcorn", a_popcorn, True),          # 33
    ("big_screen", a_big_screen, True),    # 34
    ("ewaste", a_ewaste, True),            # 35
]


def build_arcade():
    """assets/tiles/arcade.png: the dungeon tiles recoloured, then the arcade's own pieces."""
    saved = dict(D)
    D.update(ARCADE_COLOURS)
    try:
        allt = TILES + ARCADE_EXTRA
        cols = 8
        rows = (len(allt) + cols - 1) // cols
        sheet = Image.new("RGBA", (cols * T, rows * T), (0, 0, 0, 0))
        for i, (_, fn, _) in enumerate(allt):
            sheet.paste(fn(), ((i % cols) * T, (i // cols) * T))
    finally:
        D.clear(); D.update(saved)
    path = os.path.join(ROOT, "assets", "tiles", "arcade.png")
    sheet.save(path)
    return path


# ---------------------------------------------------------------- the Lighthouse Post (Dungeon 6)
# Same tile numbers as dungeon.png (0-24, recoloured to whitewashed stone and sea blue), then the post's pieces.
LIGHTHOUSE_COLOURS = {
    "f1": hexc("b8a888"), "f2": hexc("a89878"), "f3": hexc("c8b898"),
    "wt": hexc("2a3a4a"), "wT": hexc("3a4e60"),
    "b1": hexc("d8d4c8"), "b2": hexc("bcb6a8"), "b3": hexc("ece8dc"),
    "ru": hexc("27458a"), "rU": hexc("3a64b8"), "rg": hexc("e0b440"),
    "pl": hexc("8a6a46"), "pL": hexc("a4825a"), "pD": hexc("6a5034"),
    "vt": hexc("7a8a9a"), "vT": hexc("8a9aaa"), "vD": hexc("5a6a7a"),
}
SEA, SEA2, FOAM = hexc("2a6ab0"), hexc("3a80c8"), hexc("a8d4ff")
LAMP_GLOW = hexc("ffe680")


def l_water():
    im = tile(lambda x, y: SEA2 if (x + 2 * y) % 11 == 0 else SEA)
    for (x, y) in [(2, 3), (3, 3), (9, 9), (10, 9), (12, 13), (13, 13), (5, 12)]:
        put(im, x, y, FOAM)
    return im


def l_sand():
    r = random.Random(61)
    return tile(lambda x, y: r.choices([hexc("e8d4a0"), hexc("dcc690"), hexc("f2e2b4")], [70, 20, 10])[0])


def l_lamp(lit=False):
    """A signal lamp on a stand: dark, or shining once its message is sent."""
    im = floor()
    top = Image.new("RGBA", (T, T), (0, 0, 0, 0))
    rect(top, 6, 10, 9, 15, P["r3"]); rect(top, 4, 14, 11, 15, P["r3"])
    rect(top, 3, 2, 12, 9, P["k"]); rect(top, 4, 3, 11, 8, LAMP_GLOW if lit else hexc("4a4a5a"))
    rect(top, 5, 4, 6, 5, P["wh"] if lit else hexc("6c6e78"))
    if lit:
        for (x, y) in [(1, 1), (14, 1), (0, 5), (15, 5), (1, 9), (14, 9)]:
            put(top, x, y, LAMP_GLOW)
    outline(top)
    return over(im, top)


def l_switchboard():
    """Omar's switchboard: rows of plugs and tangled wires on the wall."""
    im = bricks()
    rect(im, 1, 1, 14, 13, hexc("5a3a20")); rect(im, 2, 2, 13, 12, hexc("2a2a34"))
    for y in (3, 6, 9):
        for x in range(3, 13, 2):
            put(im, x, y, P["ye"])
    for (x, y, c) in [(4, 4, "ro"), (5, 5, "ro"), (6, 7, "bl"), (8, 8, "bl"), (9, 10, "g2"), (11, 11, "g2"), (7, 4, "ye"), (10, 5, "ye")]:
        put(im, x, y, P[c])
    return im


def l_tool_desk():
    """The tool desk: a phone, a tablet showing a video call, and a letter."""
    im = floor()
    top = Image.new("RGBA", (T, T), (0, 0, 0, 0))
    rect(top, 1, 6, 14, 9, P["wd"]); rect(top, 2, 10, 3, 15, P["wD"]); rect(top, 12, 10, 13, 15, P["wD"])
    rect(top, 2, 2, 4, 5, P["k"]); rect(top, 6, 1, 10, 5, P["k"]); rect(top, 7, 2, 9, 4, hexc("8fc0f0"))
    rect(top, 11, 3, 14, 5, P["wh"]); put(top, 12, 4, P["r3"])
    outline(top)
    return over(im, top)


def l_mail_shelf():
    """Pigeonholes full of letters, on the wall."""
    im = bricks()
    rect(im, 1, 1, 14, 14, P["wd"])
    for y in (2, 7):
        for x in (2, 6, 10):
            rect(im, x, y, x + 3, y + 4, P["wD"]); rect(im, x, y + 2, x + 2, y + 4, P["wh"])
    return im


def l_workbench():
    """Lila's writing bench: paper, an envelope and a big stamp."""
    im = floor()
    top = Image.new("RGBA", (T, T), (0, 0, 0, 0))
    rect(top, 1, 5, 14, 8, P["wd"]); rect(top, 2, 9, 3, 15, P["wD"]); rect(top, 12, 9, 13, 15, P["wD"])
    rect(top, 2, 2, 6, 5, P["wh"]); rect(top, 3, 3, 5, 3, P["r3"])
    rect(top, 8, 2, 12, 5, hexc("f2e2b4")); put(top, 10, 3, P["ro"])
    rect(top, 13, 1, 14, 4, P["ro"])
    outline(top)
    return over(im, top)


def l_bottles():
    """A pile of messages in bottles, washed up on the sand."""
    im = l_sand()
    top = Image.new("RGBA", (T, T), (0, 0, 0, 0))
    for (x, y, c) in [(1, 8, "8fd1c0"), (6, 10, "6ab0a0"), (10, 7, "8fd1c0"), (4, 4, "6ab0a0")]:
        rect(top, x, y, x + 4, y + 2, hexc(c)); put(top, x + 5, y + 1, P["wd"]); put(top, x + 1, y + 1, P["wh"]); put(top, x + 2, y + 1, P["wh"])
    outline(top)
    return over(im, top)


def l_great_lamp(lit=False):
    """The great lamp at the top of the lighthouse, with its three lens holders."""
    im = floor()
    top = Image.new("RGBA", (T, T), (0, 0, 0, 0))
    rect(top, 2, 12, 13, 15, P["r3"]); rect(top, 3, 1, 12, 11, hexc("b8902a"))
    rect(top, 4, 2, 11, 10, LAMP_GLOW if lit else hexc("4a4a5a"))
    for i, c in enumerate((hexc("3ab0e8"), hexc("ffd84a"), hexc("6ad04a"))):
        cx = 5 + i * 3
        if lit:
            rect(top, cx - 1, 5, cx, 7, c)
        else:
            rect(top, cx - 1, 5, cx, 7, P["k"])
    outline(top)
    return over(im, top)


def l_perch():
    """The Parrot's perch: a wooden stand with a seed cup."""
    im = floor()
    top = Image.new("RGBA", (T, T), (0, 0, 0, 0))
    rect(top, 7, 3, 8, 14, P["wd"]); rect(top, 2, 3, 13, 4, P["wd"]); rect(top, 4, 14, 11, 15, P["wD"])
    rect(top, 11, 6, 13, 8, P["ro"]); put(top, 12, 6, P["ye"])
    outline(top)
    return over(im, top)


def l_mailbags():
    im = floor()
    top = Image.new("RGBA", (T, T), (0, 0, 0, 0))
    for (x0, y0) in ((1, 6), (8, 5)):
        rect(top, x0, y0, x0 + 6, y0 + 8, hexc("a4825a")); rect(top, x0 + 2, y0 - 2, x0 + 4, y0 - 1, hexc("8a6a46"))
        rect(top, x0 + 1, y0 + 3, x0 + 5, y0 + 4, P["wh"])
    outline(top)
    return over(im, top)


def l_rocks():
    im = l_sand()
    top = Image.new("RGBA", (T, T), (0, 0, 0, 0))
    circle(top, 5, 9, 4, hexc("7a7a86")); circle(top, 11, 10, 3.5, hexc("8d8f99")); circle(top, 8, 6, 3, hexc("6c6e78"))
    put(top, 7, 4, P["wh"]); put(top, 10, 8, hexc("a9abb5"))
    outline(top)
    return over(im, top)


def l_note_bin():
    """A recycling bin with a single note in it (for the chain message)."""
    im = floor()
    top = Image.new("RGBA", (T, T), (0, 0, 0, 0))
    rect(top, 3, 5, 12, 15, hexc("2f6b2c")); rect(top, 2, 4, 13, 6, hexc("3f8a37"))
    rect(top, 6, 1, 10, 5, P["wh"]); rect(top, 7, 2, 9, 2, P["r3"]); rect(top, 7, 3, 8, 3, P["r3"])
    rect(top, 6, 9, 9, 9, P["wh"]); rect(top, 5, 10, 5, 12, P["wh"]); rect(top, 10, 10, 10, 12, P["wh"])
    outline(top)
    return over(im, top)


def l_pier():
    im = tile(lambda x, y: hexc("a4825a") if y % 4 else hexc("6a5034"))
    rect(im, 0, 0, 0, 15, hexc("6a5034")); rect(im, 15, 0, 15, 15, hexc("6a5034"))
    return im


LIGHTHOUSE_EXTRA = [
    ("water", l_water, True),              # 25
    ("sand", l_sand, False),               # 26
    ("lamp", l_lamp, True),                # 27
    ("lamp_lit", lambda: l_lamp(True), True),  # 28
    ("switchboard", l_switchboard, True),  # 29
    ("tool_desk", l_tool_desk, True),      # 30
    ("mail_shelf", l_mail_shelf, True),    # 31
    ("workbench", l_workbench, True),      # 32
    ("bottles", l_bottles, True),          # 33
    ("great_lamp", l_great_lamp, True),    # 34
    ("great_lamp_lit", lambda: l_great_lamp(True), True),  # 35
    ("perch", l_perch, True),              # 36
    ("mailbags", l_mailbags, True),        # 37
    ("rocks", l_rocks, True),              # 38
    ("note_bin", l_note_bin, True),        # 39
    ("pier", l_pier, False),               # 40
]


def build_lighthouse():
    """assets/tiles/lighthouse.png: the dungeon tiles recoloured, then the Lighthouse Post's own pieces."""
    saved = dict(D)
    D.update(LIGHTHOUSE_COLOURS)
    try:
        allt = TILES + LIGHTHOUSE_EXTRA
        cols = 8
        rows = (len(allt) + cols - 1) // cols
        sheet = Image.new("RGBA", (cols * T, rows * T), (0, 0, 0, 0))
        for i, (_, fn, _) in enumerate(allt):
            sheet.paste(fn(), ((i % cols) * T, (i // cols) * T))
    finally:
        D.clear(); D.update(saved)
    path = os.path.join(ROOT, "assets", "tiles", "lighthouse.png")
    sheet.save(path)
    return path


# ---------------------------------------------------------------- the Treehouse Studio (Dungeon 5)
# Same tile numbers as dungeon.png (0-24, recoloured to warm wood and leaf green), then the studio's pieces.
TREEHOUSE_COLOURS = {
    "f1": hexc("b08a5c"), "f2": hexc("a07c50"), "f3": hexc("c09a6a"),
    "wt": hexc("2e3a22"), "wT": hexc("3e4c2e"),
    "b1": hexc("7a5a3a"), "b2": hexc("664a2e"), "b3": hexc("8e6c48"),
    "ru": hexc("4a7a3a"), "rU": hexc("5e9448"), "rg": hexc("e0b440"),
    "pl": hexc("a48a5e"), "pL": hexc("bca06e"), "pD": hexc("806a46"),
    "vt": hexc("9a8060"), "vT": hexc("a88e6c"), "vD": hexc("846a4e"),
}
LEAF, LEAF2, LEAF3 = hexc("3d7f34"), hexc("4c9a3f"), hexc("2f6b2c")
SCREEN_ON = hexc("8fd0ff")


def t_leaves():
    """The forest canopy far below the deck: leaves you cannot walk on."""
    r = random.Random(53)
    im = tile(lambda x, y: r.choices([LEAF, LEAF2, LEAF3], [50, 30, 20])[0])
    for (x, y) in [(3, 3), (11, 5), (6, 11), (13, 12)]:
        put(im, x, y, P["g4"]); put(im, x + 1, y, P["g4"])
    return im


def t_deck():
    """Light deck planks for the Film Deck."""
    im = tile(lambda x, y: hexc("c8a878") if y % 4 else hexc("9a7a4e"))
    for (x, y) in [(5, 1), (12, 6), (3, 9), (9, 13)]:
        put(im, x, y, hexc("9a7a4e"))
    return im


def t_board(lit=False):
    """A team board on a stand: blank, or glowing gold once the team's work is done."""
    im = floor()
    top = Image.new("RGBA", (T, T), (0, 0, 0, 0))
    rect(top, 2, 12, 3, 15, P["wD"]); rect(top, 12, 12, 13, 15, P["wD"])
    rect(top, 1, 1, 14, 11, P["wd"]); rect(top, 2, 2, 13, 10, hexc("fff4c0") if lit else hexc("e8e0cc"))
    if lit:
        for (x, y, c) in [(3, 3, "f2a65a"), (3, 5, "7fc8f0"), (3, 7, "a8d86a"), (3, 9, "ffd84a")]:
            rect(top, x, y, x + 6 + (y % 3), y, hexc(c))
        put(top, 12, 3, P["gd"]); put(top, 11, 4, P["gd"])
    else:
        for y in (4, 6, 8):
            rect(top, 4, y, 10, y, hexc("c8c0ac"))
    outline(top)
    return over(im, top)


def t_laptops():
    """A long desk with two open laptops, both showing the same shared page."""
    im = floor()
    top = Image.new("RGBA", (T, T), (0, 0, 0, 0))
    rect(top, 0, 8, 15, 10, P["wd"]); rect(top, 1, 11, 2, 15, P["wD"]); rect(top, 13, 11, 14, 15, P["wD"])
    for x0 in (1, 9):
        rect(top, x0, 2, x0 + 5, 6, P["k"]); rect(top, x0 + 1, 3, x0 + 4, 5, SCREEN_ON)
        rect(top, x0 + 1, 4, x0 + 3, 4, P["wh"]); rect(top, x0, 7, x0 + 5, 7, P["r3"])
    outline(top)
    return over(im, top)


def t_class_wall():
    """The class wall: a corkboard with photos, drawings and sticky notes."""
    im = floor()
    top = Image.new("RGBA", (T, T), (0, 0, 0, 0))
    rect(top, 1, 1, 14, 12, hexc("8a6a46")); rect(top, 2, 2, 13, 11, hexc("c89a6a"))
    for (x, y, w, h, c) in [(3, 3, 3, 3, "8fd0ff"), (8, 3, 4, 2, "ffd84a"), (3, 8, 3, 2, "f27aa8"), (8, 7, 4, 3, "ffffff")]:
        rect(top, x, y, x + w - 1, y + h - 1, hexc(c))
    rect(top, 3, 13, 4, 15, P["wD"]); rect(top, 11, 13, 12, 15, P["wD"])
    outline(top)
    return over(im, top)


def t_map_table():
    """Kofi's table: a tablet showing his own copy of the idea map."""
    im = floor()
    top = Image.new("RGBA", (T, T), (0, 0, 0, 0))
    rect(top, 1, 6, 14, 9, P["wd"]); rect(top, 2, 10, 3, 15, P["wD"]); rect(top, 12, 10, 13, 15, P["wD"])
    rect(top, 4, 1, 11, 6, P["k"]); rect(top, 5, 2, 10, 5, SCREEN_ON)
    circle(top, 7.5, 3.5, 1, P["wh"]); put(top, 5, 2, P["ye"]); put(top, 10, 5, P["ye"])
    outline(top)
    return over(im, top)


def t_camera():
    """A video camera on a tripod, on the deck."""
    im = t_deck()
    top = Image.new("RGBA", (T, T), (0, 0, 0, 0))
    rect(top, 4, 2, 11, 7, P["k"]); rect(top, 11, 3, 13, 6, P["r3"]); circle(top, 7, 4.5, 1.5, SCREEN_ON)
    put(top, 5, 3, P["ro"])
    for i in range(7):
        put(top, 7 - i // 2, 8 + i, P["r3"]); put(top, 8, 8 + i, P["r3"]); put(top, 9 + i // 2, 8 + i, P["r3"])
    outline(top)
    return over(im, top)


def t_guestbook():
    """The studio guest book, open on a little stand."""
    im = floor()
    top = Image.new("RGBA", (T, T), (0, 0, 0, 0))
    rect(top, 6, 9, 9, 15, P["wd"]); rect(top, 4, 14, 11, 15, P["wD"])
    rect(top, 1, 3, 7, 9, P["wh"]); rect(top, 8, 3, 14, 9, P["wh"]); rect(top, 7, 3, 8, 9, P["r2"])
    for y in (5, 7):
        rect(top, 2, y, 6, y, P["r1"]); rect(top, 9, y, 13, y, P["r1"])
    put(top, 11, 4, P["pk"]); put(top, 4, 4, P["bl"])
    outline(top)
    return over(im, top)


def t_great_screen(lit=False):
    """The great screen in the treetop, where the festival show will play."""
    im = floor()
    top = Image.new("RGBA", (T, T), (0, 0, 0, 0))
    rect(top, 0, 1, 15, 12, P["k"]); rect(top, 1, 2, 14, 11, SCREEN_ON if lit else hexc("34343e"))
    if lit:
        circle(top, 5, 7, 2.5, hexc("4c9a3f")); rect(top, 4, 9, 5, 11, P["wd"])
        circle(top, 11, 5, 1.5, P["ye"]); rect(top, 8, 9, 13, 10, P["g4"])
    rect(top, 6, 13, 9, 15, P["r3"])
    outline(top)
    return over(im, top)


def t_beanbag():
    im = floor()
    top = Image.new("RGBA", (T, T), (0, 0, 0, 0))
    circle(top, 7.5, 9.5, 5.5, hexc("d8a0e8")); circle(top, 6, 7, 2.5, hexc("e8c0f0"))
    outline(top)
    return over(im, top)


def t_paint():
    """Paint pots and brushes for the props."""
    im = floor()
    top = Image.new("RGBA", (T, T), (0, 0, 0, 0))
    for (x, c) in ((1, "c0453b"), (6, "3a64b8"), (11, "ffd84a")):
        rect(top, x, 8, x + 3, 13, P["r2"]); rect(top, x, 8, x + 3, 9, hexc(c))
    rect(top, 4, 2, 4, 9, P["wd"]); rect(top, 4, 1, 4, 2, hexc("c0453b"))
    outline(top)
    return over(im, top)


def t_lift(open_=False):
    """The treetop lift: a cage with a control panel and three leaf holders, or its open floor."""
    if open_:
        im = tile(lambda x, y: hexc("8e6c48") if (x + y) % 2 else hexc("7a5a3a"))
        rect(im, 0, 0, 15, 0, P["gd"]); rect(im, 0, 15, 15, 15, P["gd"])
        return im
    im = floor()
    top = Image.new("RGBA", (T, T), (0, 0, 0, 0))
    rect(top, 0, 0, 15, 15, hexc("b8902a"))
    for x in range(1, 15, 3):
        rect(top, x, 1, x, 14, hexc("6a5020"))
    rect(top, 5, 5, 10, 10, P["k"])
    for i in range(3):
        put(top, 6 + i * 2, 7, hexc("6c6e78")); put(top, 6 + i * 2, 8, hexc("6c6e78"))
    outline(top)
    return over(im, top)


def t_rope_bridge():
    """A rope bridge over the canopy: planks with rope rails."""
    im = t_leaves()
    rect(im, 0, 2, 15, 13, hexc("a4825a"))
    for x in range(0, 16, 3):
        rect(im, x, 2, x, 13, hexc("6a5034"))
    rect(im, 0, 1, 15, 1, hexc("d8c7a0")); rect(im, 0, 14, 15, 14, hexc("d8c7a0"))
    return im


TREEHOUSE_EXTRA = [
    ("leaves", t_leaves, True),            # 25
    ("deck", t_deck, False),               # 26
    ("board", t_board, True),              # 27
    ("board_lit", lambda: t_board(True), True),  # 28
    ("laptops", t_laptops, True),          # 29
    ("class_wall", t_class_wall, True),    # 30
    ("map_table", t_map_table, True),      # 31
    ("camera", t_camera, True),            # 32
    ("guestbook", t_guestbook, True),      # 33
    ("great_screen", t_great_screen, True),  # 34
    ("great_screen_lit", lambda: t_great_screen(True), True),  # 35
    ("beanbag", t_beanbag, True),          # 36
    ("paint", t_paint, True),              # 37
    ("lift", t_lift, True),                # 38
    ("lift_open", lambda: t_lift(True), False),  # 39
    ("rope_bridge", t_rope_bridge, False),  # 40
]


def build_treehouse():
    """assets/tiles/treehouse.png: the dungeon tiles recoloured, then the Treehouse Studio's own pieces."""
    saved = dict(D)
    D.update(TREEHOUSE_COLOURS)
    try:
        allt = TILES + TREEHOUSE_EXTRA
        cols = 8
        rows = (len(allt) + cols - 1) // cols
        sheet = Image.new("RGBA", (cols * T, rows * T), (0, 0, 0, 0))
        for i, (_, fn, _) in enumerate(allt):
            sheet.paste(fn(), ((i % cols) * T, (i // cols) * T))
    finally:
        D.clear(); D.update(saved)
    path = os.path.join(ROOT, "assets", "tiles", "treehouse.png")
    sheet.save(path)
    return path


# ---------------------------------------------------------------- Dungeon 4: the Great Archive
ARCHIVE_COLOURS = {
    "f1": hexc("8a5a3a"), "f2": hexc("7a4e32"), "f3": hexc("9a6a46"),
    "wt": hexc("2e2220"), "wT": hexc("3e2e2a"),
    "b1": hexc("7a3a34"), "b2": hexc("66302c"), "b3": hexc("8e4a40"),
    "ru": hexc("2e5a44"), "rU": hexc("3e7058"), "rg": hexc("e0b440"),
    "pl": hexc("a48a5e"), "pL": hexc("bca06e"), "pD": hexc("806a46"),
    "vt": hexc("9a8a74"), "vT": hexc("a89a84"), "vD": hexc("847660"),
}
PAPER, PAPER2 = hexc("f2ead6"), hexc("d8ccb0")
BOOKS = [hexc("c0453b"), hexc("3a64b8"), hexc("4c9a3f"), hexc("e0b440"), hexc("8a4ab0"), hexc("d87a3a")]


def ar_bookcase():
    """A tall bookcase full of coloured books (a wall piece)."""
    r = random.Random(41)
    im = tile(lambda x, y: P["wD"])
    for y0 in (1, 6, 11):
        rect(im, 0, y0 + 4, 15, y0 + 4, P["wd"])
        x = 1
        while x < 15:
            w = r.choice([1, 2])
            h = r.choice([3, 4])
            rect(im, x, y0 + 4 - h, min(14, x + w - 1), y0 + 3, r.choice(BOOKS))
            x += w + (1 if r.random() < 0.2 else 0)
    rect(im, 0, 0, 15, 0, P["wd"])
    return im


def ar_runner():
    """A long red carpet runner (walkable)."""
    im = tile(lambda x, y: hexc("8f2e28") if 2 <= x <= 13 else hexc("7a4e32"))
    rect(im, 2, 0, 2, 15, D["rg"]); rect(im, 13, 0, 13, 15, D["rg"])
    for y in (3, 11):
        put(im, 7, y, D["rg"]); put(im, 8, y, D["rg"])
    return im


def ar_catalogue():
    """The card catalogue: a cabinet of tiny drawers with brass handles."""
    im = floor()
    top = Image.new("RGBA", (T, T), (0, 0, 0, 0))
    rect(top, 1, 1, 14, 14, P["wd"])
    for y in (2, 6, 10):
        for x in (2, 6, 10):
            rect(top, x, y, x + 3, y + 2, hexc("9a6a46")); put(top, x + 1, y + 1, P["gd"]); put(top, x + 2, y + 1, P["gd"])
    rect(top, 2, 14, 3, 15, P["wD"]); rect(top, 12, 14, 13, 15, P["wD"])
    outline(top)
    return over(im, top)


def ar_sort_chest(open_=False):
    """The Sorting Chest: a big chest with a label slot (open: a labelled folder inside)."""
    im = floor()
    top = Image.new("RGBA", (T, T), (0, 0, 0, 0))
    rect(top, 1, 5, 14, 14, P["wd"]); rect(top, 1, 5, 14, 6, D["rg"]); rect(top, 1, 13, 14, 14, D["rg"])
    if open_:
        rect(top, 1, 1, 14, 4, P["wD"]); rect(top, 3, 6, 12, 11, P["ye"]); rect(top, 5, 8, 10, 9, P["wh"])
    else:
        rect(top, 5, 8, 10, 10, PAPER); rect(top, 6, 9, 9, 9, P["k"])
    outline(top)
    return over(im, top)


def ar_board(lit=False):
    """The name board on a stand: blank cards, or glowing name cards once the game is won."""
    im = floor()
    top = Image.new("RGBA", (T, T), (0, 0, 0, 0))
    rect(top, 2, 12, 3, 15, P["wD"]); rect(top, 12, 12, 13, 15, P["wD"])
    rect(top, 1, 1, 14, 11, P["wd"]); rect(top, 2, 2, 13, 10, hexc("c89a6a"))
    for i, (x, y) in enumerate([(3, 3), (8, 3), (3, 7), (8, 7)]):
        rect(top, x, y, x + 3, y + 2, (P["ye"] if i == 0 else PAPER) if lit else PAPER2)
        if lit:
            rect(top, x + 1, y + 1, x + 2, y + 1, P["k"])
    outline(top)
    return over(im, top)


def ar_sky_window():
    """A tall window where paper files drift across the sky like birds."""
    im = bricks()
    rect(im, 2, 1, 13, 13, P["k"]); rect(im, 3, 2, 12, 12, hexc("a8d4ff"))
    for (x, y) in [(4, 4), (9, 3), (6, 8), (10, 9)]:
        rect(im, x, y, x + 1, y, PAPER); put(im, x, y + 1, PAPER2)
    rect(im, 7, 2, 8, 12, P["k"])
    return im


def ar_search_pc():
    """The archive's search computer: a chunky screen with a search bar, on a desk."""
    im = floor()
    top = Image.new("RGBA", (T, T), (0, 0, 0, 0))
    rect(top, 0, 9, 15, 11, P["wd"]); rect(top, 1, 12, 2, 15, P["wD"]); rect(top, 13, 12, 14, 15, P["wD"])
    rect(top, 3, 1, 12, 8, P["r3"]); rect(top, 4, 2, 11, 7, hexc("1e3a2e"))
    rect(top, 5, 3, 10, 4, P["wh"]); put(top, 9, 3, P["k"])
    for y in (6,):
        rect(top, 5, y, 8, y, hexc("7fd88a"))
    outline(top)
    return over(im, top)


def ar_tutorial_screens():
    """A wall of small screens, each one playing a tutorial."""
    im = bricks()
    for (x, y) in [(1, 1), (6, 1), (11, 1), (1, 7), (6, 7), (11, 7)]:
        rect(im, x, y, x + 3, y + 4, P["k"]); rect(im, x + 1, y + 1, x + 2, y + 3, hexc("8fd0ff"))
        put(im, x + 1, y + 2, P["wh"])
    rect(im, 1, 13, 14, 13, P["wd"])
    return im


def ar_help_desk():
    """The help desk: a counter with a little bell."""
    im = floor()
    top = Image.new("RGBA", (T, T), (0, 0, 0, 0))
    rect(top, 0, 6, 15, 15, P["wd"]); rect(top, 0, 6, 15, 7, hexc("9a6a46"))
    rect(top, 3, 10, 12, 12, PAPER)
    circle(top, 8, 3.5, 2.5, P["gd"]); rect(top, 5, 5, 11, 5, D["rg"]); put(top, 8, 0, P["gd"])
    outline(top)
    return over(im, top)


def ar_who_board():
    """The Who Knows What board: little faces with stars beside them."""
    im = floor()
    top = Image.new("RGBA", (T, T), (0, 0, 0, 0))
    rect(top, 1, 1, 14, 12, hexc("8a6a46")); rect(top, 2, 2, 13, 11, hexc("c89a6a"))
    for (y, c) in [(3, "f2a65a"), (6, "7fc8f0"), (9, "a8d86a")]:
        rect(top, 3, y, 4, y + 1, hexc(c)); rect(top, 6, y, 9, y, PAPER); put(top, 11, y, P["ye"])
    rect(top, 3, 13, 4, 15, P["wD"]); rect(top, 11, 13, 12, 15, P["wD"])
    outline(top)
    return over(im, top)


def ar_paper_pile():
    """The dragon's hoard: a heap of untitled papers with gold coins."""
    r = random.Random(77)
    im = floor()
    top = Image.new("RGBA", (T, T), (0, 0, 0, 0))
    circle(top, 7.5, 10, 7, PAPER2)
    for _ in range(14):
        x, y = r.randint(2, 12), r.randint(4, 13)
        rect(top, x, y, x + 2, y + 1, r.choice([PAPER, PAPER2, hexc("ffffff")]))
    for _ in range(4):
        put(top, r.randint(3, 12), r.randint(6, 14), P["ye"])
    outline(top)
    return over(im, top)


def ar_folders():
    """The hoard, sorted: three neat folder stacks."""
    im = floor()
    top = Image.new("RGBA", (T, T), (0, 0, 0, 0))
    for i, (x, c) in enumerate([(1, "c0453b"), (6, "3a64b8"), (11, "4c9a3f")]):
        for k in range(3):
            rect(top, x, 13 - k * 3, x + 3, 14 - k * 3, P["ye"]); rect(top, x, 13 - k * 3, x + 1, 13 - k * 3, hexc(c))
    outline(top)
    return over(im, top)


def ar_dragon_bed():
    """The dragon's bed: a heap of old floppy disks."""
    r = random.Random(5)
    im = floor()
    top = Image.new("RGBA", (T, T), (0, 0, 0, 0))
    for _ in range(9):
        x, y = r.randint(1, 10), r.randint(5, 11)
        c = r.choice([hexc("3a3a48"), hexc("27458a"), hexc("8f2e28")])
        rect(top, x, y, x + 4, y + 4, c); rect(top, x + 1, y, x + 3, y + 1, P["r2"]); rect(top, x + 1, y + 3, x + 3, y + 4, PAPER)
    outline(top)
    return over(im, top)


def ar_reading_table():
    """A reading table with an open book and a green lamp."""
    im = floor()
    top = Image.new("RGBA", (T, T), (0, 0, 0, 0))
    rect(top, 0, 7, 15, 10, P["wd"]); rect(top, 1, 11, 2, 15, P["wD"]); rect(top, 13, 11, 14, 15, P["wD"])
    rect(top, 2, 4, 5, 6, PAPER); rect(top, 6, 4, 9, 6, PAPER); rect(top, 5, 4, 6, 6, P["r2"])
    rect(top, 11, 1, 14, 3, hexc("3d7f34")); rect(top, 12, 4, 12, 6, P["gd"])
    outline(top)
    return over(im, top)


def ar_round_vault(open_=False):
    """The round vault door with three bookmark slots (open: the vault's floor)."""
    if open_:
        im = tile(lambda x, y: D["vt"])
        rect(im, 0, 0, 15, 0, D["rg"]); rect(im, 0, 15, 15, 15, D["rg"])
        return im
    im = bricks()
    circle(im, 7.5, 8, 7.2, P["k"]); circle(im, 7.5, 8, 6.2, D["rg"]); circle(im, 7.5, 8, 4.5, P["gd"])
    for x in (4, 7, 10):
        rect(im, x, 6, x + 1, 10, P["k"])
    return im


ARCHIVE_EXTRA = [
    ("bookcase", ar_bookcase, True),           # 25
    ("runner", ar_runner, False),              # 26
    ("catalogue", ar_catalogue, True),         # 27
    ("sort_chest", ar_sort_chest, True),       # 28
    ("sort_chest_open", lambda: ar_sort_chest(True), True),  # 29
    ("name_board", ar_board, True),            # 30
    ("name_board_lit", lambda: ar_board(True), True),  # 31
    ("sky_window", ar_sky_window, True),       # 32
    ("search_pc", ar_search_pc, True),         # 33
    ("tutorial_screens", ar_tutorial_screens, True),  # 34
    ("help_desk", ar_help_desk, True),         # 35
    ("who_board", ar_who_board, True),         # 36
    ("paper_pile", ar_paper_pile, True),       # 37
    ("folders", ar_folders, True),             # 38
    ("dragon_bed", ar_dragon_bed, True),       # 39
    ("reading_table", ar_reading_table, True),  # 40
    ("round_vault", ar_round_vault, True),     # 41
    ("round_vault_open", lambda: ar_round_vault(True), False),  # 42
]


def build_archive():
    """assets/tiles/archive.png: the dungeon tiles recoloured, then the Great Archive's own pieces."""
    saved = dict(D)
    D.update(ARCHIVE_COLOURS)
    try:
        allt = TILES + ARCHIVE_EXTRA
        cols = 8
        rows = (len(allt) + cols - 1) // cols
        sheet = Image.new("RGBA", (cols * T, rows * T), (0, 0, 0, 0))
        for i, (_, fn, _) in enumerate(allt):
            sheet.paste(fn(), ((i % cols) * T, (i // cols) * T))
    finally:
        D.clear(); D.update(saved)
    path = os.path.join(ROOT, "assets", "tiles", "archive.png")
    sheet.save(path)
    return path


# ---------------------------------------------------------------- Dungeon 3: the Gadget Workshop
WORKSHOP_COLOURS = {
    "f1": hexc("6a7684"), "f2": hexc("5e6a78"), "f3": hexc("76828f"),
    "wt": hexc("1e2a30"), "wT": hexc("2a3a42"),
    "b1": hexc("3e6a70"), "b2": hexc("325a60"), "b3": hexc("4e7c82"),
    "ru": hexc("c86a2a"), "rU": hexc("e0884a"), "rg": hexc("e0b440"),
    "pl": hexc("a48a5e"), "pL": hexc("bca06e"), "pD": hexc("806a46"),
    "vt": hexc("7c8a92"), "vT": hexc("88969e"), "vD": hexc("6c7a82"),
}
SCREEN, SCREEN2 = hexc("8fd0ff"), hexc("bfe8ff")
METAL, METAL2 = hexc("b8b8c8"), hexc("8d8f99")


def ws_bench_base(im, top):
    rect(top, 0, 8, 15, 10, P["wd"]); rect(top, 1, 11, 2, 15, P["wD"]); rect(top, 13, 11, 14, 15, P["wD"])


def ws_gadget_shelf():
    """A wall shelf of gadgets: a tablet, headphones, a mouse and a charger."""
    im = bricks()
    for y0 in (6, 13):
        rect(im, 0, y0, 15, y0 + 1, P["wd"])
    rect(im, 1, 1, 5, 5, P["k"]); rect(im, 2, 2, 4, 4, SCREEN)
    rect(im, 8, 2, 12, 2, P["r3"]); rect(im, 7, 3, 8, 5, P["pk"]); rect(im, 12, 3, 13, 5, P["pk"])
    rect(im, 2, 9, 4, 12, METAL); rect(im, 3, 8, 3, 8, P["r3"])
    rect(im, 9, 10, 12, 12, P["r2"]); rect(im, 10, 8, 10, 9, METAL2); rect(im, 11, 8, 11, 9, METAL2)
    return im


def ws_workbench():
    """A workbench with a screwdriver, screws and a little robot arm."""
    im = floor()
    top = Image.new("RGBA", (T, T), (0, 0, 0, 0))
    ws_bench_base(im, top)
    rect(top, 2, 6, 7, 6, P["ro"]); rect(top, 8, 6, 10, 6, METAL)
    for x in (12, 14):
        put(top, x, 6, METAL2)
    rect(top, 3, 2, 4, 7, METAL2); rect(top, 4, 2, 8, 3, METAL2); put(top, 8, 4, P["ye"])
    outline(top)
    return over(im, top)


def ws_gadget_bench():
    """The Gadget Bench: an open laptop showing its ports, on a bench."""
    im = floor()
    top = Image.new("RGBA", (T, T), (0, 0, 0, 0))
    ws_bench_base(im, top)
    rect(top, 3, 1, 12, 6, P["r3"]); rect(top, 4, 2, 11, 5, SCREEN)
    rect(top, 2, 7, 13, 8, METAL); put(top, 2, 7, P["k"]); put(top, 13, 7, P["k"])
    outline(top)
    return over(im, top)


def ws_speaker():
    """A huge loud speaker (blasts music until it is muted)."""
    im = floor()
    top = Image.new("RGBA", (T, T), (0, 0, 0, 0))
    rect(top, 2, 0, 13, 15, P["r3"]); rect(top, 3, 1, 12, 14, hexc("3a3a48"))
    circle(top, 7.5, 4, 2.2, METAL2); circle(top, 7.5, 4, 1, P["k"])
    circle(top, 7.5, 10.5, 3.8, METAL2); circle(top, 7.5, 10.5, 2.2, P["k"]); put(top, 7, 10, METAL)
    outline(top)
    return over(im, top)


def ws_icon_frame(kind):
    """A framed icon on the gallery wall (a folder, a gear or a trash can)."""
    im = bricks()
    rect(im, 2, 2, 13, 13, D["rg"]); rect(im, 3, 3, 12, 12, P["wh"])
    if kind == 0:
        rect(im, 4, 5, 7, 6, P["gd"]); rect(im, 4, 6, 11, 10, P["ye"])
    elif kind == 1:
        circle(im, 7.5, 7.5, 3.5, METAL2); circle(im, 7.5, 7.5, 1.4, P["wh"])
        for (x, y) in [(7, 3), (7, 11), (3, 7), (11, 7)]:
            rect(im, x, y, x + 1, y + 1, METAL2)
    else:
        rect(im, 5, 5, 10, 11, METAL2); rect(im, 4, 4, 11, 4, P["r3"]); rect(im, 7, 3, 8, 3, P["r3"])
        for x in (6, 8):
            rect(im, x, 6, x, 10, P["r3"])
    return im


def ws_plaque(zoomed=False):
    """A brass plaque: the writing is tiny (dots), or zoomed (big letters)."""
    im = bricks()
    rect(im, 1, 3, 14, 12, D["rg"]); rect(im, 2, 4, 13, 11, hexc("f2e2a8"))
    if zoomed:
        rect(im, 3, 5, 4, 10, P["k"]); rect(im, 3, 5, 6, 6, P["k"]); rect(im, 3, 7, 5, 8, P["k"])
        rect(im, 8, 5, 9, 10, P["k"]); rect(im, 8, 9, 12, 10, P["k"])
    else:
        for y in (5, 7, 9):
            for x in range(3, 13, 2):
                put(im, x, y, P["r3"])
    return im


def ws_browser_screen():
    """A big wall screen with a browser: back, forward and reload buttons on top."""
    im = bricks()
    rect(im, 1, 1, 14, 13, P["k"]); rect(im, 2, 2, 13, 4, METAL); rect(im, 2, 5, 13, 12, P["wh"])
    put(im, 3, 3, P["r3"]); put(im, 5, 3, P["r3"]); put(im, 7, 3, P["g2"])
    rect(im, 9, 3, 12, 3, P["wh"])
    rect(im, 3, 7, 10, 7, P["w2"]); rect(im, 3, 9, 12, 9, P["r1"]); rect(im, 3, 11, 8, 11, P["r1"])
    return im


def ws_kiosk(on=False):
    """A helper kiosk: a screen on a stand that can read signs aloud (on: sound waves)."""
    im = floor()
    top = Image.new("RGBA", (T, T), (0, 0, 0, 0))
    rect(top, 6, 9, 9, 15, METAL2); rect(top, 4, 14, 11, 15, P["r3"])
    rect(top, 2, 1, 13, 9, P["r3"]); rect(top, 3, 2, 12, 8, SCREEN if on else hexc("4a5a6a"))
    rect(top, 4, 4, 5, 6, P["r2"]); ImageDraw.Draw(top).polygon([(5, 4), (8, 2), (8, 8), (5, 6)], fill=P["r2"])
    if on:
        for (x, y0, y1) in [(10, 4, 6), (11, 3, 7)]:
            rect(top, x, y0, x, y1, P["wh"])
    outline(top)
    return over(im, top)


def ws_signin_pad():
    """The sign-in terminal: a screen with a person and a password line."""
    im = floor()
    top = Image.new("RGBA", (T, T), (0, 0, 0, 0))
    ws_bench_base(im, top)
    rect(top, 3, 0, 12, 7, P["r3"]); rect(top, 4, 1, 11, 6, SCREEN2)
    circle(top, 7.5, 2.6, 1.2, P["w2"]); rect(top, 6, 4, 9, 4, P["w2"]); rect(top, 5, 5, 10, 5, P["wh"])
    outline(top)
    return over(im, top)


def ws_ai_desk():
    """A writing desk whose screen sparkles with an AI suggestion."""
    im = floor()
    top = Image.new("RGBA", (T, T), (0, 0, 0, 0))
    ws_bench_base(im, top)
    rect(top, 2, 0, 13, 7, P["r3"]); rect(top, 3, 1, 12, 6, P["wh"])
    rect(top, 4, 2, 9, 2, P["r1"]); rect(top, 4, 4, 8, 4, hexc("c8a0e8")); put(top, 11, 3, hexc("8a4ab0")); put(top, 10, 4, hexc("c8a0e8")); put(top, 11, 5, hexc("8a4ab0"))
    outline(top)
    return over(im, top)


def ws_device_table():
    """A table with a tablet, a laptop and a phone side by side."""
    im = floor()
    top = Image.new("RGBA", (T, T), (0, 0, 0, 0))
    ws_bench_base(im, top)
    rect(top, 1, 3, 5, 7, P["k"]); rect(top, 2, 4, 4, 6, SCREEN)
    rect(top, 7, 2, 13, 6, P["r3"]); rect(top, 8, 3, 12, 5, SCREEN2); rect(top, 6, 7, 14, 7, METAL)
    outline(top)
    return over(im, top)


def ws_control_panel(fixed=False):
    """The Glitch Gremlin's control panel: blinking red lights (fixed: all green)."""
    im = floor()
    top = Image.new("RGBA", (T, T), (0, 0, 0, 0))
    rect(top, 0, 2, 15, 13, P["r3"]); rect(top, 1, 3, 14, 12, hexc("3a3a48"))
    r = random.Random(9)
    for y in (4, 7, 10):
        for x in (2, 5, 8, 11):
            c = P["g2"] if fixed else r.choice([P["ro"], P["ye"], P["ro"], hexc("8ff0ff")])
            rect(top, x, y, x + 1, y + 1, c)
    rect(top, 2, 14, 3, 15, P["r3"]); rect(top, 12, 14, 13, 15, P["r3"])
    outline(top)
    return over(im, top)


def ws_cables():
    """Floor with coloured cables running across (walkable)."""
    im = floor()
    for (y, c) in [(5, "e8783a"), (10, "3a64b8")]:
        for x in range(16):
            put(im, x, y + (1 if (x // 4) % 2 else 0), hexc(c))
    return im


def ws_gear_door(open_=False):
    """The Control Room door: a big gear with three cog slots (open: the room's floor)."""
    if open_:
        im = tile(lambda x, y: D["vt"])
        rect(im, 0, 0, 15, 0, D["rg"]); rect(im, 0, 15, 15, 15, D["rg"])
        return im
    im = bricks()
    circle(im, 7.5, 8, 7.2, P["k"]); circle(im, 7.5, 8, 6.2, METAL2); circle(im, 7.5, 8, 4.5, METAL)
    for x in (4, 7, 10):
        circle(im, x + 0.5, 8, 1.2, P["k"])
    return im


def ws_parts_bin():
    """A bin full of spare parts: keys, wheels and wires."""
    r = random.Random(23)
    im = floor()
    top = Image.new("RGBA", (T, T), (0, 0, 0, 0))
    rect(top, 1, 6, 14, 15, hexc("c86a2a")); rect(top, 1, 6, 14, 7, hexc("e0884a"))
    for _ in range(9):
        x, y = r.randint(2, 12), r.randint(2, 6)
        rect(top, x, y, x + 1, y + 1, r.choice([METAL, METAL2, P["ro"], hexc("3a64b8"), P["ye"]]))
    outline(top)
    return over(im, top)


def ws_tool_rack():
    """A pegboard of tools on the wall."""
    im = tile(lambda x, y: hexc("c8a06a") if (x + y) % 4 else hexc("b8905a"))
    rect(im, 2, 2, 3, 10, P["ro"]); rect(im, 2, 11, 3, 13, METAL2)
    rect(im, 6, 2, 7, 12, METAL2); rect(im, 5, 2, 8, 3, METAL2)
    rect(im, 11, 3, 12, 13, P["r3"]); rect(im, 10, 2, 13, 4, METAL)
    rect(im, 0, 15, 15, 15, P["wd"])
    return im


WORKSHOP_EXTRA = [
    ("gadget_shelf", ws_gadget_shelf, True),        # 25
    ("workbench", ws_workbench, True),              # 26
    ("gadget_bench", ws_gadget_bench, True),        # 27
    ("speaker", ws_speaker, True),                  # 28
    ("icon_frame_folder", lambda: ws_icon_frame(0), True),  # 29
    ("icon_frame_gear", lambda: ws_icon_frame(1), True),    # 30
    ("icon_frame_trash", lambda: ws_icon_frame(2), True),   # 31
    ("plaque", ws_plaque, True),                    # 32
    ("plaque_zoomed", lambda: ws_plaque(True), True),  # 33
    ("browser_screen", ws_browser_screen, True),    # 34
    ("kiosk", ws_kiosk, True),                      # 35
    ("kiosk_on", lambda: ws_kiosk(True), True),     # 36
    ("signin_pad", ws_signin_pad, True),            # 37
    ("ai_desk", ws_ai_desk, True),                  # 38
    ("device_table", ws_device_table, True),        # 39
    ("control_panel", ws_control_panel, True),      # 40
    ("control_panel_fixed", lambda: ws_control_panel(True), True),  # 41
    ("cables", ws_cables, False),                   # 42
    ("gear_door", ws_gear_door, True),              # 43
    ("gear_door_open", lambda: ws_gear_door(True), False),  # 44
    ("parts_bin", ws_parts_bin, True),              # 45
    ("tool_rack", ws_tool_rack, True),              # 46
]


def build_workshop():
    """assets/tiles/workshop.png: the dungeon tiles recoloured, then the Gadget Workshop's own pieces."""
    saved = dict(D)
    D.update(WORKSHOP_COLOURS)
    try:
        allt = TILES + WORKSHOP_EXTRA
        cols = 8
        rows = (len(allt) + cols - 1) // cols
        sheet = Image.new("RGBA", (cols * T, rows * T), (0, 0, 0, 0))
        for i, (_, fn, _) in enumerate(allt):
            sheet.paste(fn(), ((i % cols) * T, (i // cols) * T))
    finally:
        D.clear(); D.update(saved)
    path = os.path.join(ROOT, "assets", "tiles", "workshop.png")
    sheet.save(path)
    return path


if __name__ == "__main__":
    for p in [build_tiles(), build_fx(), build_icons(), *build_pictures(), build_foundry(), build_arcade(), build_lighthouse(), build_treehouse(), build_archive(), build_workshop()]:
        print("wrote", os.path.relpath(p, ROOT))
    print("dungeon tiles:", ", ".join(f"{i}={n}" for i, (n, _, _) in enumerate(TILES)))
    print("colliding:", [i for i, (_, _, c) in enumerate(TILES) if c])
    print("fx:", ", ".join(f"{i}={n}" for i, (n, _) in enumerate(FX)))
    print("foundry tiles 25+:", ", ".join(f"{i + 25}={n}" for i, (n, _, _) in enumerate(FOUNDRY_EXTRA)))
    print("arcade tiles 25+:", ", ".join(f"{i + 25}={n}" for i, (n, _, _) in enumerate(ARCADE_EXTRA)))
    print("lighthouse tiles 25+:", ", ".join(f"{i + 25}={n}" for i, (n, _, _) in enumerate(LIGHTHOUSE_EXTRA)))
    print("treehouse tiles 25+:", ", ".join(f"{i + 25}={n}" for i, (n, _, _) in enumerate(TREEHOUSE_EXTRA)))
    print("archive tiles 25+:", ", ".join(f"{i + 25}={n}" for i, (n, _, _) in enumerate(ARCHIVE_EXTRA)))
    print("workshop tiles 25+:", ", ".join(f"{i + 25}={n}" for i, (n, _, _) in enumerate(WORKSHOP_EXTRA)))
