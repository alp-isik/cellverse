"""The Thames at Westminster: what each part of the painting is, and where its sprites lie (see make-whole.py). The bare
painting is the same place in January, with no leaves."""

import numpy as np

import thames_pier
from city_masks import frost_trees, keep_snow_off
from far_lamps import set_far_lamps
from painted_pieces import GREY, grow
from sky_sheets import CLOUD_SPRITES
from thames_lamps import draw_lamps
from whole_painting import MIRROR_UNITS, SHEET_TOP, clean, get_floor_away, make_noise, narrow, widen

PAINTING = 'thames.png'
BARE = 'thames-bare.png'
# The paving is one level floor, seen from 4.4 m over it.
HORIZON = 175
# The river lies deeper. The row of its horizon, and how many units under it the water is that lies 1 bottom away: the
# same numbers as in src/painted/views/thames/places.js.
RIVER = (215.6, 160)
GREEN_SPRITES = ()
PARTS = {}
TRAFFIC = 'traffic.png'
# Code draws the pier on a sheet of its own.
MADE_SHEETS = {'pier': (TRAFFIC, thames_pier.make_sheet)}
# At its size 1, a boat or a bus is 1 unit for 0.2 m, and an animal is as big as next to an adult of 60 units.
SPRITES = {
    'busLeft': (TRAFFIC, (22, 55, 540, 275), 9.15, 1.4),
    'busNear': (TRAFFIC, (600, 30, 945, 275), 9.6, 1.2),
    'busRight': (TRAFFIC, (1005, 55, 1515, 275), 9.15, 1.4),
    'busAway': (TRAFFIC, (45, 300, 332, 512), 8.6, 1.2),
    'taxiLeft': (TRAFFIC, (395, 340, 728, 497), 14.6, 1.6),
    'taxiRight': (TRAFFIC, (793, 340, 1123, 497), 14.6, 1.6),
    'car': (TRAFFIC, (1180, 365, 1497, 497), 14, 1.6),
    'van': (TRAFFIC, (38, 560, 436, 750), 13, 1.6),
    'riverBus': (TRAFFIC, (795, 545, 1503, 735), 3.75),
    'sightseeing': (TRAFFIC, (22, 788, 570, 980), 4),
    'police': (TRAFFIC, (605, 790, 958, 983), 5.6),
    'pier': ('pier', thames_pier.BOX, thames_pier.UNIT, 1.6),
    'flag': (TRAFFIC, (1003, 812, 1223, 962), 8, 1.4),
    **CLOUD_SPRITES,
}
# The flag hangs on its pole.
MIDDLES = {'flag': 1012}

SKY = np.array([116, 186, 242])
# Where the bridge, the piers and the far wall stand in the water, at low tide: shapes on the sheet, as a picture viewer
# shows them.
WATER_LINE = [
    *((0, 654), (313, 656), (314, 662), (354, 662), (355, 645), (551, 643), (552, 649)),
    *((588, 649), (589, 633), (728, 632), (729, 637), (756, 637), (757, 627), (847, 626)),
    *((848, 631), (870, 631), (871, 621), (933, 621), (934, 625), (951, 625), (952, 616)),
    *((996, 616), (997, 619), (1012, 619), (1013, 616), (1536, 617)),
]
# Each arch with the pier at its right end: where it ends, and the row where the pier stands in the water. It is flat for the
# engine, so the mist has no seams in it. The same numbers as in src/painted/views/thames/places.js.
SPANS = ((354, 662), (588, 649), (756, 637), (870, 631), (951, 625), (1536, 619))
# The inside of an arch lies a bit behind its face, so a boat can go under it (see land.js).
INSIDE = 1.1
# The upper edge of the bridge.
DECK = [
    (0, 549),
    (300, 555),
    (435, 558),
    (571, 564),
    (742, 570),
    (860, 573),
    (1004, 577),
    (1030, 579),
]
# The big lamps on the river wall: the middle of the globe and its radius, the shape of the rest, and the row of the foot of
# the wall under it. Before the dark inside of an arch the shape must fit tightly: there the colors do not tell the post apart.
LAMPS = [
    (
        (109, 496, 17.5),
        [(100, 456), (118, 456), (119, 516), (119, 560), (115.5, 562), (115.5, 596), (117, 598)]
        + [(117, 608), (119, 611), (119, 618), (116, 621), (120, 628), (134, 640), (136, 690)]
        + [(147, 694), (147, 707), (67, 707), (67, 694), (78, 686), (80, 650), (97, 626)]
        + [(97, 611), (99, 608), (99, 598), (101, 596), (101, 562), (97, 560), (97, 516)],
        777,
    ),
    (
        (690.5, 509, 16),
        [(682, 474), (698, 474), (699, 532), (697.5, 562), (697.5, 632), (700, 636), (700, 666)]
        + [(720, 690), (724, 728), (728, 733), (728, 755), (654, 755), (654, 733), (662, 728)]
        + [(662, 690), (679, 668), (680, 636), (684, 632), (684, 562), (680, 532)],
        849,
    ),
]
# The foot and the top of the river wall.
WALL_FOOT = [
    (0, 762),
    (62, 771),
    (62, 777),
    (114, 777),
    (114, 779),
    (642, 838),
    (643, 849),
    (705, 849),
    (706, 852),
]
WALL_FOOT += [(1440, 914)]
TRUNK = [
    *((1414, 943), (1437, 875), (1443, 800), (1448, 742), (1459, 705), (1460, 612), (1465, 585)),
    *((1474, 520), (1475, 430), (1469, 330), (1462, 260), (1440, 215)),
    *((1360, 150), (1290, 118), (1240, 96), (1280, 80), (1380, 118), (1448, 150), (1436, 78)),
    *((1536, 78), (1536, 943)),
]
# The 2 dials of the clock tower: the middle, half the width and half the height.
DIALS = [(961.5, 380.5, 13, 13.5), (996.5, 381.5, 7, 13.5)]
# Boxes with windows, and with a stone that is lit at night: left, top, right, bottom.
PALACE = [(244, 340, 942, 575), (936, 226, 1010, 580)]
# Its windows: a row over the long front, the pavilions, and the 2 towers.
WINDOW_TOP = [(244, 520), (640, 514), (704, 480), (825, 480), (830, 524), (940, 528)]
WINDOWS = [(410, 415, 472, 468), (944, 412, 1004, 562)]
SLATES = (733, 470, 768, 498)
OFFICES = [(1086, 494, 1340, 580), (1364, 488, 1476, 580)]
# The bays of Portcullis House: the first pillar, how wide a bay is, and the rows between its floors.
BAYS = (1098, 17.2)
FLOORS = (502, 523, 542, 562)


def fix_bare(p, bare):
    """Only the trees differ from the summer painting. The thin twigs have some sky in each pixel: they get the color of
    bark."""
    trees = p.has('leaf', 'crown', 'twig') | p.is_big_tree
    light = bare @ GREY / 255
    twig = p.is_big_tree & (np.abs(bare - SKY).max(-1) > 34) & (bare[..., 2] > bare[..., 0] - 4)
    bark = np.clip(light * 0.7, 0.14, 0.4)[..., None] * [270, 232, 200]
    own = np.where(twig[..., None], bark, bare)
    # The wind reads the colors between 2 pixels, so the sky next to a twig has the color of bark too. It never shows.
    sky = p.is_big_tree & (np.abs(bare - SKY).max(-1) <= 34)
    own = np.where(sky[..., None], grow(own, ~sky, 5), own)
    return np.where(trees[..., None], own, p.rgb)


def read_bare(p, bare):
    p.bare = bare.astype(float)
    p.rgb, p.bridge_lamps, p.bridge_glass = draw_lamps(p.rgb)
    p.light = p.rgb @ GREY / 255


def number_windows(windows):
    """Gives each window one number from 0 to 1: the moment when its light goes on."""
    names = np.where(windows, np.arange(windows.size).reshape(windows.shape) + 1, 0)
    for _ in range(40):
        for axis, way in ((0, 1), (0, -1), (1, 1), (1, -1)):
            names = np.where(windows, np.maximum(names, np.roll(names, way, axis)), 0)
    return (np.sin(names * 127.1) * 43758.5453) % 1


def describe(p):
    r, g, b = (p.rgb[..., i] for i in range(3))
    sheet_x, sheet_y = p.x * p.unit, p.y * p.unit + SHEET_TOP
    least = np.minimum(np.minimum(r, g), b)

    def at(line):
        return np.interp(sheet_x, *zip(*line, strict=True))

    def in_box(left, top, right, bottom):
        return (sheet_x > left) & (sheet_x < right) & (sheet_y > top) & (sheet_y < bottom)

    def river_away(row):
        level, deep = RIVER
        return deep / np.maximum(0.5, (row - SHEET_TOP) / p.unit - level)

    sky = (np.abs(p.rgb - SKY).max(-1) < 30) & (sheet_y < 582)
    p.is_big_tree = (sheet_x > 1030) & (sheet_y < 330)
    trunk = p.on_sheet(*TRUNK) & ~sky & ~((sheet_y > 612) & (b > r + 24) & (g > r + 14))
    leaves = p.is_big_tree & ~sky & ~(trunk & ~(g > r + 26))
    trunk &= ~leaves
    # Bare twigs reach farther than the leaves.
    bare_sky = np.abs(p.bare - SKY).max(-1) < 30
    twigs = p.is_big_tree & sky & ~bare_sky
    p.rgb = np.where(twigs[..., None], grow(p.rgb, leaves, 40), p.rgb)
    twigs_far = twigs & ~widen(leaves, 9)
    leaves |= twigs
    sky &= ~twigs
    far_trees = (sheet_y > 470) & (sheet_y < 584) & (g > r + 14) & (g > b + 30)
    far_trees &= in_box(0, 470, 246, 560) | in_box(1006, 470, 1482, 584)
    far_trees = narrow(widen(far_trees, 3), 3) & ~sky & (sheet_y < at(DECK) - 1)
    p.fix_edges(sky)
    r, g, b = (p.rgb[..., i] for i in range(3))

    # The river wall, and what stands on it.
    lamps = []
    for (x, y, radius), shape, foot in LAMPS:
        globe = np.hypot(sheet_x - x, sheet_y - y) < radius
        ring = np.hypot(sheet_x - x, sheet_y - y) < radius + 5
        # The stone of the palace beside the post is not part of it.
        is_post = (np.abs(sheet_x - x) < 7.5) | (p.light < 0.4) | (sheet_y > y + 112)
        metal = (p.on_sheet(*shape) & (g <= r + 16) & is_post) | (ring & (p.light < 0.42))
        metal &= ~globe
        lamps.append((globe & ~sky, metal & ~sky, foot))
    near_lamps = np.any([globe | metal for globe, metal, _ in lamps], 0)
    foot = at(WALL_FOOT)
    paving = (sheet_y > foot) & ~trunk
    below = sheet_y > at(WATER_LINE)
    is_blue = (b > r + 12) & (g > r + 8)
    # The first rows of the river are dark, or have the pale mirror image of a pier.
    first = sheet_y < at(WATER_LINE) + 46
    water = below & ~paving & ~trunk & ~near_lamps & (is_blue | (first & (sheet_y < 698)))
    water = clean(water, 3) & ~near_lamps & ~trunk
    wall = below & ~water & ~paving & ~trunk & ~near_lamps

    p.set(np.ones(p.shape, bool), 'rock')
    p.set(paving, 'cobbles')
    p.set(water, 'water')
    bridge = (sheet_y > at(DECK) - 1) & ~below & (sheet_x < 1030)
    p.set(bridge | wall, 'built')
    p.set(far_trees, 'leaf')
    p.set(leaves, 'leaf')
    p.set(leaves & bare_sky, 'crown')
    p.set(twigs_far, 'twig')
    p.set(trunk, 'bark')
    palace = np.any([in_box(*box) for box in PALACE], 0) & ~sky & ~bridge & ~far_trees
    offices = np.any([in_box(*box) for box in OFFICES], 0) & ~sky & ~bridge & ~far_trees & ~trunk
    chimneys = in_box(1080, 430, 1480, 576) & ~sky & ~far_trees & ~trunk
    p.set(palace | chimneys | offices, 'built')

    # How far away it all is.
    p.away[:] = 34
    p.lay_floor(paving, HORIZON)
    p.away[water] = river_away(sheet_y)[water]
    row = np.select([sheet_x <= end for end, _ in SPANS], [row for _, row in SPANS])
    stands = (bridge | (in_box(1013, 575, 1470, 620) & ~below)) & ~trunk
    p.away[stands] = river_away(row)[stands]
    p.set(stands, 'built')
    inside = bridge & (sheet_x < 1000) & (sheet_y > at(DECK) + 26) & (p.light < 0.34) & (b > r + 4)
    inside = clean(inside, 5) & ~near_lamps
    p.set(inside, 'rock')
    p.away[inside] *= INSIDE
    p.away[palace] = 29
    p.away[in_box(864, 436, 938, 505) & palace & (least > 128)] = 46
    p.away[in_box(505, 430, 562, 492) & palace] = 31
    p.away[in_box(936, 226, 1010, 580) & palace] = 25
    p.away[chimneys | offices] = 27
    p.away[far_trees] = 26
    p.away[far_trees & (sheet_x < 246)] = 44
    wall_away = get_floor_away((foot - SHEET_TOP) / p.unit, HORIZON)
    p.away[wall] = wall_away[wall]
    for globe, metal, lamp_foot in lamps:
        own = globe | metal
        p.set(metal, 'built')
        p.set(globe, 'window')
        p.away[own] = float(get_floor_away((lamp_foot - SHEET_TOP) / p.unit, HORIZON))
        p.snow_late[metal] = 0.2
    p.away[trunk | leaves] = 0.96

    # The lamps of the bridge stand before the traffic.
    small = p.bridge_lamps
    p.set(small, 'built')
    p.set(p.bridge_glass, 'window')
    p.away[small] = river_away(row)[small]

    # Windows are dark blue between warm stone, or in rows between the grey pillars of the offices.
    glass = palace & ~small & ~near_lamps & (b > r + 6) & (p.light < 0.42) & ~in_box(*SLATES)
    glass &= (sheet_y > at(WINDOW_TOP)) | np.any([in_box(*box) for box in WINDOWS], 0)
    glass &= ~(in_box(936, 226, 1010, 580) & ~in_box(*WINDOWS[1]))
    panes = offices & (b > r + 26) & (p.light > 0.17)
    windows = glass | panes
    windows &= ~small & ~near_lamps
    p.set(windows, 'window')
    dials = np.zeros(p.shape, bool)
    for x, y, half, high in DIALS:
        dials |= np.hypot((sheet_x - x) / half, (sheet_y - y) / high) < 1
    # The painter's small mark in the middle goes: code draws the hands.
    dark = dials & (p.light < 0.8) & (np.hypot((sheet_x - 961.5) / 5, (sheet_y - 380.5) / 5) < 1)
    dark |= dials & (p.light < 0.8) & (np.hypot((sheet_x - 996.5) / 3, (sheet_y - 381.5) / 5) < 1)
    p.rgb = np.where(widen(dark, 1)[..., None], [251, 239, 217], p.rgb)
    p.light = p.rgb @ GREY / 255
    p.set(dials, 'window')
    p.set(sky, 'sky')
    near_leaves = sky & p.is_big_tree
    p.rgb = np.where(near_leaves[..., None], grow(p.rgb, ~near_leaves, 5), p.rgb)

    p.measure_mirror(paving, water, near_lamps, HORIZON)
    under = np.clip((sheet_y - at(WATER_LINE)) / p.unit / MIRROR_UNITS, 0, 1)
    p.sway[water] = under[water]
    p.sway[leaves] = 0.42
    p.sway[far_trees] = 0.12

    # When each leaf falls, when each window is lit, and how much lamp light a stone gets at night (see thames.js).
    p.turn[:] = 1
    clumps = 0.6 * make_noise(p.shape, 30, 24, 43) + 0.4 * make_noise(p.shape, 7, 7, 44)
    trees = leaves | far_trees
    p.turn[trees] = np.clip(0.04 + 0.92 * clumps, 0.04, 0.97)[trees]
    # Some leaves hang before the trunk and the big branch.
    before = trunk & p.is_big_tree & (np.abs(p.bare - p.rgb).max(-1) > 30)
    p.turn[before] = 0.4
    p.set(before & bare_sky, 'crown')
    built = p.has('built', 'rock')
    p.turn[built] = 0
    stone = palace & built & ~small & ~near_lamps
    # The light comes from below, and the roofs are dark.
    rise = np.clip(0.55 + 0.45 * (sheet_y - 300) / 260, 0.5, 1)
    is_stone = np.clip((r - b - 10) / 60, 0, 1)
    p.turn[stone] = (rise * is_stone)[stone]
    p.turn[windows] = np.clip(number_windows(windows), 0.02, 0.98)[windows]
    # The panes of one bay hang together.
    bays = np.floor((sheet_x - BAYS[0]) / BAYS[1]) + 61 * np.searchsorted(FLOORS, sheet_y)
    in_bays = panes & windows & (sheet_x < 1345)
    p.turn[in_bays] = np.clip((np.sin(bays * 12.9898) * 43758.5453) % 1, 0.02, 0.98)[in_bays]
    for globe, _, _ in lamps:
        p.turn[globe] = 0
    p.turn[(dials | small) & p.has('window')] = 0
    # Snow lies on the wall and the bridge, and thin on the slabs.
    p.snow_late[bridge] = 0.6
    p.snow_late[bridge & (sheet_y < at(DECK) + 4)] = -0.3
    # On a house it lies on the roofs and the ledges, and not on the stone between them.
    p.snow_late[offices | ((palace | chimneys) & (r > b + 6))] = 0.4
    frost_trees(p, far_trees, 0.8, p.bare)
    # On a wall it lies on top, and on the wide stones that cover the near one.
    keep_snow_off(p, wall | (stands & ~bridge), 3)
    keep_snow_off(p, wall & (sheet_y > 640), 14)
    p.snow_late[trunk] = 0.55
    p.snow_late[windows] = 2
    set_far_lamps(p, 'thames', lambda _: 26.5, trunk | leaves)
