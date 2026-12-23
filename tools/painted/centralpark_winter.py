"""The Pond in Central Park in winter: the bare trees and bushes, and what stands behind them, drawn by code (see
centralpark_painting.py)."""

from itertools import pairwise

import numpy as np
from PIL import Image, ImageDraw

from bare_trees import BARK, FINER, draw_bare_trees
from city_masks import SKY, frost_trees, get_layers, is_sky
from city_windows import HOME, light_behind
from whole_painting import SHEET_TOP, SNOW_START, blur, make_noise, widen

# As far away as leavesAway of the view: else fog shows where a crown has the sky behind it, and where a house.
TREES_AWAY = 4.6
# The trees of the park: the column of the trunk, the row of its foot and the row of its top.
TREES = [
    *(
        (26, 634, 500),
        (62, 640, 474),
        (110, 642, 492),
        (154, 646, 468),
        (206, 652, 500),
        (262, 660, 492),
    ),
    *(
        (312, 668, 498),
        (356, 676, 488),
        (398, 690, 512),
        (438, 696, 516),
        (486, 698, 470),
        (545, 698, 466),
    ),
    *(
        (600, 700, 468),
        (646, 700, 500),
        (700, 702, 506),
        (742, 702, 528),
        (800, 704, 552),
        (836, 704, 556),
    ),
    *(
        (876, 706, 584),
        (914, 708, 588),
        (950, 712, 576),
        (1000, 716, 568),
        (1046, 718, 570),
        (1090, 722, 562),
    ),
    *((1126, 720, 590), (1160, 722, 556), (1184, 720, 562), (1222, 722, 546), (1262, 722, 544)),
]
# The bush with its foot on this row stands right behind another one.
HIDDEN_BUSH = 752
# The rows of the park wall and of the ground before it.
WALL = 672, 693
HAZE = np.array([184, 186, 194])
# Each tower behind the trees: its columns, and how high a floor is at both of them. It goes on down as it is over the trees.
FLOORS = [
    *((0, 172, 22.2, 19.6), (172, 206, 13.8, 13.8), (206, 226, 9.6, 9.6), (226, 354, 12.5, 12.5)),
    *((386, 471, 5.7, 5.7), (566, 586, 8, 8), (586, 670, 10.8, 10.8), (670, 744, 8, 8)),
    *((744, 756, 12, 12), (756, 772, 7.1, 7.1), (772, 863, 10.8, 10.8), (863, 897, 7.8, 7.8)),
    *((897, 930, 8, 8), (930, 1232, 15, 18), (1232, 1272, 17.8, 15), (1272, 1302, 11.9, 11.9)),
    (1302, 1376, 15.1, 15.1),
]
# The houses that only the trees hide: the columns, the row of the roof, the stone, and how far away.
LOW_HOUSES = [
    (353, 388, 596, (171, 128, 96), 15),
    (470, 567, 624, (226, 218, 200), 14),
]


def fill(p, behind, own, color, away, late, light=0):
    """light: the sort of a window (see city_windows.py)."""
    parts = [
        np.broadcast_to(color, (*p.shape, 3)),
        *np.broadcast_arrays(away, late, light, p.light)[:3],
    ]
    behind[own] = np.dstack(parts)[own]


def go_on_down(behind, hidden):
    """Each tower goes on down behind the trees, floor by floor."""
    for left, right, first, last in FLOORS:
        for x in range(left, right):
            column = hidden[:, x]
            if not column.any():
                continue
            seen = np.argmax(column) - 2
            rows = np.arange(seen, WALL[1] - SHEET_TOP)
            step = np.interp(x, (left, right), (first, last))
            from_ = rows - np.round(np.ceil((rows - seen + 1) / step) * step).astype(int)
            own = column[rows] | (rows < seen + 3)
            behind[rows[own], x] = behind[from_[own], x]
            # The haze between the trees makes it a bit paler, so a dark wall is not as brown as a twig.
            haze = np.interp(rows - seen, (0, 8), (0.18, 0.42))[own, None]
            haze[is_sky(behind[rows[own], x, :3], 60)] = 0
            behind[rows[own], x, :3] += haze * (HAZE - behind[rows[own], x, :3])


def draw_low_house(p, s, behind, hidden, house):
    left, right, roof, stone, away = house
    own = hidden & s.box(left, roof, right, WALL[1])
    late = SNOW_START['built'] + 2
    fill(p, behind, own, np.array(stone) * 0.98, away, late)
    fill(p, behind, own & (s.y < roof + 5), np.array(stone) * 0.8, away, 0.2)
    window = ((s.x - left) % 11 > 6) & ((s.y - roof) % 16 > 8)
    fill(p, behind, own & window & (s.y > roof + 6), (62, 64, 74), away, late, HOME)


# The dark offices left of the hotel.
SLAB = 1412, 372, 1455, WALL[1]


def find_hotel(s):
    """The hotel behind the cypress. It gets narrower at its top, as the tree does."""
    return (
        s.box(1454, 210, 1537, WALL[1]) | s.box(1480, 140, 1537, 211) | s.box(1512, 70, 1537, 141)
    )


def draw_houses_at_the_right(p, s, behind, hidden):
    """What the cypress hides: a brown hotel with strong ribs, a dark slab of offices, and cream houses with flats."""
    late = SNOW_START['built'] + 2
    own = hidden & find_hotel(s)
    rib = (s.x - 1454) % 14 < 6
    stone = np.where(rib[..., None], (150, 132, 116), (116, 101, 92))
    fill(p, behind, own, stone, 12, late)
    fill(p, behind, own & ((s.x - 1454) % 14 > 8) & (s.y % 13 > 4), (48, 48, 58), 12, late, HOME)
    ledge = find_hotel(s) & ~np.roll(find_hotel(s), 5, 0) & (s.y > 100)
    fill(p, behind, hidden & ledge, (176, 158, 140), 12, 0.2)
    own = hidden & s.box(*SLAB)
    band = s.y % 9 < 3
    fill(p, behind, own, np.where(band[..., None], (60, 74, 74), (32, 42, 46)), 14, late)
    own = hidden & s.box(1374, 447, 1455, WALL[1])
    fill(p, behind, own, (222, 202, 172), 13, late)
    fill(p, behind, own & (s.y < 451), (240, 226, 200), 13, 0.2)
    window = ((s.x - 1390) % 15 > 6) & ((s.y - 474.5) % 15.1 < 8)
    fill(p, behind, own & window, (64, 64, 72), 13, late, HOME)
    haze = np.interp(s.y, (447, 500), (0, 0.35))[..., None] * (hidden & (s.x > 1374))[..., None]
    behind[..., :3] += haze * (HAZE - behind[..., :3])


def paint_behind(p, s, hidden, bushes, rock):
    """The picture with no leaves: the towers down to the park wall, the rock behind the bushes, and dull winter grass."""
    behind = get_layers(p)
    trees = hidden & (s.y < WALL[1]) & ~bushes
    fill(p, behind, trees, SKY, 60, 2)
    go_on_down(behind, trees & (s.y > 440) & (s.x < 1400))
    for house in LOW_HOUSES:
        draw_low_house(p, s, behind, trees, house)
    draw_houses_at_the_right(p, s, behind, trees)
    stones = (s.x % 17 < 1.4) | (s.y % 8 < 1.4)
    wall = np.where(stones[..., None], (72, 66, 62), (104, 97, 90))
    own_wall = trees & (s.y > WALL[0])
    fill(p, behind, own_wall, wall, 8.5, SNOW_START['built'] + 2)
    fill(p, behind, own_wall & (s.y < WALL[0] + 4), (142, 134, 124), 8.5, 0.2)
    lay_ground(p, s, behind, hidden & (s.y >= WALL[1]) & ~rock)
    lay_ground(p, s, behind, bushes & ~rock)
    on_rock = hidden & rock
    # The rock goes on behind the bushes: its upper part once more, turned over.
    row = 662 - SHEET_TOP + np.abs((s.y - 662).astype(int) % 52 - 26)
    column = np.abs(s.x.astype(int) % 400 - 200)
    behind[on_rock, :3] = p.rgb[row.astype(int), column][on_rock]
    behind[on_rock, 3] = 3.4
    behind[on_rock, 4] = SNOW_START['rock']
    return behind


def lay_ground(p, s, behind, own):
    blades = 0.6 * make_noise(p.shape, 1.5, 4, 31) + 0.4 * make_noise(p.shape, 23, 4, 32)
    grass = np.array([128, 116, 76]) * (0.6 + 0.66 * blades)[..., None]
    away = np.clip(100.8 / np.maximum(1, (s.y - 700) / 2.4), 0.9, 6.2)
    # At the water the ground is wet and dark, with a ragged edge.
    wet = widen(p.has('water'), 3) | (widen(p.has('water'), 7) & (blades > 0.5))
    fill(p, behind, own, np.where(wet[..., None], 0.55 * grass, grass), away, SNOW_START['grass'])


def start_drawing(shape):
    """An empty picture, and a pen for it that takes places on the sheet."""
    rows, columns = shape
    image = Image.new('L', (columns * FINER, rows * FINER), 255)
    draw = ImageDraw.Draw(image)

    def line(points, tone, wide):
        points = [(x * FINER, (y - SHEET_TOP) * FINER) for x, y in points]
        draw.line(points, fill=round(tone), width=max(1, round(wide * FINER)), joint='curve')

    return image, line


def finish_drawing(image, shape):
    return np.asarray(image.resize(shape[::-1], Image.BOX), float)[..., None] / 255


def middle(y):
    """The column of the trunk of the cypress at this row."""
    return np.interp(y, [60, 350, 480, 580, 700], [1508, 1504, 1494, 1490, 1489])


# The roots of the cypress: how far to the side each one ends, and the row where it goes into the ground.
ROOTS = [(-33, 713), (-20, 720), (-5, 723), (11, 721), (29, 714)]


def draw_foot(s, shape):
    """The foot of the cypress: the trunk gets wider and splits into short roots, and grass stands before their ends. Gives the
    same as draw_bare_trees, and how light the bark is: the folds between the roots are dark."""
    image, line = start_drawing(shape)
    folds, fold = start_drawing(shape)
    for y in range(640, 704):
        line([(middle(y), y), (middle(y), y + 1)], 0, np.interp(y, [640, 688, 704], [23.5, 27, 38]))
    way = np.linspace(0, 1, 9)
    for reach, foot in ROOTS:
        rows = 684 + (foot - 684) * way
        points = [
            (middle(700) + reach * (0.18 + 0.82 * t**1.5), y)
            for t, y in zip(way, rows, strict=True)
        ]
        for a, b, t in zip(points[:-1], points[1:], way, strict=False):
            line([a, b], 0, 13 - 7 * t)
    for (one, _), (other, _) in pairwise(ROOTS):
        side = (one + other) / 2
        points = [(middle(700) + side * (0.42 + 0.5 * t**1.8), 662 + 60 * t) for t in way]
        for a, b, t in zip(points[:-1], points[1:], way, strict=False):
            fold([a, b], 235 - 150 * t, 1 + 4 * t)
    twigs = finish_drawing(image, shape)[..., 0]
    grass = 0.7 * make_noise(shape, 1.6, 6, 41) + 0.3 * make_noise(shape, 6, 5, 42)
    twigs = np.where(grass > np.interp(s.y, [704, 722], [0.86, 0.3]), 1, twigs)
    return twigs[..., None], blur(finish_drawing(folds, shape)[..., 0], 1.2)


def draw_cypress(shape):
    """A bald cypress in winter: a straight trunk that goes on over the picture, and thin level branches with short twigs. Gives the
    same as draw_bare_trees."""
    image, line = start_drawing(shape)
    random = np.random.default_rng(12)
    for i, y in enumerate(np.arange(66, 676, 9.5)):
        side = -1 if i % 2 else 1
        long = np.interp(y, [60, 200, 400, 640], [38, 66, 104, 168]) * random.uniform(0.62, 1.08)
        start = middle(y)
        # A branch rises a bit, bends over and hangs at its end.
        way = np.linspace(0, 1, 8)
        rise = random.uniform(4, 12)
        points = [
            (start + side * long * t, y - rise * np.sin(np.pi * 0.9 * t) + 14 * t * t) for t in way
        ]
        wide = np.interp(y, [60, 640], [1, 2.6])
        for a, b, t in zip(points[:-1], points[1:], way, strict=False):
            line([a, b], 14, wide * (1 - 0.75 * t))
        for t in np.linspace(0.18, 1, round(long / 5)):
            x, at = (np.interp(t, way, [point[axis] for point in points]) for axis in (0, 1))
            for up in (-1, 1):
                size = random.uniform(5, 13) * (1.15 - 0.5 * t)
                end = x + side * size * 0.8, at + (0.35 if up > 0 else -0.45) * size
                line([(x, at), end], 40, 0.42)
                line([end, (end[0] + side * 3, end[1] + 3)], 60, 0.3)
    for y in range(60, 684, 4):
        wide = np.interp(y, [60, 200, 480, 690], [4, 7, 15, 26])
        line([(middle(y), y), (middle(y + 5), y + 5)], 0, wide)
    return finish_drawing(image, shape)


def clear_twigs(twigs):
    """Each twig of a low bush is clear, or the bush is only a brown cloud."""
    return np.clip((twigs - 0.3) / 0.45, 0, 1)


def draw_bushes(shape, bushes):
    """Bare bushes: some thin stems from one foot, each one a small tree."""
    stems = []
    for foot, outline in bushes:
        if foot == HIDDEN_BUSH:
            continue
        columns, tops = [x for x, _ in outline], [y for _, y in outline]
        left, right, top = min(columns), max(columns), min(tops)
        for share in (0.2, 0.38, 0.5, 0.64, 0.82):
            high = (foot - top) * (1.02 - 0.9 * (share - 0.5) ** 2)
            stems.append((left + share * (right - left), foot - 4 - SHEET_TOP, high))
    twigs = draw_bare_trees(shape, stems, seed=3, finest=0.22, wide=0.08, uneven=0.3)
    return clear_twigs(twigs)


def draw_winter(p, s, crowns, cypress, trunk, bushes, shrub, lawn, shapes, rock):
    # Where the sky shows between the leaves of the cypress, the hotel stands.
    holes = p.has('sky') & (find_hotel(s) | s.box(*SLAB))
    cypress = cypress | holes
    leaves = crowns | cypress | bushes | shrub
    kept = p.has('water', 'window', 'needle', 'bark') | (
        p.has('built') & s.box(570, 690, 1020, 760)
    )
    hidden = (widen(leaves, 2) & ~kept & ~is_sky(p.rgb, 12)) | holes | lawn
    layers = paint_behind(p, s, hidden, (widen(bushes | shrub, 2) & hidden & ~crowns) | lawn, rock)
    behind, away, start, lights = layers[..., :3], *np.moveaxis(layers[..., 3:], 2, 0)
    # The rim of a crown has some green in it. It goes with the leaves.
    rim = (hidden & ~leaves & ~lawn & (s.y < WALL[1]) & ~widen(bushes | shrub, 3)) | holes
    p.rgb = np.where(rim[..., None] & ~is_sky(behind, 12)[..., None], behind, p.rgb)
    trees = [(x, foot - SHEET_TOP, 1.1 * (foot - top)) for x, foot, top in TREES]
    twigs = draw_bare_trees(p.shape, trees, finest=0.24, wide=0.09, uneven=0.12)
    foot, folds = draw_foot(s, p.shape)
    twigs = np.where(
        (cypress | shrub | trunk)[..., None], np.minimum(draw_cypress(p.shape), foot), twigs
    )
    # Low bushes grow over their feet, also under the cypress.
    low = [(x, foot - SHEET_TOP, high) for x, foot, high in LOW_SHRUBS]
    low = draw_bare_trees(p.shape, low, seed=6, finest=0.22, wide=0.08, uneven=0.3)
    twigs = np.where((cypress | shrub)[..., None], np.minimum(twigs, clear_twigs(low)), twigs)
    twigs = np.where((bushes | lawn)[..., None], draw_bushes(p.shape, shapes), twigs)
    # A tower far away is nearly as brown as a twig. One hides the other, and they do not mix.
    far = (away > 10) & (away < 60)
    twigs[far] = np.where(twigs[far] < 0.62, 0, 1)
    over_sky = leaves & is_sky(behind, 12)
    # Under the snow only the thick twigs of a low bush stay dark.
    clear = twigs[..., 0] > np.where(s.y > WALL[1], 0.4, 0.8)
    p.set(over_sky & clear, 'crown')
    before_land = leaves & ~over_sky
    p.set(before_land, 'near_leaf')
    # A bough stands before what the leaves hid.
    is_twig = (twigs[..., 0] < 0.5) & (s.y < WALL[1])
    p.away[before_land] = np.where(is_twig, TREES_AWAY, away)[before_land]
    p.boughs = before_land & is_twig
    streaks = 0.75 + 0.5 * make_noise(p.shape, 1.8, 26, 33)
    red_bark = np.array([98, 72, 58]) * (streaks * folds)[..., None]
    # The low bushes there have the brown of all others.
    own = cypress | trunk | (shrub & (foot[..., 0] < 0.5))
    bark = np.where(own[..., None], red_bark, BARK)
    bare = behind * twigs + bark * (1 - twigs)
    bare = np.where(over_sky[..., None], bark + 40 * twigs, bare)
    p.bare = np.where((leaves | lawn | trunk)[..., None], bare, p.rgb)
    frost_trees(p, leaves, 1, p.bare)
    between = before_land & clear
    p.snow_late[between] = (start - SNOW_START['near_leaf'])[between]
    light_behind(p, lights, between)


# The low bushes on the shore under the cypress.
LOW_SHRUBS = [
    *((1276, 768, 34), (1300, 782, 44), (1326, 792, 52), (1352, 800, 60), (1384, 806, 72)),
    *((1412, 806, 78), (1440, 800, 84), (1466, 798, 76), (1520, 798, 88), (1262, 750, 26)),
]
