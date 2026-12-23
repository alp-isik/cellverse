"""What the painter of Holmenkollen got wrong, put right before the masks are made (see holmenkollen_painting.py). The slope where the
jumpers land came toward us, in front of the wall of the jump: they would land under the tower that they start from. In life it
falls away behind that wall, so from here nobody sees it. Now the wall goes on from side to side, and under it are the steps of the
bowl and the posts of the wall. Places are pixels of the sheet."""

import numpy as np

from paint_over import copy_over
from painted_pieces import GREY
from whole_painting import SHEET_TOP, blur, clean, make_noise, widen

# The painted slope with its white edges.
SLOPE = [
    *((838, 624), (893, 624), (896, 640), (902, 661), (921, 661), (921, 722)),
    *((904, 744), (790, 751), (790, 744), (806, 712), (818, 686), (828, 662), (837, 636)),
]
# The upper and the lower edge of the wall in the gap, and in the good part of it 74 pixels to the left.
RIM, FOOT = [(836, 635), (892, 635.5)], [(828, 662.5), (902, 660.5)]
AWAY = 74
GOOD_RIM = [(752, 621), (756, 625), (775, 634), (787, 637), (812, 637), (840, 634.5)]
GOOD_FOOT = [(767, 671), (777, 672.5), (800, 671), (815, 668), (831, 662)]
# The steps: the column where they are level, how much they bend, a light one that the painter made, and the next one.
LEVEL, BEND, LIGHT_STEP, STEP = 890, 0.0009, (795, 732.5), 6.7
GOOD_STEPS = (745, 696, 794, 742)
# The posts under the wall, once more in the middle: from the left ones.
POSTS = [(862, 661, 870, 708, 798, 669), (862, 706, 870, 726, 798, 692)]


def repair(p):
    y, x = np.mgrid[SHEET_TOP : SHEET_TOP + p.shape[0], : p.shape[1]]
    old = p.rgb.copy()
    r, g, b = (old[..., i] for i in range(3))
    trees = widen(clean((g > r + 8) & (g > b + 6), 3), 1) & (y > 690)
    gap = p.on_sheet(*SLOPE) & ~trees
    rgb = old.copy()
    over = gap & (y < 635)
    rgb[over] = np.roll(old, 55, 1)[over]
    steps = gap & (y >= 655)
    rgb[steps] = draw_steps(old, x, y)[steps]
    copy = rgb.copy()
    copy_over(copy, POSTS)
    rgb[steps] = copy[steps]
    # The wall: each column of it is a good one, made as high as it is here.
    rim, foot = (np.interp(x, *zip(*line, strict=True)) for line in (RIM, FOOT))
    good_rim, good_foot = (
        np.interp(x - AWAY, *zip(*line, strict=True)) for line in (GOOD_RIM, GOOD_FOOT)
    )
    down = (y - rim + 1.5) / (foot - rim + 1.5)
    wall = gap & (down >= 0) & (down <= 1)
    rows = np.round(good_rim - 1.5 + down * (good_foot - good_rim + 1.5)).astype(int) - SHEET_TOP
    rgb[wall] = old[np.clip(rows, 0, p.shape[0] - 1), np.clip(x - AWAY, 0, None)][wall]
    return rgb


def draw_steps(rgb, x, y):
    left, top, right, bottom = GOOD_STEPS
    good = rgb[top - SHEET_TOP : bottom - SHEET_TOP, left:right].reshape(-1, 3)
    good = good[np.argsort(good @ GREY)]
    dark, middle, light = (good[int(len(good) * part)] for part in (0.12, 0.5, 0.88))
    bend = BEND * ((x - LEVEL) ** 2 - (LIGHT_STEP[0] - LEVEL) ** 2)
    step = (y - LIGHT_STEP[1] - bend + STEP * 0.3) / STEP
    across = step % 1
    colors = np.where((across < 0.55)[..., None], light, middle)
    colors = np.where((across > 0.82)[..., None], dark, colors)
    colors = np.stack([blur(colors[..., i], 0.8) for i in range(3)], -1)
    # The joints between the stones, and the shade under the wall.
    joint = (x + 37 * np.floor(step)) % 23 < 1
    rough = 1 + 0.16 * (make_noise(x.shape, 9, 1.5, 23) - 0.5) - 0.09 * joint
    shade = np.interp(y, [662, 682], [0.55, 1])
    return colors * (rough * shade)[..., None]
