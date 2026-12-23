"""The mountain valley with the waterfall: what each part of the painting is, and where its sprites lie (see
make-whole.py)."""

import numpy as np

from sky_sheets import pick_clouds
from whole_painting import SHEET_TOP, clean, get_floor_away, narrow, set_across, widen

PAINTING = 'valley.png'
BARE = None
# The slope runs up from us like a floor whose horizon lies over the picture.
HORIZON = 23
GREEN_SPRITES = ()
PARTS = {}
MIDDLES = {'skiTurnsLeft': 420, 'skiTurnsRight': 800, 'skiGlides': 140}
THINGS = 'valley-things.png'
# At its size 1, everything is as big as next to an adult of 60 units.
SPRITES = {
    'cowGrazes': (THINGS, (35, 65, 305, 240), 3.05),
    'cowLooks': (THINGS, (335, 55, 595, 240), 3.05),
    'cowWalks1': (THINGS, (625, 60, 925, 240), 3.05),
    'cowWalks2': (THINGS, (945, 60, 1220, 240), 3.05),
    'cowLies': (THINGS, (1260, 90, 1510, 240), 3.05),
    'horseWalks1': (THINGS, (30, 295, 310, 490), 2.9),
    'horseWalks2': (THINGS, (340, 295, 610, 490), 2.9),
    'marmotSits': (THINGS, (935, 340, 1045, 470), 6.4, 2),
    'marmotRuns': (THINGS, (1100, 380, 1275, 470), 6.4, 2),
    'marmotLies': (THINGS, (1320, 400, 1500, 470), 6.4, 2),
    'skiGlides': (THINGS, (30, 550, 280, 745), 3.1),
    'skiTurnsLeft': (THINGS, (325, 560, 590, 745), 3.1),
    'skiTurnsRight': (THINGS, (630, 550, 895, 745), 3.1),
    'paraglider': (THINGS, (1225, 520, 1485, 745), 4),
    'ibex': (THINGS, (45, 780, 235, 990), 4.1),
    'ibexEats': (THINGS, (575, 830, 790, 990), 4.1),
    'eagle': (THINGS, (855, 825, 1205, 955), 5.3),
    'eagleTurns': (THINGS, (1240, 770, 1500, 985), 5.3),
    **pick_clouds('cloudTiny', 'cloudSoft', 'cloudRagged'),
}

STREAM = [
    *((262, 741), (372, 741), (362, 780), (330, 800), (300, 830), (262, 880), (240, 946), (0, 946)),
    *((0, 915), (50, 890), (130, 845), (180, 825), (196, 785), (270, 768)),
]
HUT = [
    *((1300, 262), (1334, 233), (1387, 235), (1387, 222), (1405, 222), (1405, 238), (1434, 266)),
    *((1426, 268), (1425, 294), (1311, 296), (1311, 268)),
]
BOULDER = [
    *((1082, 860), (1110, 790), (1155, 715), (1212, 650), (1290, 617), (1380, 619), (1470, 648)),
    *((1536, 700), (1536, 945), (1100, 945)),
]
# Where the ground begins under the 2 walls: the meadow, the pool, and the green slope with the path.
GROUND = [
    *((0, 622), (25, 626), (42, 640), (55, 648), (100, 660), (150, 688)),
    *((200, 706), (262, 741), (365, 742), (395, 746), (400, 752), (406, 744)),
    *((418, 735), (445, 734), (449, 730), (452, 721), (470, 712), (488, 712)),
    *((500, 719), (505, 713), (518, 708), (524, 706), (530, 690), (540, 678)),
    *((552, 666), (564, 662), (576, 656), (592, 651), (610, 650), (622, 654)),
    *((632, 642), (640, 634), (652, 624), (730, 590), (850, 530), (960, 442)),
    *((1060, 395), (1140, 335), (1200, 290), (1280, 225), (1340, 170), (1400, 158)),
    *((1536, 118),),
]
# The spruces that stand before the walls, loose around them.
LEFT_SPRUCES = [
    *((0, 513), (25, 520), (60, 556), (105, 578), (150, 613), (190, 643)),
    *((220, 660), (252, 683), (262, 743), (0, 698)),
]
RIGHT_SPRUCES = [
    *((368, 758), (370, 718), (386, 686), (415, 698), (432, 656), (446, 656)),
    *((458, 672), (474, 676), (484, 692), (496, 696), (500, 718), (450, 758)),
]
PATH = [
    *((515, 835), (600, 760), (585, 730), (800, 650), (990, 560), (965, 535), (1040, 500)),
    *((1010, 440), (1160, 390), (1125, 355), (1250, 315), (1285, 325), (1280, 395), (1160, 430)),
    *((1225, 470), (1210, 490), (1110, 520), (1175, 565), (1100, 600), (720, 725), (800, 770)),
    *((600, 830), (520, 845)),
]
# The far peak and the end of the valley, between the 2 walls.
GAP = [
    *(
        (630, 300),
        (880, 300),
        (872, 372),
        (845, 402),
        (795, 486),
        (772, 512),
        (742, 492),
        (700, 412),
    ),
    *((650, 376),),
]
FLOWERS = [
    [(850, 760), (1110, 760), (1100, 860), (1200, 870), (1215, 946), (850, 946)],
    [(1235, 830), (1340, 830), (1350, 735), (1536, 735), (1536, 946), (1235, 946)],
]


def describe(p):
    r, g, b = (p.rgb[..., i] for i in range(3))
    sheet_x, sheet_y = p.x * p.unit, p.y * p.unit + SHEET_TOP
    blue = np.median(p.rgb[10:200, 520:900], (0, 1))
    fall = p.on_sheet((243, 183), (274, 183), (287, 330), (301, 745), (258, 745), (250, 400))
    fall &= (b > 150) & (p.light > 0.46)
    run = p.on_sheet((190, 138), (222, 138), (270, 180), (250, 192), (196, 155)) & (b > 185)
    pale = np.minimum(np.minimum(r, g), b) > 175
    stream = p.on_sheet(*STREAM) & (((b > r + 34) & (g > r + 14)) | (pale & (b > r - 6)))
    water = clean(stream | fall | run, 3)
    line = np.interp(sheet_x, *zip(*GROUND, strict=True))
    ground = sheet_y > line
    # Along that line, bushes belong to the ground, and dark blue rock to the wall behind.
    ground |= (sheet_y > line - 34) & widen(p.greens, 4) & (sheet_x > 652)
    ground &= ~((sheet_y < line + 44) & (b > r + 22) & (p.light < 0.42) & (sheet_x > 652))
    # The line runs a bit over the boulders: the wall between is far bluer than their shade.
    ground &= ~((np.abs(sheet_x - 492) < 162) & (sheet_y < line + 14) & (b > r + 60))
    # The dark gaps in a bush are as near as its leaves, or fog fills them and tears the bush apart.
    ground |= (
        narrow(widen(ground, 9), 9) & (sheet_x > 630) & (sheet_x < 800) & (sheet_y > line - 60)
    )
    # The snow and the ice of the far peak are nearly as blue as the sky.
    likeness = np.where(sheet_y > 300, 9, 26)
    sky = (np.abs(p.rgb - blue).max(-1) < likeness) & (sheet_y < 420) & ~water
    # One blue dot in its snow is no hole.
    sky = clean(sky, 5) & ~((np.abs(sheet_x - 837) < 9) & (np.abs(sheet_y - 397) < 9))
    p.fix_edges(sky)

    p.set(p.greens, 'grass')
    dark = p.greens & (p.light < 0.42) & (g > r * 1.12)
    spruces = p.on_sheet((0, 385), (150, 470), (255, 640), (255, 735), (0, 735))
    spruces |= p.on_sheet((365, 740), (430, 655), (480, 680), (480, 725), (380, 755))
    spruces |= p.on_sheet((110, 80), (140, 80), (140, 110), (110, 110))
    p.set(dark & spruces, 'needle')
    # Their shaded side is nearly black, but not blue like the wall behind.
    trees = p.on_sheet(*LEFT_SPRUCES) | p.on_sheet(*RIGHT_SPRUCES)
    trees = clean(trees & (p.greens | (b < g + 18)), 5) & ~ground & ~water
    p.set(trees, 'needle')
    bloom = np.any([p.on_sheet(*shape) for shape in FLOWERS], 0)
    colorful = (r > g + 16) & (b > g + 4)
    p.set(bloom & (colorful | (pale & (sheet_y > 820))), 'flower')
    tan = (r > b + 28) & (r > g + 14) & (p.light > 0.5)
    p.set(clean(p.on_sheet(*PATH) & tan, 3), 'path')
    hut = p.on_sheet(*HUT)
    p.set(hut & ~p.greens, 'built')
    p.snow_late[hut & (p.light > 0.5)] = -0.4
    glass = p.on_sheet((1376, 270), (1391, 270), (1391, 284), (1376, 284))
    glass |= p.on_sheet((1398, 270), (1410, 270), (1410, 284), (1398, 284))
    p.set(glass & (b > r + 14), 'window')
    p.set(
        p.on_sheet((722, 444), (795, 444), (795, 484), (722, 484)) & ~p.greens & (r > 120), 'built'
    )
    p.set(water, 'stream')
    p.set(sky, 'sky')

    # How far away it all is. The 2 walls run away from us to the far peak.
    p.away[:] = 9 * (24 / 9) ** np.clip(sheet_x / 760, 0, 1)
    right = sheet_x > 725
    p.away[right] = (20 * (7 / 20) ** np.clip((sheet_x - 730) / 800, 0, 1))[right]
    p.away[p.on_sheet(*GAP)] = 34
    p.lay_floor(ground | stream, HORIZON)
    p.away[ground] = np.minimum(p.away[ground], 9)
    # The spruces at the foot of the wall. The ones on its ledges are as far as the wall.
    p.away[trees] = 2.2
    p.away[hut] = get_floor_away((294 - SHEET_TOP) / p.unit, HORIZON)
    p.away[p.on_sheet(*BOULDER)] = 0.72
    # The lupins and daisies stand before the boulder.
    near = bloom & (p.greens | p.has('flower'))
    p.away[near & p.on_sheet(*BOULDER)] = 0.62
    p.away[fall | run] = 12.8

    # Grass and flowers move the more, the nearer they are.
    plants = p.has('grass', 'flower') & ground
    p.sway[plants] = np.clip(0.5 / p.away[plants], 0, 0.8)
    p.sway[near] = np.clip((946 - sheet_y[near]) / 150, 0.1, 0.9)
    p.sway[p.has('needle')] = 0.16
    set_across(p, water)
