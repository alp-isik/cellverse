"""The steppe with the old fountain, the lone tree and the railway: what each part of the painting is, and where its
sprites lie (see make-whole.py). The bare painting is the same place in late autumn: gold grass and a bare tree."""

import numpy as np

from painted_pieces import GREY, grow
from sky_sheets import CLOUD_SPRITES
from whole_painting import SHEET_TOP, clean, get_floor_away, make_noise, narrow, widen

PAINTING = 'steppe-spring.png'
BARE = 'steppe-gold.png'
# The land is one level floor up to the horizon.
HORIZON = 257
GREEN_SPRITES = ()
PARTS = {}
# The column where each body stands.
MIDDLES = {
    'shepherd1': 150,
    'shepherd2': 400,
    'shepherdLeans': 645,
    'womanFills': 1345,
    'girl': 105,
    # Its cross stands over this column.
    'kite': 340,
}
PEOPLE = 'steppe-people.png'
ANIMALS = 'steppe-animals.png'
# The dog, the storks, the swallows and the butterflies are the ones of the dry hills.
HILLS = 'hills-animals.png'
# At its size 1, everything is as big as next to an adult of 60 units (34.5 units for a meter). What stands far away keeps
# fewer pixels.
SPRITES = {
    'shepherd1': (PEOPLE, (62, 55, 251, 320), 4.3, 2),
    'shepherd2': (PEOPLE, (348, 48, 469, 320), 4.3, 2),
    'shepherdLeans': (PEOPLE, (602, 46, 704, 320), 4.3, 2),
    'woman1': (PEOPLE, (804, 63, 984, 320), 4.5, 2),
    'woman2': (PEOPLE, (1088, 60, 1174, 319), 4.5, 2),
    'womanFills': (PEOPLE, (1301, 104, 1465, 320), 4.5, 2),
    'girl': (PEOPLE, (55, 416, 175, 644), 4.4, 2),
    'kite': (PEOPLE, (234, 392, 382, 628), 5.6, 2),
    'rider1': (PEOPLE, (404, 369, 729, 642), 3.3, 1.3),
    'rider2': (PEOPLE, (790, 368, 1110, 642), 3.3, 1.3),
    'riderStands': (PEOPLE, (1190, 368, 1478, 644), 3.3, 1.3),
    'tractor': (PEOPLE, (52, 709, 398, 983), 2.6, 0.3),
    'harvester': (PEOPLE, (437, 693, 1045, 983), 2.1, 0.3),
    'minibus': (PEOPLE, (1066, 750, 1487, 983), 2.85, 0.4),
    'sheep1': (ANIMALS, (14, 125, 168, 238), 3.6, 1.4),
    'sheep2': (ANIMALS, (190, 126, 338, 238), 3.6, 1.4),
    'sheepGrazes': (ANIMALS, (359, 140, 497, 239), 3.6, 1.4),
    'sheepLies': (ANIMALS, (520, 138, 658, 240), 3.6, 1.4),
    'horseGrazes': (ANIMALS, (690, 126, 867, 240), 2.1),
    'horse': (ANIMALS, (891, 90, 1075, 240), 2.1),
    'horseRuns': (ANIMALS, (1089, 101, 1320, 235), 2.1),
    'horseGathers': (ANIMALS, (1339, 108, 1524, 236), 2.1),
    'foal': (ANIMALS, (16, 338, 153, 492), 3.1),
    'foalRuns': (ANIMALS, (175, 345, 349, 490), 3.1),
    'squirrel': (ANIMALS, (369, 381, 440, 489), 11, 3),
    'squirrelRuns': (ANIMALS, (487, 436, 611, 489), 11, 3),
    'magpie': (ANIMALS, (633, 405, 782, 489), 8.5, 2),
    'magpieUp': (ANIMALS, (796, 351, 934, 481), 8.5, 2),
    'magpieDown': (ANIMALS, (940, 401, 1084, 493), 8.5, 2),
    'fox': (ANIMALS, (1105, 375, 1319, 488), 5.2, 2),
    'foxJumps': (ANIMALS, (1331, 340, 1517, 473), 5.2, 2),
    'buzzard': (ANIMALS, (16, 580, 338, 720), 6.5),
    'lark': (ANIMALS, (660, 627, 767, 744), 11, 3),
    'larkFlies': (ANIMALS, (811, 598, 927, 725), 11, 3),
    'nestYoung': (ANIMALS, (962, 603, 1195, 746), 4.4),
    'nest': (ANIMALS, (962, 653, 1195, 746), 4.4),
    'tent': (ANIMALS, (1231, 549, 1520, 747), 1.36, 0.6),
    'locomotive': (ANIMALS, (12, 841, 451, 976), 0.89, 0.3),
    'coach': (ANIMALS, (486, 840, 974, 976), 0.89, 0.3),
    'dining': (ANIMALS, (1014, 840, 1522, 976), 0.89, 0.3),
    'dog1': (HILLS, (18, 342, 256, 510), 4.8, 2),
    'dog2': (HILLS, (286, 342, 503, 510), 4.8, 2),
    'dogLies': (HILLS, (508, 378, 735, 510), 4.8, 2),
    'stork': (HILLS, (760, 300, 916, 510), 5.4),
    'storkFlies': (HILLS, (1198, 278, 1524, 498), 6.2),
    'swallowUp': (HILLS, (748, 570, 926, 732), 14, 2),
    'swallowDown': (HILLS, (952, 638, 1130, 760), 14, 2),
    'butterflyOpen': (HILLS, (1172, 618, 1342, 733), 22, 3),
    'butterflyClosed': (HILLS, (1377, 603, 1490, 723), 22, 3),
    **CLOUD_SPRITES,
}

SKY = np.array([126, 196, 251])
# The line of the poles: the column where it meets the horizon, and how many rows their feet go down for each column.
POLE_LINE = (768, 706, 0.129)
# Each pole: left, right, top and foot of its trunk.
POLES = [
    *((1368, 1394, 358, 787), (1087, 1101, 515, 750), (949, 959, 596, 736), (875, 883, 635, 720)),
    *((838, 845, 656, 718), (816, 821, 669, 714), (803, 807, 676, 712), (795, 799, 680, 710)),
]
TREE = (402, 678, 556, 712)
TRUNK = [
    *((438, 757), (470, 735), (476, 715), (462, 690), (440, 672), (560, 640), (640, 610)),
    *((600, 668), (556, 682), (514, 702), (494, 728), (508, 757)),
]
POPLARS = (920, 1022, 666, 700)
VILLAGE = (856, 1072, 678, 703)
RAILWAY = (717, 731)
FOUNTAIN = [
    *((1002, 800), (1022, 784), (1110, 778), (1186, 782), (1186, 682), (1314, 682), (1314, 836)),
    *((1262, 842), (1180, 850), (1060, 842), (1008, 828)),
]
WATER = [(1040, 802), (1120, 792), (1240, 790), (1262, 800), (1220, 812), (1080, 812)]
JET = [(1208, 806), (1212, 780), (1222, 762), (1232, 764), (1224, 784), (1222, 808)]
ROAD = [
    [(752, 727), (766, 727), (770, 800), (772, 946), (610, 946), (700, 800)],
    [(776, 727), (790, 727), (860, 800), (1070, 946), (878, 946), (810, 800)],
]
FEATHER_GRASS = [
    *((1322, 930), (1340, 850), (1352, 806), (1400, 780), (1440, 764), (1500, 760), (1536, 785)),
    *((1536, 946), (1400, 946)),
]
# Smaller clumps: a box and the row of its foot.
CLUMPS = [
    *((160, 214, 738, 772, 772), (298, 340, 794, 826, 826), (482, 532, 754, 806, 806)),
    *((660, 708, 732, 764, 764), (1396, 1436, 732, 754, 754)),
]


# The bigger stones in the grass.
STONES = [
    *((358, 396, 842, 862), (410, 452, 876, 896), (940, 1000, 830, 856), (970, 1002, 794, 814)),
    *((1244, 1286, 840, 862), (1112, 1200, 890, 934)),
]


def is_open_sky(rgb, sheet_x, sheet_y):
    """The flat blue of the painter. The far hills are nearly as blue, but no twig stands before them that high up."""
    off = np.abs(rgb - SKY).max(-1)
    left, right, top, _ = TREE
    is_between = (sheet_x > left) & (sheet_x < right) & (sheet_y > top) & (sheet_y < 668)
    return np.where(is_between, off < 40, off < 13) & (sheet_y < 696)


def fix_bare(p, bare):
    """The twigs of the bare tree are so thin that some sky is in each of their pixels. They get the color of bark."""
    sheet_y = p.y * p.unit + SHEET_TOP
    sheet_x = p.x * p.unit
    left, right, top, _ = TREE
    is_tree = (sheet_x > left) & (sheet_x < right) & (sheet_y > top) & (sheet_y < 684)
    light = bare @ GREY / 255
    bark = np.clip(light * 0.72, 0.1, 0.42)[..., None] * [290, 236, 196]
    # Lower down, the far hills behind the tree are blue too, but lighter than a twig.
    is_blue = (bare[..., 2] > bare[..., 0] - 6) & ((sheet_y < 664) | (light < 0.5))
    return np.where((is_tree & is_blue)[..., None], bark, bare)


def read_bare(p, bare):
    p.bare = bare.astype(float)


def describe(p):
    r, g, b = (p.rgb[..., i] for i in range(3))
    sheet_x, sheet_y = p.x * p.unit, p.y * p.unit + SHEET_TOP

    def foot_of(row):
        """How far away a thing is that stands on this row of the sheet."""
        return float(get_floor_away((row - SHEET_TOP) / p.unit, HORIZON))

    def in_box(left, right, top, bottom):
        return (sheet_x > left) & (sheet_x < right) & (sheet_y > top) & (sheet_y < bottom)

    sky = is_open_sky(p.rgb, sheet_x, sheet_y)
    in_tree = in_box(*TREE)
    # Everything that hangs in the sky at the right is a pole, a wire or an insulator.
    hangs = (sheet_x > 780) & ~sky & ((sheet_y < 664) | ((sheet_y < 677) & (sheet_x < 915)))
    wire = hangs & ((p.light < 0.5) | (r > b - 12) | (np.minimum(r, g) > 205))
    sky |= hangs & ~wire
    wood = p.on_sheet(*TRUNK) & (r > g - 4) & (r > b + 2) & (p.light < 0.44)
    wood = narrow(widen(wood, 2), 2)

    # Light blue between the leaves is sky, or the far hills further down.
    gaps = in_tree & ~sky & ~wood & (b > g + 16) & (b > r + 30) & (p.light > 0.46)
    sky |= gaps & (sheet_y < 674)

    # The crown: green leaves in one painting, bare twigs in the other.
    far_green = (g > r + 10) & (g > b * 1.25)
    leaves = in_tree & ~wood & ~sky & ~gaps
    leaves &= (sheet_y < 672) | far_green | ((sheet_y < 702) & (p.light < 0.4))
    poplars = in_box(*POPLARS) & (g > r + 4) & (p.light < 0.5)
    leaves |= poplars
    bare_sky = is_open_sky(p.bare, sheet_x, sheet_y)
    twigs = in_tree & (sheet_y < 684) & ~bare_sky & ~leaves & ~wood & sky
    p.rgb = np.where(twigs[..., None], grow(p.rgb, leaves, 12), p.rgb)
    leaves |= twigs
    sky &= ~twigs
    p.fix_edges(sky)
    # The wires are as thin as the pencil of the painter: they keep their own dark color.
    thin = wire & (sheet_y < 650) & (p.light < 0.6) & ~narrow(wire, 1)
    p.rgb = np.where(thin[..., None], [46, 44, 52], p.rgb)
    p.light = p.rgb @ GREY / 255
    r, g, b = (p.rgb[..., i] for i in range(3))

    everything = np.ones(p.shape, bool)
    p.set(everything, 'grass')
    p.lay_floor(everything, HORIZON)
    p.away = np.minimum(p.away, 44)
    hills = (sheet_y < 697) & (b > r + 14) & ~sky
    snow_cap = in_box(150, 320, 625, 690) & ~sky
    hills |= clean(snow_cap, 3)
    p.set(hills, 'rock')
    p.away[hills] = 52
    # From far away we see the snow on them early.
    p.snow_late[hills] = -1
    p.away[(sheet_y < 712) & ~hills & ~sky] = 42

    def stand(mask, kind, foot):
        p.set(mask, kind)
        p.away[mask] = foot_of(foot) * 0.985

    houses = in_box(*VILLAGE) & ((r > g + 34) | (np.minimum(np.minimum(r, g), b) > 165))
    houses = clean(houses, 3)
    p.set(houses, 'built')
    p.away[houses] = 41
    rails = (sheet_y > RAILWAY[0]) & (sheet_y < RAILWAY[1])
    p.set(rails, 'rock')
    p.away[rails] = foot_of(724)
    road = clean(np.any([p.on_sheet(*part) for part in ROAD], 0) & (r > g + 12), 5)
    p.set(road & (sheet_y > 731), 'path')

    # Stones with lichen in the grass.
    least = np.minimum(np.minimum(r, g), b)
    in_stones = np.any([in_box(*stone) for stone in STONES], 0)
    stones = clean(in_stones & (least > 70) & ~(p.greens & (g > b + 40)), 5)
    p.set(stones, 'rock')

    # The flowers of May. In the gold painting, dry seed heads stand there.
    red = (r > 165) & (g < 118) & (b < 100)
    yellow = (r > 196) & (g > 142) & (b < 96) & (r > b + 110)
    violet = (b > g + 14) & (r > g + 2)
    meadow = (sheet_y > 733) & ~stones & ~road & ~p.on_sheet(*FEATHER_GRASS)
    flowers = widen(meadow & (red | yellow | violet), 1) & meadow
    p.set(flowers, 'flower')

    # The poles, from far to near, and the wires between them: as far away as a pole at that place would be.
    start_x, start_y, slope = POLE_LINE
    foot = np.maximum(708, start_y + (sheet_x - start_x) * slope)
    along = get_floor_away((foot - SHEET_TOP) / p.unit, HORIZON) * 0.985
    p.set(wire, 'built')
    p.away[wire] = along[wire]
    # No snow stays on a wire, and little on a twig.
    p.snow_late[thin] = 2
    p.snow_late[leaves] = 0.25
    # Between the low twigs the far hills show, and they are white early.
    shows_hill = leaves & (p.bare[..., 2] > p.bare[..., 0] + 14) & (p.bare @ GREY > 115)
    p.snow_late[shows_hill] = -0.45
    for left, right, top, foot_row in POLES[::-1]:
        pole = in_box(left, right, top, foot_row) & ~sky
        stand(pole, 'built', foot_row)
    arms = in_box(1066, 1424, 355, 540) & wire
    p.set(arms, 'built')

    stand(wood, 'bark', 754)
    open_leaves = leaves & bare_sky & (sheet_y < 696)
    stand(leaves, 'leaf', 754)
    p.away[poplars] = 41
    p.set(open_leaves, 'crown')

    fountain = p.on_sheet(*FOUNTAIN)
    moss = fountain & p.greens & in_box(1218, 1268, 755, 826)
    is_grass = (g > r + 2) | ((sheet_y > 822) & (b < 0.72 * r))
    stone = fountain & (~is_grass | moss | (b > r))
    stand(stone, 'rock', 836)
    p.set(moss, 'needle')
    basin = p.on_sheet(*WATER) & (b > r + 8)
    p.set(narrow(widen(clean(basin, 3), 2), 2), 'water')
    jet = p.on_sheet(*JET) & (b > r - 6) & (p.light > 0.42)
    p.set(clean(jet, 3), 'stream')

    # How the wind moves it: grass most of all.
    grass = p.has('grass', 'flower') & (sheet_y > 731)
    p.sway[grass] = np.clip(0.62 / p.away[grass], 0, 0.6)
    for left, right, top, bottom, foot_row in CLUMPS:
        clump = in_box(left, right, top, bottom) & (least > 118) & ~road & ~stones
        p.sway[widen(clump, 1)] = np.clip(1.3 / foot_of(foot_row), 0.2, 0.7)
    feathers = p.on_sheet(*FEATHER_GRASS)
    p.sway[feathers] = 0.9
    # Only the plant itself is near us, not the land that shows beside it.
    plant = clean(feathers & ((least > 125) | (g > r) | (sheet_y > 850)), 5)
    p.away[plant] = np.minimum(p.away, foot_of(925))[plant]
    p.sway[leaves & ~poplars] = 0.34

    # When each pixel turns: the flowers and the grass in patches up to 0.55, then the leaves of the tree.
    patches = 0.6 * make_noise(p.shape, 70, 14, 41) + 0.4 * make_noise(p.shape, 14, 5, 42)
    p.turn = np.clip(0.02 + 0.56 * patches, 0.04, 0.54)
    p.turn[flowers] = np.clip(0.02 + 0.3 * patches, 0.04, 0.3)[flowers]
    clumps = 0.6 * make_noise(p.shape, 24, 20, 43) + 0.4 * make_noise(p.shape, 6, 6, 44)
    p.turn[leaves] = np.clip(0.56 + 0.44 * clumps, 0.6, 0.97)[leaves]
    p.turn[wood | wire | stone | houses | rails] = 1
    p.turn[p.has('built', 'bark', 'water', 'stream')] = 1
    p.set(sky, 'sky')
