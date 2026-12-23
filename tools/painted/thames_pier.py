"""Westminster Pier, drawn by code, because no painting shows it: a long low steel pier that floats on the river, with a flat
roof, glass under it and a bridge up to the river wall (see thames_painting.py)."""

import numpy as np

# On flat green, like the painted sheets. So many pixels are 1 unit, and a meter is 1.16 units there.
UNIT = 5
WIDTH, HEIGHT = 590, 64
BOX = (0, 0, WIDTH, HEIGHT)
STEEL, DARK, EDGE = (84, 94, 102), (40, 46, 54), (158, 168, 174)
GLASS, FRAME, RED = (44, 62, 84), (118, 128, 134), (150, 52, 46)


def make_sheet(_):
    sheet = np.zeros((HEIGHT, WIDTH, 3), np.uint8)
    sheet[:] = 0, 255, 0

    def draw(left, top, right, bottom, color):
        sheet[HEIGHT - top : HEIGHT - bottom, left:right] = color

    # The hull, with a light rail along its deck.
    draw(0, 9, WIDTH, 0, DARK)
    draw(0, 10, WIDTH, 8, EDGE)
    draw(0, 3, WIDTH, 0, (30, 34, 40))
    # The rooms and the roof, and an open deck at both ends.
    for left, right in ((70, 330), (350, 545)):
        draw(left, 25, right, 10, STEEL)
        draw(left + 3, 22, right - 3, 12, GLASS)
        for x in range(left + 3, right - 3, 13):
            draw(x, 22, x + 2, 12, FRAME)
        draw(left - 5, 28, right + 5, 25, DARK)
        draw(left - 5, 30, right + 5, 27, EDGE)
    for x in (*range(4, 66, 12), *range(552, WIDTH, 12)):
        draw(x, 17, x + 2, 10, FRAME)
    draw(0, 17, 66, 16, FRAME)
    draw(550, 17, WIDTH, 16, FRAME)
    draw(335, 20, 345, 10, RED)
    # Its lamps stand on the deck at one end, and on the roof (PIER_LAMPS in src/painted/views/thames/river.js).
    for x, foot in ((34, 10), (164, 30), (294, 30), (414, 30), (544, 30)):
        draw(x, 34, x + 3, foot, FRAME)
    # The bridge to the wall lies behind it all: 2 rails with bars between them.
    for x in range(10, 150):
        low = 20 + round((150 - x) * 0.2)
        for y in range(low, low + 14):
            is_bar = y - low < 2 or y - low > 12 or x % 12 < 2
            is_free = tuple(sheet[HEIGHT - 1 - y, x]) == (0, 255, 0)
            if is_bar and is_free:
                sheet[HEIGHT - 1 - y, x] = FRAME
    return sheet
