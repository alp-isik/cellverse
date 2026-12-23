"""The fjord with the lighthouse: what each part of the painting is, and where its sprites lie (see make-whole.py)."""

import numpy as np

from whole_painting import SHORE_UNITS, blur, clean, get_distance_to, widen

PAINTING = 'fjord.png'
BARE = None
HORIZON = 33
GREEN_SPRITES = ()
PARTS = {}
THINGS = 'fjord-things.png'
# A boat is as wide as it would be at a distance of 1 (see floor.js), a whale too.
SPRITES = {
    'boat0': (THINGS, (110, 15, 240, 272), 4),
    'boat45': (THINGS, (365, 15, 595, 272), 4),
    'boat90': (THINGS, (630, 15, 945, 272), 4),
    'boat135': (THINGS, (980, 15, 1175, 272), 4),
    'boat180': (THINGS, (1305, 15, 1430, 272), 4),
    'sail0': (THINGS, (120, 283, 225, 528), 5),
    'sail45': (THINGS, (395, 283, 565, 528), 5),
    'sail90': (THINGS, (670, 283, 895, 528), 5),
    'sail135': (THINGS, (990, 283, 1150, 528), 5),
    'sail180': (THINGS, (1310, 283, 1425, 528), 5),
    'eagle': (THINGS, (12, 560, 352, 728), 5.3),
    'eagleUp': (THINGS, (356, 530, 600, 758), 5.3),
    'eagleDown': (THINGS, (604, 540, 856, 768), 5.3),
    'whaleBlow': (THINGS, (125, 765, 440, 985), 6.2),
    'whaleBack': (THINGS, (570, 865, 965, 985), 6.2),
    'whaleTail': (THINGS, (1105, 820, 1400, 985), 6.2),
}
HIKERS = 'fjord-hikers.png'
POSES = ['stands', 'points', 'shades', 'down1', 'down2', 'up1', 'up2']
# The boxes of a row of poses, from left to right, and the column where each body stands.
COLUMNS = [(30, 200), (205, 450), (480, 665), (690, 865), (900, 1085), (1105, 1290), (1328, 1515)]
MIDDLES = {
    f'hiker{hiker}-{pose}': middle
    for hiker, middles in {
        'A': (113, 372, 580, 780, 986, 1206, 1426),
        'B': (113, 368, 580, 776, 983, 1206, 1426),
    }.items()
    for pose, middle in zip(POSES, middles, strict=True)
}
for hiker, (top, bottom) in {'A': (50, 485), 'B': (540, 990)}.items():
    for pose, (left, right) in zip(POSES, COLUMNS, strict=True):
        SPRITES[f'hiker{hiker}-{pose}'] = HIKERS, (left, top, right, bottom), 5.1, 1.25

# The glass of the houses and of the lighthouse: the middle of each window on the sheet.
WINDOWS = [
    *((905, 770), (917, 777), (910, 755), (950, 792), (963, 800), (1000, 808), (994, 823)),
    *((1008, 831), (1030, 832), (1055, 820), (1006, 783), (999, 771), (990, 788)),
    *((482, 303), (514, 304), (480, 330), (516, 332), (517, 355)),
]
# What stands before the water, as it is painted: the edge of the ledge in front, the hill with the stairs, a loose shape around
# its rails, the rocks beside the quay and the needles of the pine. The fog shows each step between near and far.
LEDGE = [
    *((0, 631), (20, 636), (38, 648), (50, 663), (62, 681), (72, 696)),
    *((100, 718), (112, 726), (125, 723), (145, 719), (168, 719), (190, 726)),
    *((205, 746), (213, 760), (225, 751), (240, 744), (250, 749), (258, 762)),
    *((267, 766), (280, 762), (292, 759), (318, 758), (350, 772), (362, 790)),
    *((370, 803), (378, 798), (386, 793), (395, 803), (415, 800), (432, 805)),
    *((445, 818), (458, 828), (470, 836), (485, 841), (490, 858), (500, 874)),
    *((514, 878), (520, 890), (540, 906), (560, 908), (575, 918), (585, 926)),
    *((598, 931), (600, 945), (0, 945)),
]
STAIRS = [
    *((870, 945), (885, 930), (905, 926), (935, 923), (960, 918), (985, 910)),
    *((1000, 904), (1030, 898), (1045, 890), (1060, 886), (1074, 880), (1070, 808)),
    *((1080, 758), (1090, 718), (1105, 698), (1130, 683), (1148, 683), (1150, 653)),
    *((1185, 638), (1207, 630), (1215, 643), (1230, 640), (1245, 633), (1262, 623)),
    *((1270, 615), (1273, 626), (1262, 638), (1256, 663), (1245, 658), (1225, 658)),
    *((1205, 668), (1198, 678), (1198, 718), (1232, 726), (1275, 734), (1310, 744)),
    *((1325, 752), (1345, 768), (1372, 766), (1400, 771), (1430, 768), (1452, 770)),
    *((1465, 760), (1478, 746), (1476, 728), (1482, 710), (1488, 693), (1498, 681)),
    *((1515, 670), (1537, 654), (1537, 945)),
]
RAILS = [
    *((890, 945), (935, 878), (1060, 833), (1140, 823), (1140, 658), (1240, 613)),
    *((1270, 638), (1215, 668), (1215, 693), (1350, 718), (1440, 718), (1490, 703)),
    *((1490, 778), (1400, 945)),
]
QUAY_ROCKS = [
    *((795, 945), (800, 928), (822, 906), (850, 913), (890, 886), (925, 886)),
    *((925, 918), (900, 945)),
]
PINE = [
    *((15, 583), (50, 538), (180, 533), (235, 558), (280, 583), (305, 613)),
    *((329, 626), (329, 638), (312, 652), (290, 653), (288, 662), (262, 663)),
    *((285, 688), (285, 704), (255, 713), (235, 708), (175, 678), (170, 658)),
    *((90, 638), (15, 623)),
]


# The far headlands on both sides, from far to near: how far away each one is, and its shape on the sheet. They are as
# blue as the sea before them, so no rule for colors finds them.
HEADLANDS = [
    (55, [(480, 156), (504, 156), (512, 165), (522, 171), (495, 173)]),
    (38, [(445, 156), (478, 158), (487, 170), (498, 177), (457, 181), (450, 172)]),
    (22, [(400, 156), (445, 162), (452, 177), (470, 191), (458, 194), (428, 197), (412, 182)]),
    (
        13,
        [
            (340, 160),
            (406, 163),
            (412, 185),
            (428, 200),
            (442, 213),
            (432, 217),
            (400, 221),
            (385, 223),
            (345, 176),
        ],
    ),
    (
        9,
        [
            (95, 130),
            (240, 150),
            (340, 150),
            (350, 177),
            (358, 190),
            (372, 212),
            (385, 225),
            (398, 236),
            (385, 241),
            (370, 245),
            (355, 249),
            (332, 252),
            (240, 252),
            (95, 200),
        ],
    ),
    (
        4.9,
        [
            (95, 190),
            (240, 196),
            (262, 201),
            (270, 212),
            (277, 225),
            (300, 230),
            (322, 240),
            (335, 262),
            (345, 273),
            (356, 280),
            (340, 287),
            (320, 291),
            (305, 299),
            (280, 305),
            (261, 312),
            (270, 329),
            (278, 333),
            (265, 341),
            (250, 347),
            (230, 353),
            (95, 356),
        ],
    ),
    (45, [(652, 169), (662, 162), (690, 154), (740, 150), (745, 174), (672, 174), (680, 169)]),
    (25, [(712, 187), (722, 182), (735, 170), (745, 154), (805, 150), (805, 191), (735, 190)]),
    (17, [(772, 202), (780, 198), (795, 180), (805, 158), (865, 148), (865, 205), (785, 203)]),
    (15, [(824, 208), (835, 195), (850, 180), (858, 158), (950, 148), (900, 209), (845, 209)]),
    (
        11.5,
        [
            (880, 221),
            (895, 208),
            (905, 190),
            (925, 165),
            (1000, 145),
            (1000, 190),
            (942, 229),
            (925, 227),
            (900, 226),
        ],
    ),
    (
        9.4,
        [
            (933, 236),
            (945, 222),
            (955, 205),
            (970, 180),
            (980, 162),
            (1070, 140),
            (1060, 200),
            (1001, 246),
            (985, 244),
            (965, 243),
            (945, 239),
        ],
    ),
    (
        6.4,
        [
            (980, 276),
            (992, 262),
            (1005, 232),
            (1025, 205),
            (1040, 175),
            (1060, 160),
            (1150, 130),
            (1105, 215),
            (1095, 240),
            (1060, 275),
            (1046, 286),
            (1015, 283),
            (1000, 281),
        ],
    ),
    (
        5.3,
        [
            (1033, 300),
            (1045, 287),
            (1055, 268),
            (1065, 255),
            (1095, 235),
            (1110, 240),
            (1082, 311),
            (1060, 308),
            (1045, 305),
        ],
    ),
]


def find_sky(p):
    """The sky is one light blue. The far cliffs before it are blue too, but darker."""
    blue = np.median(p.rgb[10:60, 300:900], (0, 1))
    return clean((np.abs(p.rgb - blue).max(-1) < 20) & (p.y < HORIZON + 0.4), 3)


def find_water(p):
    """The sea has one color in each row: the median of a strip in its middle."""
    middle = np.median(p.rgb[:, 680:800], 1)
    # Under the jetty the water is another one: there the last good row goes on.
    middle[690:] = middle[690]
    away = np.abs(p.rgb - middle[:, None]).max(-1)
    r, g, b = (p.rgb[..., i] for i in range(3))
    deep = (away < 34) & (b > r + 45) & (g > r + 20)
    shallow = p.on_sheet((640, 850), (790, 800), (880, 850), (985, 905), (950, 945), (640, 945))
    deep |= shallow & (g > r + 34) & (b > r + 24)
    # Shaded rock behind the pine is blue too.
    behind_pine = p.on_sheet((0, 470), (290, 470), (350, 610), (350, 800), (0, 800))
    water = clean(deep & (p.y > HORIZON) & ~behind_pine, 5)
    for _, shape in HEADLANDS:
        water &= ~p.on_sheet(*shape)
    return water


def describe(p):
    r, g, b = (p.rgb[..., i] for i in range(3))
    sky = find_sky(p)
    ledge, rocks = p.on_sheet(*LEDGE), p.on_sheet(*QUAY_ROCKS)
    wood = p.on_sheet(*RAILS) & (r > b + 45) & (r > g + 12)
    stairs = p.on_sheet(*STAIRS) | wood
    quay = p.on_sheet(
        *((790, 795), (865, 765), (893, 750), (893, 735), (925, 717), (1000, 735), (1070, 795)),
        *((1080, 845), (985, 895), (870, 830), (820, 850), (790, 830)),
    )
    tower = p.on_sheet((463, 240), (500, 200), (538, 240), (536, 375), (465, 382))
    water = find_water(p) & ~(tower & (r > 60))
    # White surf at the foot of the rocks belongs to the water: the painter's line goes, and code brings it back.
    white = (np.minimum(np.minimum(r, g), b) > 120) & (b >= r - 4)
    surf = white & widen(water, 5) & (p.y > HORIZON) & ~widen(tower, 9) & ~quay & ~stairs & ~rocks
    water |= surf
    p.take_out_dots(p.on_sheet((10, 520), (340, 520), (340, 790), (10, 790)))
    p.fix_edges(sky)
    p.fill_from_around(widen(surf, 2) & water, 3)
    p.set(p.greens, 'grass')
    pale = (np.minimum(np.minimum(r, g), b) > 150) & widen(p.greens, 2)
    pink = (r > g + 18) & (b > g + 8) & (p.light > 0.3)
    p.set((pale | pink) & ~quay & ~tower, 'flower')
    p.set(p.on_sheet((1440, 570), (1536, 560), (1536, 690), (1440, 680)) & p.greens, 'leaf')
    p.set(p.on_sheet((410, 335), (575, 335), (575, 378), (410, 378)) & p.greens & ~tower, 'leaf')
    p.set(quay | tower, 'built')
    p.set(quay & (abs(r - b) < 50) & (p.light > 0.4) & (p.y > 300), 'path')
    steps = p.on_sheet(
        *(
            (1180, 945),
            (1215, 850),
            (1285, 810),
            (1320, 785),
            (1290, 765),
            (1180, 715),
            (1160, 690),
        ),
        *(
            (1165, 665),
            (1200, 645),
            (1220, 640),
            (1235, 655),
            (1195, 690),
            (1205, 705),
            (1290, 730),
        ),
        *((1350, 770), (1360, 800), (1350, 850), (1320, 945)),
    )
    p.set(steps & ~p.greens, 'path')
    p.set(wood, 'built')
    pine = p.on_sheet(*PINE)
    p.set(clean(pine & p.greens & (g > 84), 3), 'needle')
    trunk = p.on_sheet(
        (10, 775), (40, 690), (90, 600), (320, 610), (320, 660), (200, 720), (100, 775)
    )
    p.set(trunk & (r > b + 26) & (r > g + 10), 'bark')
    p.set(water, 'water')
    p.set(sky, 'sky')
    for x, y in WINDOWS:
        box = p.on_sheet((x - 6, y - 7), (x + 6, y - 7), (x + 6, y + 7), (x - 6, y + 7))
        p.set(box & (p.light < 0.24) & (r < 80) & (r < g + 26), 'window')
    glass = p.on_sheet((481, 238), (519, 238), (518, 262), (482, 262))
    p.set(glass & ~((r > 130) & (g < 70)), 'window')
    set_distances(p, water, sky, ledge | pine & p.has('needle') | p.has('bark'), stairs, quay)
    # The shore is where land stands in the water: land with water right under it. A roof or a rock in front of the sea
    # only hides it, and gets no foam.
    roofs = p.on_sheet((885, 700), (1090, 700), (1090, 810), (885, 770))
    # The foot of the cliff with the stairs lies hidden behind the houses.
    roofs |= p.on_sheet((1060, 580), (1260, 580), (1240, 860), (1060, 860))
    feet = water & np.roll(~water & ~sky, 2, 0) & ~roofs
    shore = (
        get_distance_to(clean(surf & ~roofs, 3) | feet, round(SHORE_UNITS * p.unit))
        / p.unit
        / SHORE_UNITS
    )
    p.sway[water] = shore[water]
    p.turn[water] = np.clip(blur(surf * 1.0, 1), 0, 1)[water]
    set_wind(p, ledge, pine)
    # Nobody walks on the lighthouse rock in winter, but the wind keeps its walls bare.
    p.snow_late[tower] = 0.3
    p.snow_late[p.has('window')] = 3


def set_distances(p, water, sky, near, stairs, quay):
    """From far to near: each wall hides the foot of the one behind it."""
    land = ~sky & ~water
    p.lay_floor(water, HORIZON)
    p.away[land] = 0
    for away, shape in HEADLANDS:
        p.away[land & p.on_sheet(*shape)] = away
    left_wall = p.on_sheet(
        *(
            (0, 130),
            (75, 145),
            (110, 160),
            (135, 215),
            (165, 262),
            (205, 318),
            (240, 385),
            (275, 445),
        ),
        *((210, 455), (150, 400), (90, 360), (0, 330)),
    )
    p.away[land & left_wall] = 2.8
    rock = p.on_sheet(
        *(
            (330, 570),
            (400, 480),
            (400, 330),
            (460, 195),
            (540, 195),
            (590, 370),
            (615, 560),
            (665, 685),
        ),
        *((575, 760), (490, 640), (420, 640)),
    )
    p.away[land & rock] = 1.5
    walls = [
        ((1040, 385), (1080, 300), (1105, 210), (1140, 130), (1300, 60), (1536, 60), (1536, 165)),
        ((1100, 540), (1165, 438), (1205, 350), (1245, 268), (1330, 238), (1440, 213), (1536, 160)),
        ((1200, 630), (1240, 570), (1280, 500), (1350, 460), (1360, 400), (1395, 345), (1450, 300)),
    ]
    corner = (1536, 700), (1200, 660), (1030, 440)
    for wall, away in zip(walls, (3, 1.95, 1.15), strict=True):
        end = ((1536, 255),) if away < 1.5 else ()
        p.away[land & p.on_sheet(*wall, *end, *corner) & (p.x > 428)] = away
    p.away[land & (p.away == 0) & (p.x < 428)] = 1.25
    p.fill_distances(land)
    # Two walls that touch are one mountain: the mist must not show a line between them.
    p.soften_distances(land, 5)
    p.away[land & quay] = 1.12
    down = np.clip((p.y - 230) / 130, 0, 1)
    p.away[land & stairs] = (0.8 * (0.27 / 0.8) ** down)[land & stairs]
    p.away[land & near] = (0.42 * (0.25 / 0.42) ** down)[land & near]


def set_wind(p, ledge, pine):
    """How far the wind moves things: the tips of the heather and of the grass in front, and the needles."""
    plants = ledge & p.has('grass', 'flower')
    p.sway[plants] = np.clip((p.y[plants] - 255) / 100, 0.1, 1) * 0.5
    corner = p.on_sheet((1340, 945), (1420, 870), (1536, 830), (1536, 945)) & p.has(
        'grass', 'flower'
    )
    p.sway[corner] = 0.45
    p.sway[pine & p.has('needle')] = 0.62
    p.sway[p.has('leaf')] = 0.3
