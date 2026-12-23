"""The big birches of Sognsvann with no leaves: a pale trunk and brown twigs, and between them the wood, the hill or the sky
behind them. The small ones on the shores are only a haze of twigs (see sognsvann_painting.py)."""

from itertools import pairwise

import numpy as np
from PIL import Image, ImageDraw

from bare_trees import FINER
from painted_pieces import GREY, grow
from whole_painting import SHEET_TOP, blur

# The column of the trunk, the row of the foot and how high each one is, in pixels of the sheet.
ON_ISLET = [(361, 553, 150), (495, 552, 101)]
ON_SHORE = [(1417, 543, 131), (1456, 541, 144), (1265.5, 550, 86), (1308, 547, 66)]
# The edge of the far hills behind the islet, the row of the water, and the edge in the columns that are clear of trees.
RIDGE = [(318, 444), (362, 447), (402, 461), (464, 468), (522, 471)]
WATER_ROW, CLEAR_RIDGE = 547, 471
# So many columns to the right of each birch on the islet, nothing stands before the hills.
CLEAR = (250, 108)
WHITE, TWIG = np.array([206, 200, 190]), np.array([86, 62, 56])
COLD = np.array([0.96, 1.02, 1.03])
# This much of a pixel must be twig, or the sky shows there.
LEAST_TWIG = 0.4
# How near the leaves in the middle of a crown count: 0 is the wood behind them, 1 the birch.
LEAVES_NEAR = 0.4
# How far away the wood across the lake is, by its row.
WOOD_FAR = [440, 480, 500, 547], [58, 50, 38, 30]


def strip_birches(p, s, big, wood):
    """Gives the bare painting of these trees. big: their pixels. wood: the trees that stand beside them."""
    twigs, trunks = draw_birches(p.shape)
    behind, on_sky = get_behind(p, s, big, wood)
    # In winter the wood beside them turns grey, and this one does not: so it is partly grey here.
    grey = (behind @ GREY)[..., None] * COLD
    behind = behind + (grey - behind) * np.where(s.x < 600, 0.42, 0.3)[..., None]
    bare = behind + (TWIG - behind) * twigs
    bare += (WHITE - bare) * trunks
    drawn = np.maximum(twigs, trunks)[..., 0]
    show_wood_behind(p, s, big & (s.x < 600), drawn)
    p.set(big & on_sky & (drawn < LEAST_TWIG), 'crown')
    # Before the sky a twig has its own color, or it is as pale as the leaves were.
    own = TWIG + (WHITE - TWIG) * (trunks > 0.4)
    bare = np.where(on_sky[..., None], own, bare)
    return np.where(big[..., None], bare, p.rgb)


def show_wood_behind(p, s, crowns, drawn):
    """Between the twigs is the wood across the lake, so mist lies over it there too, and not over the twigs. In summer leaves
    hang there, so the middle of the crown is a bit nearer, with no edge."""
    middle = LEAVES_NEAR * np.clip(1.6 * blur(crowns.astype(float), 7) - 0.6, 0, 1)
    near = np.clip(np.maximum(1.6 * blur(drawn, 1.2), middle), 0, 1)
    far = np.interp(s.y, *WOOD_FAR)
    p.away = np.where(crowns, np.exp(np.log(far) + np.log(p.away / far) * near), p.away)


def draw_birches(shape):
    """How much of each pixel is twig, and how much is white trunk. The boughs of a birch rise, and their tips hang."""
    rows, columns = shape
    twigs, trunks = (Image.new('L', (columns * FINER, rows * FINER)) for _ in range(2))
    twig, trunk = ImageDraw.Draw(twigs), ImageDraw.Draw(trunks)
    random = np.random.default_rng(12)

    def draw_line(draw, points, wide):
        points = [(x * FINER, y * FINER) for x, y in points]
        for i, (start, end) in enumerate(pairwise(points)):
            thick = wide * FINER * (1 - i / len(points))
            draw.line([start, end], fill=255, width=max(2, round(thick)))

    for x, foot, high in ON_ISLET + ON_SHORE:
        foot -= SHEET_TOP
        stem = [
            (x + 0.006 * high * np.sin(9 * up), foot - up * high) for up in np.linspace(0, 1, 9)
        ]
        draw_line(trunk, stem[:7], 0.026 * high)
        draw_line(twig, stem[4:], 0.012 * high)
        for up in np.sort(random.uniform(0.2, 0.96, round(high / 3.2))):
            side = random.choice([-1, 1])
            # The crown is widest a bit under its middle.
            long = 0.3 * high * np.sin(np.pi * min(1, (1.12 - up) / 1.1)) ** 0.8
            long *= random.uniform(0.45, 1.1)
            rise = random.uniform(0.7, 1.9)
            path = [
                (x + side * long * t, foot - up * high - long * (rise * t - 0.8 * rise * t**2.6))
                for t in np.linspace(0, 1, 6)
            ]
            draw_line(twig, path, max(0.4, random.uniform(0.022, 0.036) * long))
            for start in path[1:]:
                hang = random.uniform(0.1, 0.34) * long
                tip = start[0] + side * 0.4 * hang, start[1] + random.uniform(-0.7, 1) * hang
                draw_line(twig, [start, tip], 0.3)
    size = columns, rows
    return [np.asarray(i.resize(size, Image.BOX), float)[..., None] / 255 for i in (twigs, trunks)]


def get_behind(p, s, big, wood):
    """What stands behind the birches, and where it is the sky."""
    behind, seen = p.rgb.copy(), ~big
    for aside in (56, -56, 110, -110, 160):
        found = ~seen & np.roll(wood & ~big, aside, 1)
        behind[found] = np.roll(p.rgb, aside, 1)[found]
        seen |= found
    behind = np.where((seen | ~big)[..., None], behind, grow(behind, seen, 20))
    ridge = s.at(RIDGE)
    share = np.clip((s.y - ridge) / (WATER_ROW - ridge), 0, None)
    rows = np.round(CLEAR_RIDGE + share * (WATER_ROW - CLEAR_RIDGE)).astype(int) - SHEET_TOP
    rows = np.clip(rows, 0, p.shape[0] - 1)
    columns = np.arange(p.shape[1])[None, :]
    for (x, _, high), aside in zip(ON_ISLET, CLEAR, strict=True):
        own = big & (np.abs(s.x - x) < 0.5 * high)
        far = np.minimum(columns + aside, p.shape[1] - 1)
        behind[own] = p.rgb[rows, far][own]
    return behind, big & (s.x < 600) & (s.y < ridge)
