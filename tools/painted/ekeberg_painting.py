"""Oslo from the slope of Ekeberg: what each part of the painting is, and where its sprites lie (see make-whole.py). The
bare painting is the same place in January, with no leaves."""

import numpy as np

from city_masks import Sheet, find_water, find_windows, fix_bare, frost_trees, is_sky, set_falling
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
from ekeberg_windows import HILL_STREETS, QUAY_LAMPS, WALLS
from oslo_pieces import GREEN_SPRITES, MIDDLES, pick
from sky_sheets import CLOUD_SPRITES
from whole_painting import SHEET_TOP, clean, make_noise, narrow, widen

PAINTING = 'ekeberg.png'
BARE = 'ekeberg-bare.png'
# The fjord is one level floor, 62 m under us: 1 bottom is 181 m.
HORIZON = 125.8
PARTS = {}
SPRITES = {
    **pick('islandBoatLeft', 'islandBoatRight', 'sail', 'oldSail', 'motorboat'),
    **CLOUD_SPRITES,
}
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
    (0, 694),
    (120, 726),
    (330, 752),
    (560, 786),
    (780, 790),
    (1000, 760),
    (1300, 712),
    (1536, 700),
]
# What stands on a shore: left, top, right, foot. The far bank, the Opera, the Munch museum, the Barcode and Bispevika.
STANDS = [
    *((-1, 352, 640, 463), (380, 418, 736, 490), (638, 380, 808, 494), (806, 314, 1072, 486)),
    *((1053, 366, 1440, 517), (1440, 366, 1537, 500)),
]
# Far towers: left, top, right, bottom, how far away.
TOWERS = [
    *((967, 316, 1014, 432, 8.8), (893, 326, 961, 440, 8.1), (921, 399, 997, 476, 6.6)),
    *((1000, 377, 1062, 476, 6.6), (1073, 369, 1122, 452, 6.5), (1122, 398, 1145, 452, 6.6)),
    *((1144, 379, 1200, 452, 6.5), (1205, 368, 1278, 456, 6.4), (1289, 381, 1324, 458, 6.4)),
    *((1337, 371, 1418, 450, 6.4), (1418, 379, 1509, 470, 6.3)),
]
# The slanted top of the Plaza tower: the sky mirrors in its glass.
PLAZA = [(967, 326), (1006, 317), (1014, 317), (1014, 400), (967, 400)]
# The glass hall of the Opera, and the slanted window at the top of the Munch museum.
OPERA_GLASS = [
    *((440, 476), (618, 450), (736, 463), (736, 466)),
    *((656, 471), (656, 484), (600, 483)),
]
MUNCH_TOP = [(720, 389), (751, 391), (757, 415), (730, 415)]
SKI_JUMP = (30, 306, 74, 334)
# The spruces on the slope: the column and the row of the top, and half the width at the lower edge.
SPRUCES = [(705, 806, 34), (985, 758, 54), (1173, 762, 48)]
# The pier Sorenga with its brick houses, and its foot in the water.
PIER = [
    (0, 560),
    (150, 500),
    (330, 496),
    (980, 472),
    (1060, 508),
    (1138, 532),
    (1138, 547),
    (442, 641),
    (0, 649),
]
PIER_FOOT = [(0, 648), (440, 640), (800, 596), (1136, 547)]


def read_bare(p, bare):
    p.bare = bare.astype(float)


def describe(p):
    s = Sheet(p, HORIZON)
    r, g, b = (p.rgb[..., i] for i in range(3))
    green = (g > r + 10) & (g > b + 12)
    sky = is_sky(p.rgb) & (s.y < 344) & ~p.on_sheet(*PLAZA)
    p.is_high = np.zeros(p.shape, bool)
    towers = s.boxes(*[tower[:4] for tower in TOWERS])
    hills = ~sky & (s.y < s.at(HILL_FOOT)) & ~towers
    pine_area = p.on_sheet(*PINE)
    pier_area = p.on_sheet(*PIER)
    stands = s.boxes(*STANDS) | pier_area
    blue = clean(find_water(p), 5)
    # Wide blue is the fjord, also between the houses. Glass is small.
    fjord = (
        widen(narrow(clean(find_water(p) & ~s.box(456, 436, 740, 485), 7), 5), 6)
        & blue
        & (s.y > 455)
    )
    fjord &= ~s.boxes(*[tower[:4] for tower in TOWERS])

    wood = (s.y > s.at(SLOPE)) & ~blue
    bark = pine_area & (r > g + 22) & (r > b + 30) & ((s.y > 520) | (s.x > 1440))
    # The dark gaps between the needles belong to the pine, the water in its big gaps does not.
    pine = pine_area & (green | bark | (narrow(pine_area, 14) & ~blue & (s.y > 470)))
    pine = clean(pine, 3)
    trunk = clean(pine & bark, 3)
    wood = clean(wood, 5) & ~pine
    water = ~sky & ~hills & ~wood & ~pine & (~stands | fjord) & (s.y > 456)
    p.fix_edges(sky)

    p.set(np.ones(p.shape, bool), 'built')
    p.set(hills, 'needle')
    # Small light houses lie in the wood of the hills.
    p.set(hills & (r > g + 4), 'built')
    p.set(s.box(*SKI_JUMP) & ~sky & (p.light > 0.56), 'built')
    p.set(water, 'water')
    p.lay_floor(water, HORIZON)
    p.away[hills] = np.interp(s.y, [312, 345, 400], [52, 34, 15])[hills]

    # The city between the hills and the shore: farther up means farther away.
    land = s.boxes(*STANDS) & ~hills & ~sky & ~pine & ~water
    p.away[land] = np.interp(s.y, [350, 400, 440, 462], [15, 11, 8, 6.8])[land]
    for left, top, right, bottom, away in TOWERS:
        own = s.box(left, top, right, bottom) & ~sky & ~pine
        p.away[own] = away
    opera = s.box(380, 418, 736, 490) & land & ~green
    p.away[opera] = 6
    munch = s.box(654, 380, 808, 494) & land & ~green & ((s.y > 470) | (s.x > 716))
    p.away[munch] = 5.2
    bispevika = s.box(1053, 450, 1440, 517) & land
    p.away[bispevika] = 4.6
    pier = pier_area & ~pine & ~wood & ~water & ~(munch & (s.y < 488))
    p.away[pier] = s.foot(s.at(PIER_FOOT) - 6)[pier]
    quay = (pier | bispevika) & (p.light > 0.6) & (r > b + 20)
    p.set(quay & (s.y > np.where(pier, s.at(PIER_FOOT) - 26, 498)), 'path')

    shore_trees = green & ~pine & ~wood & ~hills & ~sky & ~water & (s.y > 400)
    p.set(shore_trees | wood, 'leaf')
    # The spruces keep their needles: they are green in the bare painting too.
    bare_green = p.bare[..., 1] > p.bare[..., 0] + 8
    cones = [
        np.abs(s.x - x) < 6 + half * np.clip((s.y - top) / (915 - top), 0, 1)
        for x, top, half in SPRUCES
    ]
    spruce = (
        np.any([cone & (s.y > top) for cone, (_, top, _) in zip(cones, SPRUCES, strict=True)], 0)
        & wood
    )
    spruce &= clean(widen(bare_green, 2), 9)
    p.set(spruce | pine, 'needle')
    p.set(trunk, 'bark')
    p.away[wood] = np.interp(s.y, [690, 800, 944], [0.62, 0.42, 0.24])[wood]
    p.away[pine] = 0.2

    walls = (land | pier) & ~shore_trees & ~p.has('path') & ~opera
    # Glass that no list names keeps no snow, and stays dark at night.
    dark = find_windows(p, walls) & towers
    p.set(dark, 'window')
    p.snow_late[dark] = 2
    glass = p.on_sheet(*OPERA_GLASS) & (b > r + 24) & (p.light < 0.62)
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
    # The marble of the Opera is lit from below at night.
    p.turn[opera & p.has('built')] = 0.3
    p.sway[dark] = DARK / 255
    light_city(p, s, glass, p.has('leaf') | pine | wood)
    set_falling(p, leaves, 4)
    frost_trees(p, hills & p.has('needle'), 0.8, more=0.025)
    # The first snow of the year lies up in the hills.
    p.snow_late[hills] += np.interp(s.y, [312, 400], [-0.15, 0.05])[hills]
    frost_trees(p, wood & leaves, 1.1, p.bare)
    frost_trees(p, shore_trees & leaves, 0.6, p.bare)
    p.snow_late[opera & ~p.has('window')] = -0.1
    p.snow_late[trunk] = 0.35


def light_city(p, s, glass, hidden):
    """Every light of the city at night, from the list of its houses (see ekeberg_windows.py)."""
    set_walls(p, s, WALLS, hidden | p.has('sky', 'water'))
    net = p.on_sheet((1145, 382), (1186, 382), (1186, 447), (1145, 447))
    set_holes(p, net, p.light < 0.56, OFFICE, 11, 9)
    light_up(p, glass, HALL, 0.5, 0.45, 0.85)
    light_up(p, p.on_sheet(*MUNCH_TOP) & (p.light < 0.42), HALL, 0.5, 0.75, 0.4)

    # The houses on the hill: each painted one has a light, and more stand between the trees, the fewer the higher up.
    random = np.random.default_rng(5)
    hill = p.has('needle') & (s.y < 402)

    def is_hill(x, y):
        return SHEET_TOP <= y < 402 and x < 1535 and hill[int(y) - SHEET_TOP, int(x)]

    high = s.boxes(*[tower[:4] for tower in TOWERS])
    houses = clean(
        p.has('built') & (s.y < s.at(HILL_FOOT)) & (s.y > 352) & (p.light > 0.5) & ~high, 3
    )
    names = name_shapes(houses)
    middles = [
        (s.x[names == name].mean(), s.y[names == name].mean() + 1) for name in np.unique(names)[1:]
    ]
    set_dots(p, s, middles, HOME, 2.2, 0.3, 0.75)
    clumps = make_noise(p.shape, 40, 9, 8)
    places = zip(random.uniform(0, 1536, 2400), 402 - 70 * random.random(2400) ** 1.6, strict=True)
    wooded = [
        (x, y) for x, y in places if is_hill(x, y) and clumps[int(y) - SHEET_TOP, int(x)] > 0.4
    ]
    set_dots(p, s, wooded, HOME, 1.6, 0.22, 0.62)
    for line in HILL_STREETS:
        columns = np.arange(line[0][0], line[-1][0], 11)
        lamps = [(x, np.interp(x, *zip(*line, strict=True))) for x in columns]
        set_dots(p, s, [at for at in lamps if is_hill(*at)], ALWAYS, 1.7, 0.2, 0.75)

    # The old town behind its first row of houses: a dot for a window under the eaves, here and there.
    behind = zip(random.uniform(0, 890, 420), random.uniform(394, 414, 420), strict=True)
    roofs = p.has('built') & ~s.box(638, 375, 808, 470)
    dots = [(x, y) for x, y in behind if roofs[int(y) - SHEET_TOP, int(x)]]
    set_dots(p, s, dots, HOME, 1.7, 0.25, 0.65)
    set_dots(p, s, QUAY_LAMPS, ALWAYS, 2.4, 0.3, 0.95)
    # The ski jump is lit all along.
    light_up(p, p.has('built') & s.box(*SKI_JUMP), ALWAYS, 0.5, 0.95, 0.42)
