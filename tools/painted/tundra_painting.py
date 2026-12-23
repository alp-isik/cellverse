"""The coast of the tundra: a low headland, a big open bay and the mossy ground in front. It holds only what the Arctic and
Antarctica share. The far coasts, the icebergs, the houses, the snow and the sea ice are not in it: the place picks them.
What each part of the painting is, and where its sprites lie (see make-whole.py)."""

import numpy as np

from sky_sheets import pick_clouds
from whole_painting import (
    SHEET_TOP,
    SHORE_UNITS,
    clean,
    get_distance_to,
    get_floor_away,
    make_noise,
    widen,
)

PAINTING = 'tundra.png'
BARE = None
# The sea and the ground are one level floor.
HORIZON = 142
# The same as in src/painted/views/tundra/places.js.
HEADLAND_AWAY = 8.4
GREEN_SPRITES = ()
PARTS = {}
# The column where each body stands.
MIDDLES = {
    'fisher1': 392,
    'fisher2': 540,
    'boy1': 850,
    'boy2': 1143,
    'scientistHolds': 150,
    'balloon': 450,
    'settlement': 373,
    'station': 1147,
}
ICE = 'tundra-ice.png'
ANIMALS = 'tundra-animals.png'
PEOPLE = 'tundra-people.png'
# At its size 1, everything is as big as next to an adult of 60 units (34.5 units for a meter). The far coasts lie at their
# place in the picture, from one edge to the other.
SPRITES = {
    'fjordCoast': (ICE, (0, 34, 1536, 214), 2.4),
    'iceCoast': (ICE, (0, 270, 1536, 386), 2.4),
    'bergArch': (ICE, (26, 414, 602, 714), 2.4, 1.2),
    'bergTable': (ICE, (645, 625, 1043, 714), 2.4, 1.2),
    'bergFin': (ICE, (1088, 565, 1284, 714), 2.4, 1.2),
    'bergLow': (ICE, (1330, 668, 1510, 714), 2.4, 1.2),
    'settlement': (ICE, (36, 799, 710, 974), 0.656, 0.22),
    'station': (ICE, (797, 772, 1498, 974), 0.52, 0.18),
    'bear1': (ANIMALS, (12, 66, 305, 211), 3.05),
    'bear2': (ANIMALS, (343, 66, 592, 211), 3.05),
    'bearSmells': (ANIMALS, (618, 36, 850, 212), 3.05),
    'reindeer1': (ANIMALS, (855, 21, 1076, 211), 3.35, 1.2),
    'reindeer2': (ANIMALS, (1108, 21, 1279, 211), 3.35, 1.2),
    'reindeerGrazes': (ANIMALS, (1305, 89, 1522, 211), 3.35, 1.2),
    'muskOx': (ANIMALS, (15, 248, 295, 429), 3.6, 1.2),
    'muskOxGrazes': (ANIMALS, (314, 263, 549, 429), 3.6, 1.2),
    'whiteFox': (ANIMALS, (568, 303, 790, 413), 7.2, 2),
    'whiteFoxSleeps': (ANIMALS, (815, 324, 950, 419), 7.2, 2),
    'brownFox': (ANIMALS, (971, 308, 1182, 413), 7, 2),
    'walrus': (ANIMALS, (1204, 276, 1522, 425), 3.2),
    'seal': (ANIMALS, (18, 545, 228, 623), 4.2),
    'sealLooks': (ANIMALS, (251, 514, 445, 623), 4.2),
    'adelie': (ANIMALS, (481, 500, 557, 624), 5.1, 1.6),
    'adelie1': (ANIMALS, (586, 499, 692, 624), 5.1, 1.6),
    'adelie2': (ANIMALS, (729, 499, 833, 624), 5.1, 1.6),
    'adelieSlides': (ANIMALS, (861, 567, 1050, 625), 5.1, 1.6),
    'adelieCalls': (ANIMALS, (1071, 477, 1192, 624), 5.1, 1.6),
    'emperor': (ANIMALS, (1239, 449, 1338, 626), 4.5, 1.2),
    'emperorBows': (ANIMALS, (1392, 476, 1499, 626), 4.5, 1.2),
    'ternUp': (ANIMALS, (29, 648, 216, 833), 8, 1.6),
    'ternDown': (ANIMALS, (248, 715, 451, 842), 8, 1.6),
    'skuaFlies': (ANIMALS, (478, 684, 769, 807), 6.4, 1.4),
    'skua': (ANIMALS, (806, 699, 971, 828), 6.4, 1.4),
    'snowGooseUp': (ANIMALS, (1028, 650, 1232, 815), 6),
    'snowGooseDown': (ANIMALS, (1277, 717, 1502, 842), 6),
    'humpback': (ANIMALS, (40, 924, 497, 1001), 1.9, 0.8),
    'fluke': (ANIMALS, (518, 870, 777, 1001), 1.9, 0.8),
    'orca': (ANIMALS, (821, 861, 1124, 1001), 2.2, 0.8),
    'beluga': (ANIMALS, (1187, 945, 1506, 1001), 3.4, 0.8),
    'woman1': (PEOPLE, (34, 41, 179, 260), 3.7, 1.5),
    'woman2': (PEOPLE, (203, 40, 266, 259), 3.7, 1.5),
    'fisher1': (PEOPLE, (321, 33, 462, 260), 3.7, 1.5),
    'fisher2': (PEOPLE, (495, 32, 599, 260), 3.7, 1.5),
    'boy1': (PEOPLE, (615, 87, 903, 260), 3.7, 1.5),
    'boy2': (PEOPLE, (937, 85, 1170, 259), 3.7, 1.5),
    'scientist1': (PEOPLE, (1241, 42, 1381, 260), 3.7, 1.5),
    'scientist2': (PEOPLE, (1410, 38, 1488, 259), 3.7, 1.5),
    'scientistHolds': (PEOPLE, (103, 292, 188, 550), 3.7, 1.5),
    'balloon': (PEOPLE, (369, 300, 532, 542), 2.7, 1.1),
    'snowmobile': (PEOPLE, (624, 323, 1000, 537), 3.7, 1.4),
    'snowVehicle': (PEOPLE, (1085, 307, 1460, 540), 2.4),
    'sled1': (PEOPLE, (19, 588, 719, 740), 3.2, 1.1),
    'sled2': (PEOPLE, (792, 588, 1507, 746), 3.2, 1.1),
    'motorBoat': (PEOPLE, (169, 808, 603, 976), 2, 0.6),
    'plane': (PEOPLE, (861, 804, 1333, 981), 2.4),
    **pick_clouds('cloudTiny', 'cloudSoft', 'cloudRagged', 'streakLong', 'streakMiddle'),
}

# The first row of the sea.
SEA_TOP = 419
# The water of the bay lies inside this line, and all land outside of it.
BAY = [
    *(
        (400, 418),
        (470, 436),
        (540, 448),
        (612, 482),
        (480, 498),
        (380, 516),
        (322, 552),
        (310, 590),
    ),
    *((330, 620), (400, 655), (520, 680), (700, 706), (900, 716), (1100, 712), (1300, 700)),
    *((1440, 688), (1536, 678), (1536, 418)),
]
POOL = [
    *(
        (536, 832),
        (600, 804),
        (700, 799),
        (812, 803),
        (820, 814),
        (745, 838),
        (692, 850),
        (600, 843),
    ),
]
TERRACE = [(20, 450), (90, 440), (330, 441), (470, 448), (400, 474), (200, 482), (60, 478)]
BEACH = [
    *(
        (150, 578),
        (240, 540),
        (310, 530),
        (320, 560),
        (300, 580),
        (340, 620),
        (400, 650),
        (330, 660),
    ),
    *((250, 640), (180, 610)),
]
# The boulders in front: their outline, and the row of their foot.
BOULDERS = [
    (
        [
            *((1220, 850), (1230, 800), (1260, 742), (1308, 692), (1356, 677), (1402, 674)),
            *((1452, 690), (1492, 730), (1516, 780), (1526, 832), (1520, 862), (1240, 862)),
        ],
        880,
    ),
    (
        [
            *((1055, 896), (1072, 852), (1108, 797), (1148, 762), (1188, 750), (1226, 751)),
            *((1242, 764), (1216, 830), (1192, 880), (1140, 902), (1080, 904)),
        ],
        905,
    ),
    (
        [
            *((1257, 902), (1290, 856), (1340, 826), (1400, 815), (1462, 816), (1512, 836)),
            *((1536, 862), (1536, 902), (1480, 917), (1340, 920), (1268, 914)),
        ],
        918,
    ),
]


def describe(p):
    r, g, b = (p.rgb[..., i] for i in range(3))
    sheet_x, sheet_y = p.x * p.unit, p.y * p.unit + SHEET_TOP
    least = np.minimum(np.minimum(r, g), b)

    def in_box(left, right, top, bottom):
        return (sheet_x > left) & (sheet_x < right) & (sheet_y > top) & (sheet_y < bottom)

    sky = (sheet_y < SEA_TOP) & (b > 225) & (r < 150)
    sky = clean(sky, 3) | (sheet_y < 340)
    p.fix_edges(sky)

    everything = np.ones(p.shape, bool)
    p.set(everything, 'grass')
    p.lay_floor(everything, HORIZON)
    is_blue = (b > r + 44) & (b > g + 14)
    water = p.on_sheet(*BAY) & is_blue & ~sky
    water = clean(water, 5)
    p.set(water, 'water')
    # A city on the far shore stands behind all of it.
    p.away[water] = np.minimum(p.away, 38)[water]
    # The headland is one thing: an iceberg or a boat behind its tip is hidden by it.
    headland = (sheet_y < 484) & ~sky & ~water
    p.away[headland] = np.minimum(p.away, HEADLAND_AWAY)[headland]

    pool = clean(p.on_sheet(*POOL) & is_blue, 3)
    p.set(pool, 'stream')

    # The white heads of the cotton grass.
    white = (least > 168) & (r < g + 26) & (b > g - 40)
    tufts = widen(clean((in_box(745, 1115, 760, 905) | in_box(415, 470, 775, 815)) & white, 3), 1)

    # The flowers of summer.
    yellow = (r > 200) & (g > 160) & (b < 90) & (sheet_y > 700)
    violet = (r > g + 14) & (b > g + 20) & (b > 96) & (sheet_y > 820)
    small = widen(clean(yellow | violet, 3), 2)
    for outline, _ in BOULDERS:
        small &= ~p.on_sheet(*outline)
    flowers = tufts | small

    # Bare rock and stones: grey, violet or with orange lichen.
    is_stone = ((b > g - 10) & (least > 40)) | ((r > 180) & (r > g + 60))
    stones = clean(is_stone & ~water & ~sky & ~pool & ~flowers, 5) & ~flowers
    p.set(stones, 'rock')
    gravel = (p.on_sheet(*TERRACE) | p.on_sheet(*BEACH)) & stones
    p.set(gravel, 'path')

    # The low shrubs between the moss turn red in autumn, in patches.
    patches = 0.6 * make_noise(p.shape, 46, 14, 61) + 0.4 * make_noise(p.shape, 12, 6, 62)
    heath = p.has('grass') & (sheet_y > 500) & (patches > 0.47)
    p.set(heath, 'leaf')

    # When a flower is gone, the grass beside it shows.
    p.set(widen(flowers, 16) & p.has('leaf'), 'grass')
    p.set(flowers, 'flower')

    for outline, foot in BOULDERS:
        boulder = p.on_sheet(*outline)
        p.set(boulder & ~(p.greens & (g > b + 60)), 'rock')
        p.away[boulder] = float(get_floor_away((foot - SHEET_TOP) / p.unit, HORIZON)) * 0.985
        p.snow_late[boulder] = 0.05

    # The wind moves the low plants a bit, and the cotton grass more.
    plants = p.has('grass', 'leaf', 'flower') & (sheet_y > 520)
    p.sway[plants] = np.clip(0.22 / p.away[plants], 0, 0.22)
    drift = in_box(745, 1115, 760, 905) & ~p.has('rock')
    high = np.clip((905 - sheet_y) / 120, 0, 1)
    p.sway[drift] = (0.15 + 0.45 * high)[drift]

    # When each plant turns, from the first ones to the last.
    p.turn = np.clip(0.05 + 0.9 * make_noise(p.shape, 30, 14, 63), 0.05, 0.95)
    # How far the shore is from each pixel of the bay.
    land = ~water & ~sky
    # The bay goes on past the right edge of the picture.
    # The boulders stand before it, and no wave breaks on them.
    for outline, _ in BOULDERS:
        land &= ~widen(p.on_sheet(*outline), 6)
    wide = np.concatenate([land, land[:, ::-1]], 1)
    shore = get_distance_to(wide, round(SHORE_UNITS * p.unit))[:, : p.shape[1]]
    shore = shore / p.unit / SHORE_UNITS
    p.sway[water] = shore[water]
    p.turn[water] = 0
    p.sway[pool] = 0
    # The wet stones at the water are the first to get ice and snow.
    wet = ~water & ~sky & widen(water, 9) & (sheet_y > 500)
    p.snow_late[wet] = -0.45
    p.set(sky, 'sky')
