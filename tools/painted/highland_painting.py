"""The high dry land: a pass at 4000 meters with an ice mountain, a salt lake, hills with stripes of minerals and an old
cairn. What each part of the painting is, and where its sprites lie (see make-whole.py). The bare painting is the same
place at the end of the dry season."""

import numpy as np

from painted_pieces import GREY
from sky_sheets import CLOUD_SPRITES
from whole_painting import (
    SHEET_TOP,
    clean,
    get_floor_away,
    make_noise,
    narrow,
    widen,
)

PAINTING = 'highland-green.png'
BARE = 'highland-dry.png'
# The plain and the lake are one level floor.
HORIZON = 160
GREEN_SPRITES = ()
PARTS = {}
# The column where each body stands.
MIDDLES = {
    'herder1': 122,
    'herder2': 322,
    'herderLeans': 487,
    'hikerLays': 1047,
    'houseOasis': 1310,
    'houseOasisBare': 1310,
    'llamaGrazes': 520,
    'alpacaGrazes': 1080,
    'yakGrazes': 780,
    'goatGrazes': 1410,
    'flamingoFeeds': 915,
}
PEOPLE = 'highland-people.png'
ANIMALS = 'highland-animals.png'
# The sheep, the fox and the dog are the ones of the steppe and the dry hills.
STEPPE = 'steppe-animals.png'
HILLS = 'hills-animals.png'
# At its size 1, everything is as big as next to an adult of 60 units (34.5 units for a meter).
SPRITES = {
    'herder1': (PEOPLE, (46, 88, 217, 332), 4.2, 1.6),
    'herder2': (PEOPLE, (274, 86, 373, 332), 4.2, 1.6),
    'herderLeans': (PEOPLE, (440, 85, 532, 332), 4.2, 1.6),
    'hiker1': (PEOPLE, (585, 82, 754, 331), 4.05, 1.6),
    'hiker2': (PEOPLE, (803, 82, 897, 331), 4.05, 1.6),
    'hikerLays': (PEOPLE, (983, 78, 1156, 331), 4.05, 1.6),
    'girl1': (PEOPLE, (1174, 120, 1323, 332), 4.05, 1.6),
    'girl2': (PEOPLE, (1380, 119, 1450, 331), 4.05, 1.6),
    'motorbike': (PEOPLE, (42, 400, 308, 640), 4.1, 1.4),
    'cyclist1': (PEOPLE, (352, 392, 614, 640), 4.05, 1.4),
    'cyclist2': (PEOPLE, (680, 390, 943, 639), 4.05, 1.4),
    'truck': (PEOPLE, (998, 412, 1493, 640), 2.5, 0.7),
    'houseAndes': (PEOPLE, (45, 797, 511, 973), 1.6, 0.6),
    'houseTibet': (PEOPLE, (550, 703, 978, 973), 1.3, 0.5),
    'houseOasis': (PEOPLE, (1029, 674, 1488, 974), 1.5, 0.6),
    # Without its poplar, for the winter.
    'houseOasisBare': (PEOPLE, (1132, 800, 1488, 974), 1.5, 0.6),
    'llama1': (ANIMALS, (20, 32, 221, 233), 3.25, 1.3),
    'llama2': (ANIMALS, (243, 34, 409, 233), 3.25, 1.3),
    'llamaGrazes': (ANIMALS, (431, 95, 619, 233), 3.25, 1.3),
    'llamaLies': (ANIMALS, (641, 87, 803, 231), 3.25, 1.3),
    'alpaca': (ANIMALS, (837, 69, 977, 232), 3.3, 1.3),
    'alpacaGrazes': (ANIMALS, (1008, 121, 1161, 231), 3.3, 1.3),
    'vicuna': (ANIMALS, (1189, 52, 1331, 233), 3.5, 1.2),
    'vicunaRuns': (ANIMALS, (1319, 61, 1528, 221), 3.5, 1.2),
    'yak1': (ANIMALS, (22, 303, 316, 490), 3.3, 1.3),
    'yak2': (ANIMALS, (359, 309, 617, 489), 3.3, 1.3),
    'yakGrazes': (ANIMALS, (656, 321, 920, 487), 3.3, 1.3),
    'yakLies': (ANIMALS, (954, 331, 1216, 483), 3.3, 1.3),
    'kiang': (ANIMALS, (1271, 282, 1517, 489), 3.4, 1.2),
    'camel1': (ANIMALS, (14, 546, 263, 733), 2.55),
    'camel2': (ANIMALS, (283, 549, 488, 733), 2.55),
    'camelLies': (ANIMALS, (473, 586, 694, 730), 2.55),
    'flamingo': (ANIMALS, (719, 541, 829, 733), 5),
    'flamingoFeeds': (ANIMALS, (848, 604, 990, 733), 5),
    'goose': (ANIMALS, (1020, 614, 1163, 733), 5.2),
    'gooseUp': (ANIMALS, (1190, 556, 1340, 691), 5.2),
    'gooseDown': (ANIMALS, (1359, 624, 1517, 725), 5.2),
    'condor': (ANIMALS, (11, 787, 362, 974), 3.3),
    'beardedVulture': (ANIMALS, (340, 799, 606, 982), 2.9),
    'viscacha': (ANIMALS, (635, 859, 755, 976), 7.6, 2.4),
    'marmot': (ANIMALS, (789, 861, 889, 976), 6.4, 2.2),
    'marmotRuns': (ANIMALS, (913, 898, 1096, 976), 6.4, 2.2),
    'goat': (ANIMALS, (1129, 808, 1303, 980), 4.3, 1.5),
    'goatGrazes': (ANIMALS, (1331, 856, 1515, 980), 4.3, 1.5),
    'sheep1': (STEPPE, (14, 125, 168, 238), 3.6, 1.4),
    'sheep2': (STEPPE, (190, 126, 338, 238), 3.6, 1.4),
    'sheepGrazes': (STEPPE, (359, 140, 497, 239), 3.6, 1.4),
    'dog1': (HILLS, (18, 342, 256, 510), 5.3, 1.6),
    'dog2': (HILLS, (286, 342, 503, 510), 5.3, 1.6),
    'dogLies': (HILLS, (508, 378, 735, 510), 5.3, 1.6),
    **CLOUD_SPRITES,
}

SKY = np.array([122, 193, 249])
# The foot of the ice mountain and of the far ranges, from left to right.
ICE_FOOT = [
    *((0, 440), (180, 440), (330, 452), (420, 446), (505, 414), (640, 414), (760, 402), (850, 380)),
    *((960, 372), (1020, 366), (1110, 352), (1200, 358), (1290, 358), (1400, 330), (1536, 326)),
]
FAR_RANGE_ENDS = 470
LAKE = [
    *((0, 474), (960, 474), (1000, 500), (905, 535), (780, 562), (640, 566), (420, 580), (0, 584)),
]
BROOK = [
    *((560, 634), (700, 604), (640, 596), (630, 560), (700, 556), (745, 580), (760, 612)),
    *((640, 634), (560, 634)),
]
PATH = [
    *((1290, 496), (1200, 524), (1152, 575), (1142, 584), (1002, 608), (998, 624), (1062, 648)),
    *((1078, 662), (1002, 684), (852, 707), (792, 724), (786, 745), (832, 773), (962, 793)),
    *((1082, 828), (1132, 858), (1172, 888), (1240, 946), (1108, 946), (1118, 900), (1038, 852)),
    *((898, 814), (758, 782), (718, 745), (728, 720), (850, 688), (990, 668), (1006, 655)),
    *((958, 628), (962, 612), (1000, 597), (1108, 576), (1112, 565), (1178, 518), (1250, 496)),
]
CORRAL = [
    *((206, 640), (212, 612), (290, 598), (400, 592), (480, 596), (548, 620), (550, 645)),
    *((500, 668), (410, 682), (370, 682), (260, 672), (212, 656)),
]
CORRAL_INSIDE = [(250, 634), (290, 616), (400, 610), (480, 616), (516, 636), (440, 652), (330, 652)]
FIELD_WALLS = [
    *((888, 556), (926, 532), (1020, 530), (1085, 510), (1190, 520), (1150, 552), (1050, 562)),
    *((1000, 572), (900, 566)),
]
CAIRN = [
    *((1205, 792), (1199, 745), (1213, 718), (1228, 685), (1243, 670), (1250, 652), (1264, 628)),
    *((1274, 606), (1288, 588), (1303, 570), (1304, 561), (1316, 550), (1316, 538), (1331, 534)),
    *((1330, 520), (1339, 516), (1339, 504), (1349, 502), (1347, 480), (1355, 462), (1361, 457)),
    *((1369, 468), (1374, 485), (1371, 501), (1381, 498), (1378, 470), (1385, 445), (1392, 434)),
    *((1400, 440), (1407, 465), (1406, 498), (1415, 500), (1411, 480), (1419, 461), (1424, 456)),
    *((1431, 465), (1437, 482), (1434, 503), (1444, 506), (1444, 518), (1457, 523), (1457, 538)),
    *((1470, 544), (1471, 558), (1468, 566), (1486, 578), (1486, 592), (1491, 602), (1490, 612)),
    *((1507, 624), (1509, 636), (1506, 643), (1520, 656), (1519, 662), (1527, 668), (1528, 676)),
    *((1536, 684), (1536, 796), (1480, 802), (1340, 808), (1300, 802), (1255, 802)),
]
CAIRN_FOOT = 792
# Boulders in front, each with the row of its foot.
BOULDERS = [
    ((436, 700, 812, 932), 928),
    ((682, 824, 878, 944), 942),
    ((824, 920, 918, 944), 944),
    ((1156, 1264, 810, 860), 858),
    ((1360, 1536, 872, 944), 942),
    ((1290, 1390, 760, 810), 806),
    ((1118, 1212, 710, 752), 750),
    ((1122, 1212, 776, 818), 816),
    ((692, 764, 842, 878), 876),
    ((1026, 1106, 892, 930), 928),
]
# The big tufts of grass that the wind moves: a box and the row of its foot.
TUFTS = [
    *((330, 540, 768, 888, 884), (622, 770, 764, 856, 852), (974, 1148, 704, 800, 796)),
    *((1330, 1536, 774, 888, 884), (206, 306, 752, 804, 800), (476, 564, 722, 768, 765)),
    *((826, 916, 722, 772, 769), (562, 644, 694, 730, 728), (1096, 1170, 660, 694, 692)),
    *((1168, 1226, 680, 726, 724), (652, 724, 674, 702, 700), (766, 836, 658, 686, 684)),
    *((0, 56, 726, 762, 760), (260, 326, 728, 758, 756), (890, 956, 644, 668, 666)),
    *((902, 970, 696, 726, 724), (560, 626, 658, 684, 682)),
]
# The painter laid a shadow with a hard edge on the lower left corner of the green picture.
SHADOW_ROW = 787


def take_out_shadow(p):
    """The corner stays a bit darker than the rest, but the shadow comes softly."""
    sheet_x, sheet_y = p.x * p.unit, p.y * p.unit + SHEET_TOP
    in_shadow = np.clip((sheet_y - SHADOW_ROW + 4) / 5, 0, 1)
    side = np.clip((560 - sheet_x) / 420, 0, 1)
    deep = np.clip((sheet_y - SHADOW_ROW) / 150, 0, 1)
    light = 1 + 0.4 * side * (1 - 0.72 * deep) * in_shadow
    p.rgb = np.clip(p.rgb * light[..., None], 0, 255)
    p.light = p.rgb @ GREY / 255


def read_bare(p, bare):
    p.bare = bare.astype(float)


def is_water(rgb):
    r, g, b = (rgb[..., i] for i in range(3))
    return (b > r + 70) & (g > r + 40) & (b > 150)


def describe(p):
    take_out_shadow(p)
    sheet_x, sheet_y = p.x * p.unit, p.y * p.unit + SHEET_TOP

    def foot_of(row):
        """How far away a thing is that stands on this row of the sheet."""
        return float(get_floor_away((row - SHEET_TOP) / p.unit, HORIZON))

    def in_box(left, right, top, bottom):
        return (sheet_x > left) & (sheet_x < right) & (sheet_y > top) & (sheet_y < bottom)

    # The ice is as blue as the sky, so only what hangs together from the top is sky.
    sky = p.flood((20, 10), (400, 10), (630, 10), step=30, inside=np.abs(p.rgb - SKY).max(-1) < 22)
    p.fix_edges(sky)
    r, g, b = (p.rgb[..., i] for i in range(3))
    least = np.minimum(np.minimum(r, g), b)

    everything = np.ones(p.shape, bool)
    p.set(everything, 'grass')
    p.lay_floor(everything, HORIZON)
    p.away = np.minimum(p.away, 30)

    # From far to near: the ranges with the ice mountain, and the colored hills.
    ice_foot = np.interp(sheet_x, *zip(*ICE_FOOT, strict=True))
    mountains = (sheet_y < ice_foot) & ~sky
    p.set(mountains, 'rock')
    p.away[mountains] = np.where(sheet_x < FAR_RANGE_ENDS, 56, 50)[mountains]
    lake = p.on_sheet(*LAKE)
    hills = ~mountains & ~sky & ~lake & (sheet_y < 500)
    p.set(hills, 'rock')
    p.away[hills] = np.clip(40 - 0.16 * (sheet_y - 330), 12.6, 40)[hills]
    # At the left there are none: far behind the lake lies the plain where a big city stands.
    behind_lake = np.clip((720 - sheet_x) / 220, 0, 1) * hills
    plain = np.where(sheet_y < 471, 44, 30)
    p.away += (plain - p.away) * behind_lake
    # Down to the plain they become ground, with no line between them.
    to_plain = np.clip((sheet_y - 430) / 70, 0, 1)
    p.snow_late[hills] = (-0.25 - 0.49 * to_plain)[hills]
    p.snow_late[mountains] = -0.1

    # On the hills it is only a thin pale line.
    on_hills = in_box(1190, 1340, 372, 520) & (r > 212) & (b > 138)
    path = clean(p.on_sheet(*PATH) & ~p.greens & (r > b + 16), 5) | on_hills
    p.set(path, 'path')

    # The lake, and what is left of it in the dry season.
    water = clean(lake & is_water(p.rgb), 3)
    p.set(water, 'water')
    p.lay_floor(lake, HORIZON)
    p.away[lake] = np.minimum(p.away, 30)[lake]
    dry_water = clean(lake & is_water(p.bare), 3)
    brook = p.on_sheet(*BROOK) & (b > r + 24) & (b > g)
    brook = clean(widen(brook, 1), 3) & ~water
    p.set(brook, 'water')
    salt = lake & ~water & (least > 175)
    p.set(salt, 'sand')

    def stand(mask, kind, foot):
        p.set(mask, kind)
        p.away[mask] = foot_of(foot) * 0.985

    # The walls of dry stones. The ground inside them is grass.
    is_stone = (b > g - 6) & (r < g + 34)
    corral = p.on_sheet(*CORRAL) & ~p.on_sheet(*CORRAL_INSIDE)
    corral = clean(corral & (is_stone | (p.light < 0.36)), 5)
    p.set(corral, 'rock')
    back_wall = corral & (sheet_y < 634)
    p.away[back_wall] = foot_of(612)
    p.away[corral & ~back_wall] = foot_of(674)
    field_walls = clean(p.on_sheet(*FIELD_WALLS) & ~p.greens & (is_stone | (p.light < 0.4)), 3)
    p.set(field_walls, 'rock')

    # Stones with lichen, the cairn and the boulders in front.
    stones = (sheet_y > 690) & ~path & ~p.greens & is_stone & (p.light > 0.24)
    p.set(clean(stones, 5), 'rock')
    for box, foot in BOULDERS:
        boulder = (
            in_box(*box) & ~(p.greens & (g > b + 46)) & ((is_stone & (least > 52)) | (r > g + 40))
        )
        stand(clean(widen(narrow(boulder, 1), 1), 7), 'rock', foot)
    stand(p.on_sheet(*CAIRN), 'rock', CAIRN_FOOT)

    # Tiny flowers, close to the ground.
    violet = (b > g + 22) & (r > g + 6) & (b > 120)
    yellow = (r > 205) & (g > 170) & (b < 70)
    beds = in_box(1120, 1186, 780, 812) | in_box(1316, 1378, 888, 920)
    flowers = (beds & violet) | (in_box(940, 1040, 842, 892) & yellow)
    p.set(widen(flowers, 1), 'flower')

    # The wind moves the grass, and most of all the big tufts.
    grass = p.has('grass', 'flower') & (sheet_y > 560)
    p.sway[grass] = np.clip(0.3 / p.away[grass], 0, 0.3)
    straw = (r > b + 74) & (g > b + 44) & (p.light > 0.36)
    for left, right, top, bottom, foot in TUFTS:
        # The blades stand like a fan.
        aside = (sheet_x - (left + right) / 2) / ((right - left) / 2)
        high = np.clip((bottom - sheet_y) / (bottom - top), 0, 1)
        fan = (aside**2 + high**2 < 1.1) & in_box(left, right, top, bottom)
        tuft = clean(widen(fan & straw, 2), 3) & fan & ~p.has('rock', 'path')
        p.sway[tuft] = (np.clip(1.5 / foot_of(foot), 0.2, 0.9) * (0.2 + 0.8 * high))[tuft]
        # Only the blades stand up. The ground between them stays the floor, or a cloud would leave a hole in its shadow.
        p.away[fan & straw] = foot_of(foot) * 0.99
        # They look out of thin snow.
        p.snow_late[tuft] = 0.22

    # When each pixel turns: the grass in patches, the water from its rim.
    patches = 0.6 * make_noise(p.shape, 80, 18, 51) + 0.4 * make_noise(p.shape, 16, 6, 52)
    p.turn = np.clip(0.04 + 0.92 * patches, 0.06, 0.94)
    gone = water & ~dry_water
    # Far from what stays wet means early.
    rows_left = np.zeros(p.shape)
    for column in np.where(gone.any(0))[0]:
        rows = np.where(gone[:, column])[0]
        rows_left[rows, column] = (rows - rows[0] + 1) / len(rows)
    p.turn[water] = 1
    p.turn[gone] = np.clip(0.9 - 0.6 * rows_left, 0.25, 0.9)[gone]
    p.turn[brook] = 0.45
    # The rock is the same in both paintings.
    p.turn[p.has('rock') & ~p.greens] = 1
    p.turn[hills] = np.clip(1 - to_plain * (1 - patches), 0.1, 1)[hills]
    p.set(sky, 'sky')


def fix_bare(p, bare):
    """Where the 2 paintings differ by a pixel at the edge of the sky, the first one stays."""
    sheet_y = p.y * p.unit + SHEET_TOP
    is_sky = np.abs(bare - SKY).max(-1) < 20
    keep = (sheet_y < 500) & (p.has('sky') != is_sky)
    return np.where(keep[..., None], p.rgb, bare)
