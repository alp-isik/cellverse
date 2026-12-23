"""What the painter of Primrose Hill got wrong, put right before the masks are made (see primrose_painting.py). The far path was
there only at its 2 ends, so 2 lamps stood alone in the grass, and the wide path stopped before the wood. One lamp stood 6 m from
its path, and 2 trees threw their shadow to the other side than the hawthorn. Places are pixels of the sheet."""

import numpy as np

from paint_over import box, copy_over
from painted_pieces import GREY
from whole_painting import SHEET_TOP, blur, make_noise

# The middle of each thin path that the painter lost, from end to end: (column, row, how thick). The far one goes from the bushes
# past 2 lamps to the right edge, and the wide path goes on to the bushes and into the wood.
LOST_PATHS = [
    [
        *((478, 599.2, 1.6), (552, 600.6, 1.7), (700, 602.6, 1.9), (873, 605.8, 2)),
        *((1100, 608.6, 2), (1257, 610.8, 2), (1390, 613.4, 2)),
    ],
    [(462, 551.2, 1.3), (520, 551.8, 1.4), (550, 552.6, 1.8)],
    [(578, 546, 2.2), (610, 543.4, 1.5), (650, 540.4, 1.3), (690, 535, 1.2)],
]
# The path is as light as the ones of the painter there.
PATH_COLOR = np.array([220, 186, 116])
# The shadows: grass from the rows below goes over them, and the pole there goes on with it.
SHADOWS = [
    *((1134, 554, 1241, 558, 1134, 567), (1134, 558, 1235, 562, 1134, 571)),
    *((1134, 562, 1247, 567, 1134, 575), (1268, 578, 1306, 582, 1184, 578)),
    *((1268, 582, 1300, 588, 1184, 582), (1134, 588, 1300, 606, 1134, 607)),
]
FADE = 16
# The shade that stays under the crown of the second tree: its middle and how wide and high.
SHADE = 1362, 597, 74, 9
# The lamp that stands too near to us: its box, its middle and its foot, and how far up its place at the path is.
LAMP, LAMP_UP = (624, 582, 643, 658), 19
# The grass and the path that go where it stood.
GRASS = [(624, 583, 643, 604, 568, 583), (606, 604, 643, 658, 645, 604)]


def repair(rgb):
    """Gives the painting, and where the new paths lie."""
    rgb = rgb.copy()
    painted = rgb.copy()
    copy_over(rgb, SHADOWS)
    fade_in(rgb, painted)
    y, x = np.mgrid[SHEET_TOP : SHEET_TOP + rgb.shape[0], : rgb.shape[1]]
    middle, row, wide, high = SHADE
    # Its edge is torn into rows, like all shade on this grass.
    torn = 0.3 * (make_noise(x.shape, 40, 1.5, 61) - 0.5)
    shade = np.hypot((x - middle) / wide, (y - row) / high) + torn < 1
    shade &= (x > 1280) & (x < 1300)
    rgb[shade] = painted[shade]
    move_lamp(rgb)
    ways = np.zeros(x.shape)
    for path in LOST_PATHS:
        columns, rows, thick = zip(*path, strict=True)
        across = np.abs(y - np.interp(x, columns, rows)) - np.interp(x, columns, thick) / 2
        own = np.clip(0.5 - across, 0, 1) * (x >= columns[0]) * (x <= columns[-1])
        ways = np.maximum(ways, own)
    light = rgb @ GREY / 255
    # Posts and trunks stand before it, and in the shade it is darker. Grass hangs over it here and there.
    ways *= (light > 0.28) & (make_noise(x.shape, 9, 2, 62) > 0.12)
    around = np.clip(blur(light, 4) / 0.5, 0.5, 1.05)
    rgb += (PATH_COLOR * around[..., None] - rgb) * (0.85 * ways)[..., None]
    return rgb, ways > 0.4


def fade_in(rgb, painted):
    """The new grass begins softly at its left side."""
    for left, top, right, bottom, *_ in SHADOWS:
        here = box(left, top, right, bottom)
        share = np.clip(np.arange(right - left) / FADE, 0, 1)[None, :, None]
        rgb[here] = painted[here] + (rgb[here] - painted[here]) * share


def move_lamp(rgb):
    left, top, right, bottom = LAMP
    here = rgb[box(*LAMP)].copy()
    light = here @ GREY / 255
    aside = np.abs(np.arange(left, right) - (left + right - 1) / 2)
    down = np.arange(bottom - top)[:, None]
    grass = (here[..., 1] > here[..., 0] + 8) & (here[..., 1] > here[..., 2] + 20)
    # The dark iron, the panes of the head, and the light side of the foot.
    lamp = (light < 0.27) | (down > 7) & (down < 19) & (aside < 4.6)
    lamp |= (down > 56) & (aside < 5) & ~grass
    copy_over(rgb, GRASS)
    there = box(left, top - LAMP_UP, right, bottom - LAMP_UP)
    rgb[there] = np.where(lamp[..., None], here, rgb[there])
