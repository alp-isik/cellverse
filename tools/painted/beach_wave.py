"""The big wave of the beach. It is painted in 6 moments, and this file makes the pictures between them, so that it
stands up and falls without a jump (see between.py)."""

import numpy as np

from between import make_between

SHEET = 'beach-wave-2.png'
# 2 columns and 3 rows. The left border of a cell cuts the wave, as the left edge of the picture does. The foot of the
# wave lies on the same row of each cell.
WIDTH, HEIGHT = 768, 340
CELLS = [(x, top) for top in (0, 330, 652) for x in (0, WIDTH)]
# The same places of the wave in each moment, on the sheet: the crest at the left border, its highest place, the tip of
# the lip, 4 places down the inner face, the end of the low roll, 3 places along the foot, the top of the white water.
POINTS = [
    [
        *(
            (0, 225),
            (90, 233),
            (180, 250),
            (187, 256),
            (200, 263),
            (300, 285),
            (430, 293),
            (640, 304),
        ),
        *((0, 326), (250, 324), (500, 318), (470, 295)),
    ],
    [
        *((768, 160), (868, 150), (936, 162), (940, 172), (958, 197), (1068, 262), (1198, 285)),
        *((1408, 300), (768, 326), (1018, 324), (1268, 319), (1238, 291)),
    ],
    [
        *(
            (0, 432),
            (180, 397),
            (358, 500),
            (290, 468),
            (232, 515),
            (300, 583),
            (430, 608),
            (630, 630),
        ),
        *((0, 655), (250, 653), (480, 648), (470, 613)),
    ],
    [
        *((768, 420), (950, 385), (1193, 545), (1110, 500), (1072, 545), (1100, 585), (1230, 625)),
        *((1430, 629), (768, 655), (1018, 655), (1268, 646), (1208, 565)),
    ],
    [
        *(
            (0, 775),
            (130, 768),
            (262, 850),
            (195, 832),
            (165, 850),
            (120, 905),
            (430, 940),
            (660, 944),
        ),
        *((0, 976), (250, 972), (500, 965), (370, 852)),
    ],
    [
        *((768, 900), (878, 893), (990, 915), (960, 918), (930, 925), (888, 935), (1198, 942)),
        *((1390, 950), (768, 977), (1018, 973), (1268, 962), (1060, 912)),
    ],
]
# So many steps lie between 2 painted moments.
STEPS = 4
COUNT = 5 * STEPS + 1
NAMES = [f'wave{i + 1}' for i in range(COUNT)]
SPRITES = {
    name: ('wave', (0, i * HEIGHT, WIDTH, (i + 1) * HEIGHT), 2.4) for i, name in enumerate(NAMES)
}


def clear_foot(rgb):
    """Between the last streaks of water at the foot, the green of the sheet is darker."""
    r, g, b = (rgb[..., i].astype(int) for i in range(3))
    is_sheet = (r < 80) & (g > 96) & (g - b > 58)
    is_sheet[: HEIGHT - 52] = False
    # The row above this one reaches into the cell.
    is_sheet[:12] = True
    return np.where(is_sheet[..., None], [0, 255, 0], rgb).astype(np.uint8)


def make_sheet(rgb):
    """All moments of the wave, one under the other."""
    cells = [clear_foot(rgb[top : top + HEIGHT, x : x + WIDTH]) for x, top in CELLS]
    points = [np.array(own) - cell for own, cell in zip(POINTS, CELLS, strict=True)]
    # The corners of a cell stay where they are, or a bend would run away there.
    corners = np.array([(0, -60), (WIDTH, 60), (WIDTH, HEIGHT), (0, HEIGHT + 60)])
    points = [np.concatenate([own, corners]) for own in points]
    pictures = []
    for i in range(COUNT):
        first, step = divmod(i, STEPS)
        if step == 0:
            pictures.append(cells[first])
            continue
        pictures.append(
            make_between(
                cells[first], cells[first + 1], points[first], points[first + 1], step / STEPS, i
            )
        )
    return np.concatenate(pictures)
