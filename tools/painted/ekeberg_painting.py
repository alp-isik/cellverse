"""Oslo from the slope of Ekeberg: what each part of the painting is, and where its sprites lie (see make-whole.py). The
bare painting is the same place in January, with no leaves."""

import numpy as np

from city_masks import (
    Sheet,
    find_water,
    find_windows,
    fix_bare,
    frost_trees,
    is_sky,
    keep_snow_off,
    set_falling,
)
from city_windows import (
    ALWAYS,
    DARK,
    HALL,
    HOME,
    OFFICE,
    light_up,
    name_shapes,
    set_dots,
    set_holes,
    set_walls,
)
from ekeberg_repairs import repair
from ekeberg_windows import QUAY_LAMPS, STAIR_FLOOR, STAIRS, WALLS
from far_lamps import set_far_lamps
from oslo_pieces import GREEN_SPRITES, MIDDLES, pick
from painted_pieces import GREY
from whole_painting import SHEET_TOP, clean, narrow, widen

PAINTING = 'ekeberg.png'
BARE = 'ekeberg-bare.png'
# The fjord is one level floor, 62 m under us: 1 bottom is 181 m.
HORIZON = 125.8
PARTS = {}
SPRITES = pick('islandBoatLeft', 'islandBoatRight', 'sail', 'oldSail', 'motorboat')
__all__ = [
    'BARE',
    'GREEN_SPRITES',
    'HORIZON',
    'MIDDLES',
    'PAINTING',
    'PARTS',
    'SPRITES',
    'fix_bare',
]

# Shapes on the sheet, as a picture viewer shows them. The big pine.
PINE = [
    *((1536, 392), (1500, 398), (1470, 418), (1425, 436), (1392, 462), (1396, 480), (1378, 498)),
    *((1384, 522), (1338, 540), (1312, 560), (1300, 590), (1308, 604), (1346, 616), (1330, 628)),
    *((1286, 658), (1294, 676), (1306, 692), (1334, 712), (1398, 722), (1370, 742), (1356, 772)),
    *((1366, 792), (1440, 796), (1410, 850), (1330, 868), (1330, 886), (1424, 868), (1418, 944)),
    (1536, 944),
]
# The wooded hills end here, over the city.
HILL_FOOT = [(0, 384), (300, 388), (900, 400), (1536, 408)]
# The upper edge of the trees on the slope.
SLOPE = [
    *((0, 694), (100, 722), (165, 742), (240, 748), (450, 728), (640, 716), (800, 704)),
    *((1000, 698), (1100, 686), (1180, 664), (1260, 640), (1310, 606), (1536, 600)),
]
# The level ground behind the front basin: the road, the grass and the quays.
GROUND = [
    *((0, 634), (150, 626), (320, 610), (460, 598), (583, 586), (690, 575), (862, 562), (862, 548)),
    *((1000, 545), (1180, 516), (1410, 526), (1410, 640), (1200, 690), (640, 740), (0, 770)),
]
# The water: the bay in front of Sørenga, the one behind it, and the basin of Bispevika.
WATER = [
    [
        *((0, 655), (100, 654), (205, 649), (300, 640), (400, 631), (540, 616), (640, 605)),
        *((740, 594), (860, 583), (905, 584), (960, 590), (996, 596), (980, 606), (920, 625)),
        *(
            (840, 643),
            (700, 670),
            (560, 692),
            (400, 720),
            (300, 738),
            (196, 752),
            (150, 762),
            (0, 762),
        ),
    ],
    [(0, 461), (430, 461), (372, 478), (372, 486), (540, 489), (566, 489), (566, 496), (0, 500)],
    [
        *((861, 506), (900, 508), (960, 510), (1000, 513), (1060, 517), (1110, 522), (1182, 528)),
        *((1182, 540), (1120, 553), (1035, 556), (980, 555), (900, 552), (861, 551)),
    ],
]
# The trees that stand before it.
TREES = [
    *((0, 690, 230, 770), (862, 522, 906, 562), (987, 525, 1031, 566), (1036, 512, 1108, 572)),
    *((1111, 510, 1172, 562), (1172, 505, 1200, 545)),
]
# The houses, from far to near: left, top, right, foot, and the row that they stand on.
HOUSES = [
    *((60, 400, 216, 460, 461), (370, 455, 545, 490, 486), (538, 410, 700, 488, 486)),
    *((680, 388, 849, 494, 488), (858, 440, 1006, 500, 497), (1018, 450, 1184, 516, 512)),
    *((1176, 455, 1396, 530, 526), (776, 485, 863, 567, 566), (655, 486, 780, 576, 574)),
    *((564, 490, 685, 586, 583), (437, 497, 584, 600, 597), (296, 503, 461, 611, 608)),
    *((149, 507, 318, 627, 622), (-1, 505, 104, 637, 633)),
]
# Their roofs, that we see from above: the snow lies there, and not on the walls.
ROOFS = [
    [(80, 403), (215, 403), (215, 418), (80, 418)],
    [(0, 505), (38, 505), (60, 512), (95, 512), (103, 522), (0, 522)],
    [
        (150, 514),
        (193, 513),
        (193, 506),
        (250, 506),
        (250, 514),
        (296, 518),
        (296, 520),
        (150, 518),
    ],
    [(152, 524), (317, 529), (317, 532), (152, 528)],
    [
        (297, 509),
        (330, 509),
        (334, 501),
        (420, 505),
        (457, 512),
        (457, 516),
        (362, 517),
        (297, 513),
    ],
    [
        (437, 503),
        (470, 500),
        (500, 498),
        (526, 499),
        (545, 507),
        (582, 508),
        (582, 512),
        (492, 512),
        (437, 506),
    ],
    [
        (565, 494),
        (610, 491),
        (645, 493),
        (645, 497),
        (682, 500),
        (682, 504),
        (624, 505),
        (565, 498),
    ],
    [(655, 487), (690, 485), (777, 492), (777, 496), (727, 496), (655, 490)],
    [(760, 486), (790, 484), (861, 490), (861, 494), (816, 494), (760, 489)],
    [(859, 440), (1004, 440), (1004, 446.5), (859, 446.5)],
    [(1043, 455.4), (1060, 454.7), (1063, 464.1), (1054, 471.7)],
    [(1077, 453.9), (1098, 452.8), (1101, 462.2), (1090, 469.8)],
    [(1112, 456.6), (1134, 454.7), (1139, 461.1), (1126, 472.5)],
    [(1151, 452.8), (1170, 452.8), (1179, 467.9), (1166, 472.5)],
    [(1174, 454.7), (1192, 449.7), (1210, 456.6), (1204, 461.1), (1179, 461.1)],
    [(1179, 461.1), (1194, 456.6), (1394, 455.8), (1394, 462.2), (1179, 464.1)],
]
# Far towers: left, top, right, bottom, how far away.
TOWERS = [
    *((876, 316, 920, 446, 8.8), (818, 322, 880, 472, 8.4), (936, 383, 1004, 446, 6.9)),
    *((1000, 374, 1062, 464, 6.6), (1069, 367, 1120, 460, 6.5), (1118, 396, 1136, 458, 6.6)),
    *((1133, 376, 1190, 458, 6.4), (1190, 368, 1263, 460, 6.3), (1273, 380, 1312, 460, 6.2)),
    *((1322, 368, 1416, 450, 6.1), (1413, 376, 1512, 465, 6)),
]
# The 2 tallest ones: the sky mirrors in their glass. Under their roofs, or sky would count as glass.
TALL = [(820, 328), (880, 328), (914, 322), (918, 322), (918, 400), (820, 400)]
MUSEUM = (686, 390, 848, 492)
SKI_JUMP = (30, 306, 74, 334)
# The spruces on the slope: the column and the row of the top, and half the width at the lower edge.
SPRUCES = [(705, 806, 34), (985, 758, 54), (1173, 762, 48)]
# The 2 white boats at the quay, and the sheds beside the road: left, top, right, foot.
BOATS = [(900, 488, 933, 519), (948, 488, 982, 523)]
SHEDS = [(977, 648, 1062, 693), (1186, 612, 1252, 646), (1164, 540, 1222, 574)]
# The slanted window at the top of the Munch museum.
MUNCH_TOP = [(691.5, 399), (724.5, 398), (729.5, 417.5), (696.5, 417.5)]
WAREHOUSE = (74, 412, 216, 456)
# The streets on the hill, in parts: left, right, the lowest and the highest row, and how many. Many lie close to the city and
# up to the ski jump at the left, few at the right, and the forest over them is dark.
HILL_STREETS = [
    *((0, 820, 402, 390, 30), (0, 640, 391, 376, 17), (0, 460, 377, 362, 9)),
    *((30, 330, 363, 350, 4), (920, 1520, 398, 386, 13), (930, 1500, 386, 374, 4)),
]


def read_bare(p, bare):
    p.rgb, p.bare = repair(p.rgb), repair(bare)
    p.light = p.rgb @ GREY / 255


def describe(p):
    s = Sheet(p, HORIZON)
    r, g, b = (p.rgb[..., i] for i in range(3))
    green = (g > r + 10) & (g > b + 12)
    bare_green = p.bare[..., 1] > p.bare[..., 0] + 8
    leafy = clean(green | (np.abs(p.bare - p.rgb).max(-1) > 26), 5)
    sky = is_sky(p.rgb) & (s.y < 344) & ~p.on_sheet(*TALL)
    p.is_high = np.zeros(p.shape, bool)
    towers = s.boxes(*[tower[:4] for tower in TOWERS])
    # The hill shows beside the steps of this one.
    towers &= ~(s.box(1322, 366, 1416, 452) & clean(g > r + 6, 5))
    hills = ~sky & (s.y < s.at(HILL_FOOT)) & ~towers & ~s.box(*MUSEUM)
    pine_area = p.on_sheet(*PINE)
    # Wide blue is the fjord, also between the houses. Glass is small.
    blue = find_water(p) & ~s.box(*MUSEUM) & ~towers
    fjord = widen(narrow(clean(blue, 7), 5), 6) & clean(blue, 5) & (s.y > 459)

    bark = pine_area & (r > g + 22) & (r > b + 30) & ((s.y > 520) | ((s.x > 1440) & (s.y > 448)))
    # The dark gaps between the needles belong to the pine. What shows in its big gaps does not.
    pine = clean(pine_area & (green | bark | ((p.light < 0.3) & (s.y > 470))), 3)
    trunk = clean(pine & bark, 3)
    wood = clean((s.y > s.at(SLOPE)) & ~fjord, 5) & ~pine
    near = ~sky & ~hills & ~wood & ~pine
    basins = np.any([p.on_sheet(*shape) for shape in WATER], 0) & ~(leafy & s.boxes(*TREES))
    boats = s.boxes(*BOATS) & (p.light > 0.55)
    water = (near | wood) & (basins | (fjord & (s.x < 700))) & ~boats
    sheds = s.boxes(*SHEDS) & ~green & (np.abs(r - b) < 34) & (p.light < 0.62)
    # A dark gap between the leaves is no water.
    water &= ~wood | widen(narrow(clean(water, 5), 4), 6)
    # The last pixels at the edge of a crown fall with it.
    differs = np.abs(p.bare - p.rgb).max(-1) > 26
    water &= ~(green & differs & widen(wood & ~water, 3))
    wood &= ~water
    p.fix_edges(sky)

    p.set(np.ones(p.shape, bool), 'built')
    p.set(hills, 'needle')
    # Small light houses lie in the wood of the hills.
    p.set(hills & (r > g + 4), 'built')
    jump = s.box(*SKI_JUMP) & ~sky & (p.light > 0.56)
    p.set(jump, 'built')
    p.set(water, 'water')
    p.lay_floor(water, HORIZON)
    p.away[hills] = np.interp(s.y, [312, 345, 400], [52, 34, 15])[hills]

    # The city between the hills and the shore: farther up means farther away.
    land = near & ~water
    p.away[land] = np.interp(s.y, [350, 400, 440, 462], [15, 11, 8, 6.8])[land]
    for left, top, right, bottom, away in TOWERS:
        p.away[s.box(left, top, right, bottom) & land] = away
    houses = np.zeros(p.shape, bool)
    for left, top, right, foot, row in HOUSES:
        own = s.box(left, top, right, foot) & land
        p.away[own] = float(s.foot(row))
        houses |= own
    level = land & ~houses & (p.on_sheet(*GROUND) | (s.y > 455))
    p.away[level] = s.foot(s.y)[level]
    p.set(level & ~green, 'path')
    for left, top, right, foot in SHEDS:
        own = sheds & s.box(left, top, right, foot)
        p.set(own, 'built')
        p.away[own] = float(s.foot(foot))
    p.set(boats, 'built')
    p.away[boats] = float(s.foot(520))
    # Water is green too, but bluer.
    bare_plants = bare_green & (p.bare[..., 1] > p.bare[..., 2] + 8)
    grass = clean((level | wood) & green & bare_plants & (s.y > 535) & (s.y < s.at(SLOPE) + 24), 5)
    opera = s.box(372, 415, 698, 488) & land & ~green & (p.light > 0.5)
    museum = s.box(*MUSEUM) & land & ~green

    # The yellow and the dark leaves of the trees at the shore too: where the bare painting has something else than plants.
    leaves = green & ~bare_plants & differs
    leaves |= widen(leaves, 3) & ~bare_plants & differs
    shore_trees = land & (leaves | (green & ~grass)) & (s.y > 400) & ~sheds
    grass &= ~shore_trees
    p.set(shore_trees | wood, 'leaf')
    # A tree stands on the ground under it.
    on_ground = shore_trees & (level | houses)
    p.away[on_ground] = s.foot(s.y + 16)[on_ground]
    p.set(grass, 'grass')
    # The spruces keep their needles: they are green in the bare painting too.
    cones = [
        (np.abs(s.x - x) < 6 + half * np.clip((s.y - top) / (915 - top), 0, 1)) & (s.y > top)
        for x, top, half in SPRUCES
    ]
    spruce = np.any(cones, 0) & wood & clean(widen(bare_green, 2), 9)
    p.set(spruce | pine, 'needle')
    p.set(trunk, 'bark')
    p.away[wood] = np.interp(s.y, [600, 690, 800, 944], [0.86, 0.62, 0.42, 0.24])[wood]
    p.away[pine] = 0.2

    # Glass that no list names keeps no snow, and stays dark at night.
    dark = find_windows(p, land & ~shore_trees & ~p.has('path', 'grass')) & towers
    p.set(dark, 'window')
    p.snow_late[dark] = 2
    p.set(sky, 'sky')
    p.away[sky] = 60

    p.measure_mirror(np.zeros(p.shape, bool), water, wood | pine, HORIZON)
    leaves = p.has('leaf')
    p.sway[leaves] = 0.08
    p.sway[wood & leaves] = 0.34
    p.sway[spruce] = 0.16
    p.sway[pine & ~trunk] = 0.22
    p.turn[~p.has('water')] = 1
    p.turn[p.has('built', 'path')] = 0
    set_falling(p, leaves, 4)
    frost_trees(p, hills & p.has('needle'), 0.8, more=0.025)
    # The first snow of the year lies up in the hills.
    p.snow_late[hills] += np.interp(s.y, [312, 400], [-0.15, 0.05])[hills]
    frost_trees(p, wood & leaves, 1.1, p.bare)
    frost_trees(p, shore_trees & leaves, 0.6, p.bare)
    built = p.has('built')
    keep_snow_off(p, (houses | sheds) & ~leaves & ~opera & ~museum, 2)
    keep_snow_off(p, (towers & land & ~leaves) | museum, 3)
    roofs = np.any([p.on_sheet(*roof) for roof in ROOFS], 0)
    p.snow_late[built & roofs] = -0.4
    p.snow_late[opera & ~p.has('window')] = -0.1
    p.snow_late[trunk] = 0.35
    # Light from below at night (see lightsOf in land.js): over 0.5 it is the warm one of the old warehouse, under it the soft
    # cool one on the marble of the Opera.
    p.turn[opera & p.has('built')] = 0.34
    p.turn[museum & p.has('built')] = 0.06
    p.turn[s.box(*WAREHOUSE) & p.has('built') & (p.light > 0.4)] = 0.95
    p.sway[dark] = DARK / 255
    posts = set_far_lamps(p, 'ekeberg', s.foot, pine | wood)
    light_city(p, s, p.has('leaf', 'grass') | pine | wood | boats | posts, jump)


def light_city(p, s, hidden, jump):
    """Every light of the city at night, from the list of its houses (see ekeberg_windows.py)."""
    set_walls(p, s, WALLS, hidden | p.has('sky', 'water'))
    set_holes(p, s.box(1139, 381, 1178, 452), p.light < 0.5, OFFICE, 11, 9)
    light_up(p, p.on_sheet(*MUNCH_TOP) & (p.light < 0.42), HALL, 0.5, 0.75, 0.4)
    for left, top, right, bottom in STAIRS:
        own = s.box(left, top, right, bottom) & ((s.y - top) % STAIR_FLOOR < 3.4)
        light_up(p, own & ~hidden, ALWAYS, 0.5, 0.6, 0.62)
    light_hill(p, s)
    set_dots(p, s, QUAY_LAMPS, ALWAYS, 2.4, 0.3, 0.95)
    # The ski jump is the brightest light on the hill.
    light_up(p, jump, ALWAYS, 0.5, 0.85, 0.62)


def light_hill(p, s):
    """The houses on the hill follow their streets, that climb slowly along the slope."""
    random = np.random.default_rng(5)
    hill = p.has('needle') & (s.y < 404)
    towers = s.boxes(*[tower[:4] for tower in TOWERS])

    def is_hill(x, y):
        return 0 <= x < 1535 and SHEET_TOP <= y < 404 and hill[int(y) - SHEET_TOP, int(x)]

    painted = p.has('built') & (s.y < s.at(HILL_FOOT)) & (s.y > 352) & (p.light > 0.5) & ~towers
    names = name_shapes(clean(painted, 3))
    middles = [
        (s.x[names == name].mean(), s.y[names == name].mean() + 1) for name in np.unique(names)[1:]
    ]
    set_dots(p, s, middles, HOME, 2.2, 0.3, 0.75)

    houses, lamps = [], []
    for left, right, low, high, count in HILL_STREETS:
        for _ in range(count):
            x, y = random.uniform(left, right), random.uniform(high, low)
            slope, bend = random.uniform(-0.1, 0.1), random.uniform(-0.0006, 0.0006)
            for along in np.arange(0, random.uniform(40, 130), random.uniform(4, 6.5)):
                row = y + slope * along + bend * along * along
                kind = random.random()
                if kind < 0.24:
                    lamps.append((x + along, row))
                elif kind < 0.85:
                    houses.append((x + along, row + random.choice([-2.4, 2.2])))
    set_dots(p, s, [at for at in houses if is_hill(*at)], HOME, 1.6, 0.24, 0.72)
    set_dots(p, s, [at for at in lamps if is_hill(*at)], ALWAYS, 1.6, 0.2, 0.7)

    # The old town behind its first row of houses: a dot for a window under the eaves, here and there.
    behind = zip(random.uniform(0, 680, 330), random.uniform(394, 412, 330), strict=True)
    roofs = p.has('built') & ~s.box(74, 400, 216, 460) & ~towers
    dots = [(x, y) for x, y in behind if roofs[int(y) - SHEET_TOP, int(x)]]
    set_dots(p, s, dots, HOME, 1.7, 0.25, 0.65)
