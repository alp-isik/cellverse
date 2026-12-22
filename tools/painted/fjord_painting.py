"""The fjord with the lighthouse: what each part of the painting is, and where its sprites lie (see make-whole.py)."""

import numpy as np

from sky_sheets import CLOUD_SPRITES, GULL_SPRITES
from whole_painting import SHEET_TOP, SHORE_UNITS, blur, clean, get_distance_to, widen

PAINTING = 'fjord.png'
BARE = None
HORIZON = 33
GREEN_SPRITES = ()
PARTS = {}
THINGS = 'fjord-things.png'
# A boat is as wide as it would be at a distance of 1 (see floor.js), a whale too.
SPRITES = {
    **CLOUD_SPRITES,
    **GULL_SPRITES,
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


# Under the far cliffs: columns of the sheet, and the row where they show open water for sure.
FAR_COLUMNS = ((95, 236, 330), (236, 262, 352), (262, 455, 330), (455, 530, 196))
FAR_COLUMNS += ((650, 1032, 330), (1032, 1086, 316), (1086, 1145, 250))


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
    # The far cliffs are as blue as the sea. There it ends where the first cliff begins, seen from below.
    for left, right, bottom in FAR_COLUMNS:
        for x in range(left, right):
            column = water[: bottom - SHEET_TOP, x]
            land = np.where(~column)[0]
            column[: land[-1] + 1 if len(land) else 0] = False
    return water


def describe(p):
    r, g, b = (p.rgb[..., i] for i in range(3))
    sky = find_sky(p)
    ledge = p.on_sheet(
        *((0, 640), (40, 690), (100, 725), (170, 705), (230, 760), (300, 757), (370, 800)),
        *((440, 795), (490, 850), (560, 900), (600, 945), (0, 945)),
    )
    stairs = p.on_sheet(
        *((800, 945), (950, 890), (1060, 850), (1075, 790), (1095, 715), (1150, 690), (1150, 655)),
        *(
            (1200, 632),
            (1230, 640),
            (1290, 700),
            (1350, 740),
            (1400, 765),
            (1445, 725),
            (1490, 700),
        ),
        *((1536, 660), (1536, 945)),
    )
    quay = p.on_sheet(
        *((790, 795), (865, 765), (893, 750), (893, 735), (925, 717), (1000, 735), (1070, 795)),
        *((1080, 845), (985, 895), (870, 830), (820, 850), (790, 830)),
    )
    tower = p.on_sheet((463, 240), (500, 200), (538, 240), (536, 375), (465, 382))
    water = find_water(p) & ~(tower & (r > 60))
    # White surf at the foot of the rocks belongs to the water: the painter's line goes, and code brings it back.
    white = (np.minimum(np.minimum(r, g), b) > 120) & (b >= r - 4)
    surf = white & widen(water, 5) & (p.y > HORIZON) & ~tower & ~quay & ~stairs
    water |= surf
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
    wood = stairs & (r > b + 45) & (r > g + 12)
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
    pine = p.on_sheet(
        (10, 560), (150, 530), (335, 600), (335, 715), (170, 715), (90, 650), (10, 630)
    )
    p.set(pine & p.greens, 'needle')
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
    far = (
        p.on_sheet((95, 140), (530, 140), (530, 190), (355, 290), (230, 355), (95, 150))
    ) | p.on_sheet(
        *((650, 140), (1145, 130), (1130, 180), (1105, 215), (1085, 312), (1030, 300), (650, 190))
    )
    p.stand_on_floor(land & far & (p.x < 240), HORIZON)
    p.stand_on_floor(land & far & (p.x > 240), HORIZON)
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
