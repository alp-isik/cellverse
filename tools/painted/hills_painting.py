"""The dry hills with the village, the windmill and the old olive tree: what each part of the painting is, and where its
sprites lie (see make-whole.py). The bare painting is the same place in high summer."""

import numpy as np

from sky_sheets import CLOUD_SPRITES
from whole_painting import SHEET_TOP, blur, clean, get_floor_away, make_noise, narrow, widen

PAINTING = 'hills-green.png'
BARE = 'hills-gold.png'
# The terrace and the valley are one level floor. The hills stand on its far end.
HORIZON = 148
GREEN_SPRITES = ()
PARTS = {}
# The column where each body stands.
MIDDLES = {
    'beatsHigh': 116,
    'beatsLow': 370,
    'picksLow': 640,
    'picksHigh': 912,
    'shepherd1': 140,
    'shepherd2': 385,
    'shepherdLeans': 606,
}
PEOPLE = 'hills-people.png'
ANIMALS = 'hills-animals.png'
# At its size 1, everything is as big as next to an adult of 60 units (34.5 units for a meter).
SPRITES = {
    'beatsHigh': (PEOPLE, (60, 5, 275, 365), 4.4, 2),
    'beatsLow': (PEOPLE, (315, 80, 562, 365), 4.4, 2),
    'picksLow': (PEOPLE, (550, 140, 800, 365), 4.4, 2),
    'picksHigh': (PEOPLE, (825, 140, 1090, 365), 4.4, 2),
    'crates': (PEOPLE, (1145, 180, 1300, 360), 5, 2),
    'sack': (PEOPLE, (1340, 170, 1490, 360), 5.2, 2),
    'net': (PEOPLE, (15, 485, 625, 610), 3.7, 2),
    'friendsPlay': (PEOPLE, (640, 395, 1035, 660), 5.7, 2),
    'friendsLaugh': (PEOPLE, (1075, 390, 1490, 660), 5.7, 2),
    'shepherd1': (PEOPLE, (30, 675, 265, 985), 4.65, 2),
    'shepherd2': (PEOPLE, (320, 675, 460, 985), 4.65, 2),
    'shepherdLeans': (PEOPLE, (550, 675, 680, 985), 4.65, 2),
    'tractor': (PEOPLE, (725, 680, 1495, 985), 3.9),
    'sheep1': (ANIMALS, (20, 115, 220, 262), 4.95),
    'sheep2': (ANIMALS, (252, 118, 436, 262), 4.95),
    'sheepGrazes': (ANIMALS, (458, 132, 632, 262), 4.95),
    'sheepLies': (ANIMALS, (668, 150, 855, 262), 4.95),
    'goat1': (ANIMALS, (885, 100, 1085, 264), 4.4),
    'goat2': (ANIMALS, (1115, 100, 1308, 264), 4.4),
    'goatClimbs': (ANIMALS, (1355, 16, 1525, 264), 4.4),
    'dog1': (ANIMALS, (18, 342, 256, 510), 4.8, 2),
    'dog2': (ANIMALS, (286, 342, 503, 510), 4.8, 2),
    'dogLies': (ANIMALS, (508, 378, 735, 510), 4.8, 2),
    'stork': (ANIMALS, (760, 300, 916, 510), 5.4),
    'storkCatches': (ANIMALS, (930, 370, 1100, 510), 5.4),
    'storkFlies': (ANIMALS, (1198, 278, 1524, 498), 6.2),
    'sails': (ANIMALS, (12, 518, 330, 840), 6.4),
    'hoopoe': (ANIMALS, (340, 590, 505, 750), 12, 2),
    'hoopoePecks': (ANIMALS, (518, 655, 715, 750), 12, 2),
    'swallowUp': (ANIMALS, (748, 570, 926, 732), 14, 2),
    'swallowDown': (ANIMALS, (952, 638, 1130, 760), 14, 2),
    'butterflyOpen': (ANIMALS, (1172, 618, 1342, 733), 22, 3),
    'butterflyClosed': (ANIMALS, (1377, 603, 1490, 723), 22, 3),
    'tortoise1': (ANIMALS, (52, 857, 286, 988), 21, 3),
    'tortoise2': (ANIMALS, (368, 857, 588, 988), 21, 3),
    'cat': (ANIMALS, (656, 788, 808, 995), 12, 3),
    'catWashes': (ANIMALS, (906, 820, 1075, 990), 12, 3),
    'catSleeps': (ANIMALS, (1110, 888, 1475, 990), 12, 3),
    **CLOUD_SPRITES,
}

# The line where the far hills meet the sky, from left to right.
RIDGE = [
    *((0, 289), (60, 290), (150, 286), (180, 276), (240, 262), (270, 254), (330, 268), (390, 285)),
    *((440, 290), (830, 296), (900, 288), (1000, 280), (1080, 272), (1180, 268), (1300, 276)),
    *((1430, 282), (1536, 284)),
]
VILLAGE_HILL = [
    *((0, 480), (0, 430), (40, 418), (110, 425), (150, 395), (210, 385), (280, 345), (340, 325)),
    *((380, 288), (440, 262), (500, 232), (560, 228), (560, 130), (680, 130), (680, 230)),
    *((760, 262), (850, 306), (960, 345), (1000, 480)),
]
MILL = [(560, 130), (680, 130), (680, 246), (560, 246)]
CROWN = [
    *((868, 436), (908, 432), (922, 398), (925, 376), (962, 352), (966, 338), (1000, 296)),
    *((1090, 290), (1100, 225), (1250, 205)),
    *((1460, 225), (1440, 320), (1536, 300), (1536, 545), (1490, 580), (1380, 585), (1290, 590)),
    *((1230, 580), (1160, 560), (1100, 562), (1040, 574), (1004, 580), (986, 594), (955, 584)),
    *((920, 562), (912, 520), (898, 486), (868, 476)),
]
# The trunk with its roots, up to where the branches part.
TRUNK = [
    *((1040, 480), (1130, 480), (1180, 590), (1200, 598), (1235, 545), (1290, 520), (1290, 480)),
    *((1400, 480), (1410, 525), (1330, 545), (1290, 575), (1280, 625), (1245, 645), (1248, 690)),
    *((1268, 740), (1320, 780), (1335, 795), (1290, 802), (1250, 812), (1100, 815), (1085, 805)),
    *((1048, 802), (1060, 785), (1105, 760), (1120, 730), (1118, 700), (1140, 640), (1135, 590)),
    *((1090, 565), (1040, 550)),
]
WALLS = [
    [(0, 676), (200, 672), (240, 700), (350, 690), (400, 668), (622, 672), (622, 748), (0, 752)],
    [(728, 670), (1536, 668), (1536, 742), (1010, 745), (728, 742)],
]
OLEANDER = [
    *((185, 640), (240, 620), (320, 600), (372, 640), (380, 690), (372, 720), (350, 752)),
    *((280, 770), (215, 765), (190, 720)),
]
CORNER = [
    *((1262, 900), (1290, 860), (1345, 835), (1370, 822), (1405, 795), (1450, 790), (1500, 775)),
    *((1536, 800), (1536, 946), (1270, 946)),
]
LANE = [
    *(
        (450, 946),
        (480, 885),
        (540, 830),
        (590, 770),
        (625, 740),
        (615, 690),
        (560, 660),
        (470, 640),
    ),
    *(
        (458, 615),
        (500, 585),
        (560, 575),
        (585, 560),
        (550, 545),
        (555, 520),
        (600, 500),
        (650, 485),
    ),
    *(
        (640, 475),
        (590, 460),
        (620, 458),
        (680, 480),
        (690, 500),
        (600, 530),
        (615, 560),
        (520, 590),
    ),
    *((520, 625), (640, 660), (720, 710), (730, 745), (715, 800), (790, 850), (880, 946)),
]
VINEYARD = [(765, 625), (800, 600), (1100, 572), (1150, 600), (1140, 670), (900, 682)]
WHEAT = [(655, 540), (960, 538), (1115, 550), (1100, 580), (780, 602), (700, 580)]
# The trees of the valley: left, right, top and foot.
OLIVES = [
    *((0, 40, 485, 552), (30, 92, 497, 560), (78, 125, 487, 520), (122, 172, 490, 540)),
    *((165, 217, 490, 542), (72, 176, 520, 602), (190, 308, 532, 618), (0, 82, 555, 656)),
    *((220, 277, 484, 535), (272, 342, 505, 560), (337, 396, 522, 580), (350, 397, 490, 525)),
    *((557, 612, 578, 637), (602, 714, 558, 645), (700, 768, 610, 673), (593, 632, 520, 550)),
    *((620, 666, 532, 562), (704, 760, 486, 533), (758, 802, 484, 530), (800, 868, 486, 540)),
    *((866, 912, 490, 535), (1285, 1378, 580, 652), (1366, 1412, 563, 610)),
    *((1386, 1487, 577, 658), (1472, 1534, 560, 613), (1488, 1536, 595, 668)),
]
CYPRESSES = [
    *((396, 458, 384, 672), (462, 482, 524, 620), (482, 512, 463, 594), (514, 530, 513, 580)),
    *((530, 551, 466, 546), (564, 581, 466, 524), (596, 610, 468, 514), (625, 636, 460, 505)),
]
# The middle of each window that has a lamp behind it.
WINDOWS = [
    *(
        (650, 212),
        (508, 317),
        (549, 317),
        (401, 341),
        (441, 341),
        (327, 358),
        (623, 329),
        (413, 389),
    ),
    *(
        (451, 391),
        (656, 364),
        (677, 364),
        (285, 420),
        (369, 449),
        (388, 449),
        (490, 420),
        (644, 403),
    ),
    *((694, 431), (719, 432), (764, 399), (804, 399), (829, 400), (258, 419)),
]


def fill_low_hills(rgb):
    """Behind the old tree, the painter left a flat blue patch under the far hills. The slopes with olive groves from the
    left side of the picture go on there."""
    r, g, b = (rgb[..., i].astype(float) for i in range(3))
    blue = (b > r + 38) & (b > g + 18) & (g > 110)
    y, x = np.mgrid[: rgb.shape[0], : rgb.shape[1]]
    top = 402 - SHEET_TOP + 7 * np.sin(x / 61) + 4 * np.sin(x / 23)
    hole = widen(blue & (x > 1040) & (y > top) & (y < 545 - SHEET_TOP), 1)
    hole &= b > r
    # The green hill at the left, mirrored at its right end when it is not wide enough.
    from_x = np.abs((x - 1040 + 150) % 300 - 150)
    from_y = np.clip(y - (402 - 334), 334 - SHEET_TOP, 424 - SHEET_TOP)
    # Under them, the same slopes again, from another place.
    deep = y > 484 - SHEET_TOP
    from_y = np.where(deep, y - (484 - 340), from_y)
    from_x = np.where(deep, np.abs((x - 1100) % 300 - 150), from_x)
    slope = rgb[from_y, from_x].astype(float)
    # Farther away than there, so a bit paler and bluer.
    slope = slope * 0.78 + np.array([120, 170, 205]) * 0.22
    return np.where(hole[..., None], slope, rgb).astype(rgb.dtype)


def fix_bare(p, bare):
    return fill_low_hills(bare)


def describe(p):
    p.rgb = fill_low_hills(p.rgb)
    # One poppy stands between the stones in the corner, with no grass beside it to show when it is gone.
    top, left = 884 - SHEET_TOP, 1494
    p.rgb[top : top + 48, left:] = p.rgb[top : top + 48, 1010:1052]
    r, g, b = (p.rgb[..., i] for i in range(3))
    sheet_x, sheet_y = p.x * p.unit, p.y * p.unit + SHEET_TOP

    def any_of(shapes):
        return np.any([p.on_sheet(*shape) for shape in shapes], 0)

    def foot_of(row):
        """How far away a thing is that stands on this row of the sheet."""
        return float(get_floor_away((row - SHEET_TOP) / p.unit, HORIZON))

    ridge = np.interp(sheet_x, *zip(*RIDGE, strict=True))
    blue = np.median(p.rgb[10:60, 100:500], (0, 1))
    village = p.on_sheet(*VILLAGE_HILL)
    mill = p.on_sheet(*MILL)
    sky = (np.abs(p.rgb - blue).max(-1) < 24) & (sheet_y < ridge + 3)
    sky = np.where(sheet_x > 1080, sky, clean(sky, 5))
    # Between the twigs, some sky is in every pixel.
    sky |= (sheet_x > 940) & (sheet_y < ridge - 4) & (b > r + 34) & (b > g + 12)
    crown_area = p.on_sheet(*CROWN) & ~sky
    gray = (b > 0.5 * g) & (b < g * 1.02) & (np.abs(r - g) < 46) & (b < r + 26)
    leaves = crown_area & ((gray & (g > 40)) | (p.light < 0.27))
    # At its left, dark bushes stand behind it: only what touches a light leaf is a leaf.
    before_hill = (sheet_x < 985) & (sheet_y < 480)
    light_leaves = clean(crown_area & gray & (b > 0.62 * g) & (g > 90), 3)
    leaves &= ~before_hill | light_leaves | (widen(light_leaves, 3) & (p.light < 0.4) & (g > b - 4))
    trunk = p.on_sheet(*TRUNK) & ~p.greens & ~sky
    twigs = (
        crown_area & (r > g + 6) & (g > b) & (p.light < 0.6) & (sheet_y < 560) & (sheet_x > 1000)
    )
    wood = clean(trunk, 3) | twigs
    leaves &= ~trunk
    # Single dark pixels between them are leaves too, or the fog shines through.
    holes = narrow(widen(leaves | wood, 1), 1) & crown_area & ~trunk & ~twigs
    leaves |= holes & (b < g + 6) & (~before_hill | (p.light < 0.42))
    red = (r > 175) & (g < 105) & (b < 90) & (sheet_y > 610)
    walls = any_of(WALLS) & ~p.greens & ~wood & ~(widen(red, 2) & (sheet_y > 700))
    lane = clean(p.on_sheet(*LANE) & (r > g + 8) & (p.light > 0.45), 5)
    far = (sheet_y < 480) & ~village & ~sky & ~leaves & ~wood
    low_hills = (sheet_x > 1000) & (sheet_y < 540) & ~sky & ~leaves & ~wood & ~(b < 0.6 * g)
    far |= low_hills

    p.fix_edges(sky)
    p.set(np.ones(p.shape, bool), 'grass')
    dark = p.greens & (p.light < 0.4)
    p.set(village & ~p.greens, 'built')
    p.set(village & ~p.greens & (np.abs(r - g) < 14) & (np.abs(g - b) < 26), 'rock')
    p.set(village & dark, 'needle')
    p.set(mill & ~sky, 'built')
    p.set(far, 'grass')
    valley = (sheet_y > 470) & ~village & ~far
    p.set(valley & (r > g + 6) & (p.light > 0.4), 'rock')
    p.set(any_of([VINEYARD]), 'needle')
    p.set(lane, 'path')
    p.set(walls, 'rock')

    # How far away it all is.
    p.lay_floor(np.ones(p.shape, bool), HORIZON)
    p.away = np.minimum(p.away, 12)
    p.away[village] = 13
    # Whole slopes, not single trees: a city stands between them.
    blueness = blur(np.clip(b - r, -60, 90), 7)
    p.away[far] = np.select([blueness > 46, blueness > 8], [48, 36], 24)[far]
    p.away[walls] = foot_of(748)

    trees = np.zeros(p.shape, bool)
    for shapes, is_leaf in (
        (OLIVES, (gray & (b > 0.62 * g)) | (p.light < 0.3)),
        (CYPRESSES, p.greens & (p.light < 0.5)),
    ):
        for left, right, top, foot in sorted(shapes, key=lambda shape: shape[3]):
            box = (sheet_x > left) & (sheet_x < right) & (sheet_y > top) & (sheet_y < foot)
            if shapes is CYPRESSES:
                # It gets thin toward its top.
                high = np.clip((sheet_y - top) / (0.5 * (foot - top)), 0, 1)
                off = np.abs(sheet_x - (left + right) / 2)
                box &= off < (right - left) / 2 * (0.25 + 0.75 * high**0.7)
            tree = clean(box & is_leaf & ~walls & ~leaves & ~wood, 3)
            p.set(tree, 'needle')
            p.away[tree] = min(12, foot_of(foot)) * 0.985
            trees |= tree
    bush = p.on_sheet(*OLEANDER) & p.greens
    bush |= p.on_sheet(*OLEANDER) & (p.light < 0.3)
    p.set(bush, 'needle')
    p.away[bush] = foot_of(764)
    corner = p.on_sheet(*CORNER) & ((p.light < 0.35) | (b > 0.5 * g) | (sheet_x > 1400))
    p.set(corner, 'needle')
    p.away[corner] = np.minimum(p.away, foot_of(915))[corner]
    p.set(wood, 'bark')
    p.set(leaves, 'needle')
    p.away[leaves | wood] = foot_of(800)
    p.away[wood] = np.minimum(foot_of(800), get_floor_away(p.y, HORIZON))[wood]

    # The flowers of spring: what is red, yellow, violet or white in the grass of the terrace. In the valley they are single
    # pixels, like the daisies that bloom all winter.
    pale = np.minimum(np.minimum(r, g), b) > 168
    # A stone is a bigger pale spot than a daisy.
    least = np.minimum(np.minimum(r, g), b)
    stones = widen(clean((least > 105) & (least < 225) & (r > b - 6) & (r < b + 60), 11), 3)
    colorful = (r > g + 55) | ((r > 185) & (g > 150) & (b < 90)) | ((b > g + 22) & (r > g + 4))
    meadow = (sheet_y > 735) & ~walls & ~lane & ~wood & ~leaves & ~corner & ~bush & ~trees
    meadow &= ~any_of([VINEYARD])
    p.set(widen(meadow & ((colorful | pale) & ~stones | red), 1) & meadow, 'flower')
    p.set(meadow & stones & ~p.greens, 'rock')
    p.set(widen(red, 2) & (sheet_y > 700) & ~wood & ~lane, 'flower')
    gorse = village & (r > 170) & (g > 150) & (b < 100) & ~p.has('built')
    p.set(gorse, 'flower')
    glass = np.zeros(p.shape, bool)
    for x, y in WINDOWS:
        glass |= (np.abs(sheet_x - x) < 7) & (np.abs(sheet_y - y) < 9)
    p.set(glass & (p.light < 0.36) & (b > r - 4), 'window')
    p.set(sky, 'sky')

    # How the wind moves it.
    grass = p.has('grass', 'flower') & (sheet_y > 540)
    p.sway[grass] = np.clip(0.5 / p.away[grass], 0, 0.7)
    p.sway[any_of([WHEAT]) & p.has('grass')] = 0.3
    p.sway[trees] = np.clip(0.4 / p.away[trees], 0.04, 0.16)
    p.sway[bush] = 0.3
    p.sway[corner & (sheet_x < 1412)] = 0.3
    p.sway[leaves] = 0.34

    # When each pixel gets dry: the flowers first, then the grass in patches. The vines get their leaves in spring, and the
    # oleander blooms in summer.
    patches = 0.6 * make_noise(p.shape, 60, 18, 31) + 0.4 * make_noise(p.shape, 13, 6, 32)
    p.turn = np.clip(0.22 + 0.62 * patches, 0.08, 0.98)
    p.turn[far] = np.clip(0.2 + 0.7 * patches, 0.1, 0.98)[far]
    p.turn[p.has('flower')] = np.clip(0.14 + 0.4 * patches, 0.1, 0.6)[p.has('flower')]
    p.turn[any_of([VINEYARD])] = np.clip(0.03 + 0.2 * patches, 0.03, 0.3)[any_of([VINEYARD])]
    p.turn[bush | corner] = np.clip(0.3 + 0.5 * patches, 0.3, 0.9)[bush | corner]
    p.turn[leaves | wood | trees | walls | glass] = 1
    p.turn[village & p.has('built', 'rock')] = 1
