"""The rice steps: what each part of the painting is, and where its sprites lie (see make-whole.py). The bare painting is
the same place in the dry season, after the harvest."""

import numpy as np
from PIL import Image, ImageDraw

from sky_sheets import pick_clouds
from whole_painting import SHEET_TOP, clean, get_floor_away, make_noise, widen

PAINTING = 'rice-wet.png'
BARE = 'rice-dry.png'
# The steps run down to us like a floor whose horizon lies at the top of the picture. The sky ends lower: skyRow in view.js.
HORIZON = 10
GREEN_SPRITES = ('planterLow', 'planterHigh')
PARTS = {}
# The column where each body stands.
MIDDLES = {
    'planter1': 170,
    'planter2': 465,
    'planterLow': 720,
    'planterHigh': 1030,
    'farmer1': 143,
    'farmer2': 395,
    'hoeUp': 600,
    'hoeDown': 852,
    'farmerDrinks': 1370,
}
THINGS = 'rice-things.png'
# At its size 1, everything is as big as next to an adult of 60 units (34.5 units for a meter).
SPRITES = {
    'planter1': (THINGS, (85, 15, 255, 268), 4),
    'planter2': (THINGS, (420, 15, 530, 268), 4),
    'planterLow': (THINGS, (660, 75, 850, 268), 4),
    'planterHigh': (THINGS, (970, 75, 1160, 268), 4),
    'planter': (THINGS, (1290, 10, 1410, 268), 4),
    'farmer1': (THINGS, (50, 282, 230, 530), 3.95),
    'farmer2': (THINGS, (305, 282, 475, 530), 3.95),
    'hoeUp': (THINGS, (530, 282, 768, 530), 3.95),
    'hoeDown': (THINGS, (785, 305, 998, 530), 3.95),
    'farmer': (THINGS, (1105, 282, 1195, 530), 3.95),
    'farmerDrinks': (THINGS, (1305, 345, 1488, 530), 3.95),
    'buffalo1': (THINGS, (20, 570, 325, 745), 3.1),
    'buffalo2': (THINGS, (335, 570, 612, 745), 3.1),
    'buffaloGrazes': (THINGS, (628, 575, 880, 745), 3.1),
    'buffalo': (THINGS, (918, 562, 1200, 745), 3.1),
    'buffaloLies': (THINGS, (1218, 602, 1492, 745), 3.1),
    'duck1': (THINGS, (20, 855, 138, 960), 5.2),
    'duck2': (THINGS, (146, 855, 256, 960), 5.2),
    'duckSwims': (THINGS, (264, 875, 386, 938), 5.2),
    'duckPecks': (THINGS, (396, 882, 514, 955), 5.2),
    'egret': (THINGS, (528, 828, 636, 970), 4.6),
    'egretCatches': (THINGS, (636, 868, 772, 965), 4.6),
    'egretUp': (THINGS, (780, 800, 945, 945), 4.6),
    'egretDown': (THINGS, (940, 858, 1104, 962), 4.6),
    'scarecrow': (THINGS, (1106, 796, 1268, 1000), 3.4),
    'butterflyOpen': (THINGS, (1284, 870, 1400, 948), 16, 2),
    'butterflyClosed': (THINGS, (1426, 850, 1512, 944), 16, 2),
    **pick_clouds('cloudTiny', 'cloudSoft', 'cloudRagged'),
}

# The fields that are full of rice. It gets ripe before the harvest.
FIELDS = [
    [
        *((248, 470), (262, 450), (430, 450), (545, 452), (555, 465), (500, 485), (492, 503)),
        *((520, 525), (600, 540), (420, 532), (330, 508), (262, 488)),
    ],
    [
        *((430, 558), (520, 565), (592, 588), (608, 608), (598, 632), (550, 658), (470, 692)),
        *((400, 722), (300, 750), (200, 775), (165, 775), (235, 715), (300, 688), (400, 648)),
        *((468, 620), (478, 600), (465, 578)),
    ],
    [
        *((545, 555), (680, 560), (780, 575), (842, 598), (852, 612), (820, 626), (740, 646)),
        *((640, 675), (560, 695), (470, 712), (470, 702), (560, 668), (618, 640), (630, 610)),
        *((612, 582),),
    ],
    [
        *((560, 946), (575, 895), (680, 865), (790, 830), (860, 775), (930, 745), (1060, 712)),
        *((1180, 688), (1250, 650), (1264, 620), (1245, 585), (1170, 555), (1060, 530)),
        *((1180, 535), (1290, 565), (1360, 600), (1366, 630), (1330, 670), (1230, 705)),
        *((1150, 728), (1040, 760), (985, 785), (950, 825), (890, 855), (790, 885), (725, 915)),
        *((700, 946),),
    ],
    [(815, 530), (850, 518), (925, 508), (905, 525), (905, 540), (850, 548)],
    [(925, 500), (1000, 495), (990, 512), (1050, 540), (990, 545), (935, 525)],
    [(1380, 540), (1536, 558), (1536, 640), (1505, 600), (1470, 575)],
]
# The forest behind the steps, down to this line.
FOREST = [
    *((0, 395), (90, 380), (100, 340), (180, 330), (180, 290), (120, 250), (110, 190), (250, 190)),
    *((420, 255), (500, 300), (610, 345), (740, 400), (870, 455), (800, 480), (690, 530)),
    *((740, 540), (830, 515), (1000, 492), (1060, 520), (1300, 520), (1536, 552), (1536, 0)),
    *((0, 0),),
]
HILLS = [(0, 0), (0, 0), (250, 160), (420, 165), (560, 170), (900, 185), (1536, 195), (1536, 0)]
HUT = [
    *((1050, 420), (1118, 358), (1228, 362), (1282, 425), (1262, 430), (1262, 512), (1240, 512)),
    *((1170, 515), (1125, 530), (1090, 528), (1105, 480), (1066, 512), (1066, 440)),
]
WINDOWS = [
    [(1118, 432), (1150, 432), (1150, 470), (1118, 470)],
    [(1196, 430), (1220, 430), (1220, 452), (1196, 452)],
    [(1088, 432), (1106, 432), (1106, 452), (1088, 452)],
]
PALMS = [
    [(1083, 195), (1250, 195), (1250, 345), (1083, 345)],
    [(1236, 175), (1452, 175), (1452, 370), (1330, 380), (1236, 370)],
]
TRUNKS = [
    [(1164, 280), (1182, 280), (1184, 366), (1166, 366)],
    [(1322, 300), (1346, 300), (1340, 400), (1322, 512), (1290, 512), (1318, 400)],
]
# The big leaves in the corners, before all fields.
BANANAS = [
    [(0, 510), (62, 512), (62, 620), (190, 560), (190, 610), (330, 595), (325, 625), (215, 740)],
    [(0, 510), (190, 560), (330, 600), (200, 745), (395, 740), (420, 850), (500, 830), (0, 946)],
    [(0, 600), (130, 700), (240, 720), (395, 745), (420, 860), (600, 946), (0, 946)],
]
FRONT = [
    [(290, 946), (300, 860), (440, 830), (520, 835), (580, 890), (600, 946)],
    [(640, 946), (660, 895), (740, 890), (770, 946)],
    [(1400, 720), (1420, 640), (1480, 590), (1536, 585), (1536, 712)],
    [(1410, 946), (1470, 870), (1536, 860), (1536, 946)],
    [(1160, 735), (1165, 700), (1210, 675), (1270, 690), (1270, 732)],
]
# Around the middle of a crown.
RING = [(dx, dy) for dx in range(-48, 49, 8) for dy in range(-40, 41, 8)]
STACKS = [
    [(338, 444), (400, 444), (400, 496), (338, 496)],
    [(394, 476), (452, 476), (452, 528), (394, 528)],
    [(446, 456), (504, 456), (504, 506), (446, 506)],
    [(540, 582), (624, 582), (624, 648), (540, 648)],
    [(646, 578), (712, 578), (712, 632), (646, 632)],
]


def get_joined(mask, *places):
    """The parts of a mask that hang together with some places of the sheet: a crown, without the trees behind it."""
    # A picture that comes from an array cannot be painted on: its copy can.
    image = Image.fromarray((mask * 255).astype(np.uint8)).copy()
    for x, y in places:
        if image.getpixel((x, y - SHEET_TOP)) == 255:
            ImageDraw.floodfill(image, (x, y - SHEET_TOP), 100)
    return np.asarray(image) == 100


def fix_bare(p, bare):
    """Where the dry painting has sky and the green one has a leaf or a hill, the green one stays."""
    r, b = (bare[..., i].astype(int) for i in (0, 2))
    is_sky = (b > 200) & (b > r + 70) & ~p.has('sky') & (p.y < 60)
    return np.where(widen(is_sky, 1)[..., None], p.rgb, bare)


def describe(p):
    r, g, b = (p.rgb[..., i] for i in range(3))
    sheet_x, sheet_y = p.x * p.unit, p.y * p.unit + SHEET_TOP
    blue = np.median(p.rgb[8:22, 300:700], (0, 1))
    sky = (np.abs(p.rgb - blue).max(-1) < 40) & (sheet_y < 175)
    forest = p.on_sheet(*FOREST) & ~sky
    # The edge of the steps is not as straight as that line: dark leaves next to it are forest too.
    beside = widen(forest, 18) & (sheet_y < 470) & (sheet_x > 250) & (sheet_x < 880)
    forest |= beside & ~sky & (p.light < 0.34) & (b > r + 10)
    hills = p.on_sheet(*HILLS) & ~sky & forest

    def any_of(shapes):
        return np.any([p.on_sheet(*shape) for shape in shapes], 0)

    leaves = p.greens | ((g > r + 14) & (g > b - 12))
    bananas = any_of(BANANAS) & (leaves | (r > g + 60) | (p.light < 0.3))
    front = any_of(FRONT) & (leaves | (p.light < 0.3))
    water = (b > r + 44) & (b > 140) & ~forest & (sheet_y > 185)
    water |= (b > r + 44) & (b > 140) & (sheet_x < 880) & (sheet_y > 185) & (p.light > 0.5)
    water = clean(water & ~sky, 3) & ~bananas
    # The seedlings, and the thin line between them and the water.
    young = clean(widen(water, 6), 5) & ~water & p.greens & ~any_of(FIELDS) & ~bananas & ~front
    hut = p.on_sheet(*HUT) & ~(p.greens & (sheet_y > 470)) & (r > g + 6)
    hut |= p.on_sheet(*HUT) & (p.light < 0.24) & (sheet_y > 424) & (sheet_y < 512)
    # A crown is all light leaves that touch each other around its middle, with the dark ones between them.
    crowns = widen(any_of(PALMS) & p.greens & (p.light > 0.36), 1)
    middles = [(x + dx, y + dy) for x, y in ((1172, 262), (1338, 262)) for dx, dy in RING]
    palms = get_joined(crowns, *middles) & p.greens & (p.light > 0.26)
    trunks = any_of(TRUNKS) & (r > g) & ~palms

    p.fix_edges(sky)
    p.set(np.ones(p.shape, bool), 'path')
    # The grass of the dikes and all trees: what they do in the dry season is painted.
    p.set(leaves | forest | bananas | front, 'needle')
    rice = any_of(FIELDS) & p.greens & ~front & ~bananas
    p.set(rice | young, 'grass')
    p.set(trunks, 'bark')
    p.set(hut, 'built')
    p.set(any_of(WINDOWS) & hut & (p.light < 0.2), 'window')
    bloom = (r > 150) & (r > g + 80) & (r > b + 70) & ~hut & ~trunks
    p.set(clean(bloom, 3), 'flower')
    p.set(water, 'water')
    p.set(sky, 'sky')

    # How far away it all is.
    p.lay_floor(np.ones(p.shape, bool), HORIZON)
    p.away = np.minimum(p.away, 6.5)
    # The forest runs down into the valley and up again: its trees stand one behind the other.
    rows = [150, 200, 300, 330, 430, 520]
    p.away[forest] = np.interp(sheet_y, rows, [22, 15, 9.5, 8.6, 4.4, 2.4])[forest]
    # At the left, the trees stand beside the steps, and are as far away as those.
    left = forest & (sheet_x < 330)
    floor = np.minimum(get_floor_away(p.y, HORIZON), 6.5) * 0.94
    trees = np.where(
        (sheet_y > 190) & (sheet_x < 200), floor, np.interp(sheet_x, [0, 200, 330], [5.4, 5.9, 22])
    )
    p.away[left] = np.minimum(p.away, trees)[left]
    p.away[hills] = np.interp(sheet_y, [105, 150, 190], [46, 38, 20])[hills]
    p.away[hut | trunks | palms] = 2.05
    p.away[palms & (sheet_x < 1240) & (sheet_y < 350)] = 2.3
    p.away[trunks & (sheet_x < 1240)] = 2.3
    # The leaves in front stand on the ground under the picture.
    p.away[bananas] = 0.8
    p.away[front & (sheet_y > 830)] = 0.92
    p.away[any_of(FRONT[2:3]) & front] = 1.36
    p.away[any_of(FRONT[4:]) & front] = 1.32

    # How the wind moves it.
    p.sway[rice] = np.clip(0.75 / p.away[rice], 0, 0.7)
    p.sway[young] = 0.12
    p.sway[p.has('needle')] = np.clip(0.34 / p.away[p.has('needle')], 0.02, 0.3)
    p.sway[forest & p.has('needle')] = 0.1
    p.sway[palms] = 0.55
    p.sway[bananas & p.has('needle')] = 0.3
    p.sway[front & p.has('needle')] = 0.3

    # When each pixel gets dry: the water goes first, field by field, then the rice is cut, and the green fades last.
    fields = make_noise(p.shape, 150, 60, 21)
    patches = 0.6 * make_noise(p.shape, 34, 12, 22) + 0.4 * make_noise(p.shape, 9, 5, 23)
    p.turn = np.clip(0.3 + 0.62 * patches, 0.05, 0.98)
    p.turn[water | young] = np.clip(0.06 + 0.5 * fields + 0.4 * patches, 0.04, 0.96)[water | young]
    p.turn[rice] = np.clip(0.42 + 0.34 * fields + 0.24 * patches, 0.3, 0.98)[rice]
    p.turn[any_of(STACKS)] = 0.94
    p.turn[p.has('built', 'window', 'bark', 'flower')] = 1
