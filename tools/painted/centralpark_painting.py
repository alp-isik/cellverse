"""New York from the bridge over the Pond in Central Park: the towers of Fifth Avenue over the trees, and their mirror image in the
water (see make-whole.py). Code draws the bare trees (centralpark_winter.py)."""

import numpy as np
from PIL import Image

from centralpark_windows import light_towers
from centralpark_winter import TREES_AWAY, draw_winter
from city_masks import Sheet, is_sky, set_falling
from city_windows import ALWAYS, light_up
from painted_pieces import GREY, grow
from whole_painting import SHEET_TOP, blur, clean, get_distance_to, make_noise, narrow, widen

PAINTING = BARE = 'central-park-pond/summer-nano.png'
# The bridge is 6.5 m over the water: 1 bottom is 22 m.
HORIZON = 259.2
GREEN_SPRITES = ('drake',)
MIDDLES = {}
PARTS = {}
DUCKS = '../../lake-2/4-dog-duck-lamp.png'
SPRITES = {
    'drake': (DUCKS, (117, 740, 510, 916), 76, 2),
    'duck': (DUCKS, (630, 748, 1014, 916), 80, 2),
}
__all__ = ['BARE', 'GREEN_SPRITES', 'MIDDLES', 'PAINTING', 'PARTS', 'SPRITES']

# Shapes and lines on the sheet, as a picture viewer shows them. No leaf stands over this line.
TREE_TOPS = [
    *((0, 480), (30, 468), (92, 470), (100, 480), (124, 464), (176, 464), (200, 488), (300, 484)),
    *(
        (330, 482),
        (380, 488),
        (398, 511),
        (440, 513),
        (445, 498),
        (462, 493),
        (472, 464),
        (600, 450),
        (620, 468),
    ),
    *(
        (640, 494),
        (680, 506),
        (746, 504),
        (770, 560),
        (778, 560),
        (800, 544),
        (840, 546),
        (852, 572),
    ),
    *((880, 574), (900, 580), (920, 570), (976, 558), (1040, 560), (1072, 552), (1160, 548)),
    *((1212, 540), (1270, 540), (1300, 526), (1340, 520)),
]
CYPRESS = [
    *((1500, 78), (1474, 94), (1460, 130), (1462, 180), (1432, 205), (1418, 300), (1404, 350)),
    *((1390, 385), (1378, 420), (1380, 466), (1346, 484), (1324, 510), (1324, 564), (1290, 584)),
    *((1276, 620), (1250, 670), (1240, 700), (1246, 735), (1260, 762), (1282, 776), (1300, 792)),
    *((1330, 806), (1400, 800), (1536, 800), (1536, 78)),
]
# The rock behind the bushes, and the bushes with the row of their foot. The first list keeps its leaves.
ROCK = [
    *((0, 630), (80, 630), (200, 645), (260, 660), (330, 675), (400, 692), (462, 716), (450, 730)),
    *((405, 768), (0, 768)),
]
EVERGREEN = [
    (
        790,
        [
            *((222, 704), (246, 684), (262, 668), (340, 666), (354, 682), (386, 688), (392, 700)),
            *((404, 710), (404, 736), (380, 768), (340, 782), (290, 782), (258, 768), (224, 726)),
        ],
    ),
]
BUSHES = [
    (
        794,
        [
            (76, 690),
            (40, 696),
            (16, 696),
            (4, 706),
            (0, 716),
            (0, 760),
            (8, 772),
            (24, 786),
            (52, 792),
            (84, 794),
            (104, 784),
            (118, 760),
            (116, 720),
            (108, 704),
        ],
    ),
    (
        795,
        [
            (120, 706),
            (136, 700),
            (172, 700),
            (200, 706),
            (220, 712),
            (236, 732),
            (240, 756),
            (232, 776),
            (208, 788),
            (176, 794),
            (148, 786),
            (124, 768),
            (112, 752),
            (110, 728),
        ],
    ),
    (
        782,
        [
            (400, 736),
            (416, 720),
            (448, 716),
            (480, 722),
            (492, 736),
            (470, 748),
            (452, 780),
            (424, 780),
            (404, 764),
        ],
    ),
    (
        800,
        [
            (448, 756),
            (468, 742),
            (500, 740),
            (524, 752),
            (538, 772),
            (532, 788),
            (504, 798),
            (476, 796),
            (456, 784),
        ],
    ),
    (
        752,
        [
            (460, 704),
            (480, 688),
            (524, 684),
            (556, 690),
            (572, 708),
            (574, 736),
            (560, 750),
            (532, 752),
            (516, 742),
            (492, 736),
            (472, 720),
        ],
    ),
    (
        778,
        [
            (616, 732),
            (632, 712),
            (652, 704),
            (688, 704),
            (716, 716),
            (726, 736),
            (722, 756),
            (704, 772),
            (672, 776),
            (644, 774),
            (624, 760),
        ],
    ),
    (
        748,
        [
            (772, 716),
            (784, 702),
            (812, 698),
            (832, 702),
            (860, 694),
            (888, 698),
            (902, 720),
            (898, 740),
            (868, 747),
            (844, 746),
            (836, 738),
            (796, 738),
            (780, 730),
        ],
    ),
    (738, [(920, 712), (936, 700), (964, 700), (980, 716), (978, 728), (956, 737), (932, 732)]),
]
# The low plants at our own feet.
FRONT = [
    [
        *(
            (0, 850),
            (30, 842),
            (72, 846),
            (98, 862),
            (130, 852),
            (176, 858),
            (188, 876),
            (240, 884),
        ),
        *((258, 892), (271, 902), (275, 914), (268, 928), (256, 937), (250, 942), (0, 942)),
    ],
    [
        *(
            (1330, 780),
            (1350, 740),
            (1392, 690),
            (1536, 676),
            (1536, 942),
            (1340, 942),
            (1396, 880),
            (1396, 800),
        ),
        *((1370, 806), (1334, 812)),
    ],
]
# The light leaves on the shore under the cypress end on this line, and dark ferns begin.
SHRUB = [
    *((1392, 700), (1424, 684), (1464, 688), (1504, 692), (1536, 712), (1536, 830), (1398, 830)),
    *((1384, 820), (1360, 812), (1336, 800), (1328, 764), (1344, 748), (1360, 732)),
]
SHRUB_FOOT = [(1320, 822), (1400, 818), (1432, 800), (1466, 782), (1536, 778)]
FERNS = [
    *((1190, 860), (1206, 818), (1244, 796), (1330, 798), (1360, 812), (1398, 830), (1402, 890)),
    *((1350, 940), (1240, 940), (1202, 900)),
]
# The path, in 2 parts, and the edge of the water from the left to the right.
PATH = [
    [(0, 836), (440, 798), (540, 796), (560, 786), (640, 768), (706, 794), (694, 812), (0, 856)],
    [(724, 738), (790, 732), (800, 736), (724, 750)],
]
SHORE = [
    *((0, 942), (176, 942), (180, 884), (250, 882), (282, 872), (418, 860), (440, 858), (480, 852)),
    *((560, 846), (590, 842), (640, 836), (690, 826), (760, 820), (816, 808), (818, 775)),
    *((860, 770), (916, 756), (930, 744), (1000, 741), (1262, 737)),
]
# Behind the flat rocks the water reaches in to here.
INLET = [(690, 790), (720, 784), (770, 779), (820, 774), (822, 806), (800, 798), (740, 788)]
REEDS = [(200, 792, 424, 882), (698, 734, 926, 790)]
STONES = [
    [(414, 846), (520, 818), (560, 812), (620, 816), (630, 832), (560, 846), (418, 862)],
    [
        (580, 826),
        (640, 806),
        (700, 808),
        (700, 788),
        (740, 786),
        (806, 796),
        (822, 808),
        (600, 844),
    ],
    [(628, 776), (664, 772), (706, 786), (706, 798), (680, 792), (632, 786)],
]
# Its column, the rows of its top and its foot, and half the width of its post.
LAMPS = [(590.5, 696, 757, 2.6), (752.5, 701, 753, 2.6), (1010.5, 703, 740, 2.2)]
LAMP_GLASS = [(587, 700, 594, 708), (749, 704, 756, 713), (1007, 706, 1014, 714)]
# How far away each tower stands, by its columns: the distance over the ground, in bottoms.
TOWERS = [
    *((0, 172, 9.6), (172, 206, 10.6), (166, 227, 19), (227, 356, 13.6), (380, 474, 24)),
    *((562, 746, 17), (744, 966, 26)),
    *((966, 1274, 11.4), (1240, 1304, 14.6), (1300, 1400, 15)),
]
# Lines where one thing ends before another one of its color (see find_fog_cuts in check_painting.py): the foot of the
# trees and of a bush, the rock, the park wall, and 5 towers.
REAL_EDGES = {
    *(('row', y) for y in (629, 671, 692, 698, 780)),
    *(('column', x) for x in (171, 204, 566, 1273)),
}
# The ice comes from the shores, over so many rows. A row is as far as so many columns.
ICE_ROWS, FLAT = 34, 7


def fix_bare(p, _):
    return p.bare


def describe(p):
    s = Sheet(p, HORIZON)
    # The plants at the lower edge go on as they are over it, or snow would lie on them in lines.
    p.rgb[-6:] = p.rgb[-12:-6][::-1]
    p.light = p.rgb @ GREY / 255
    r, g, b = (p.rgb[..., i] for i in range(3))
    sky = is_sky(p.rgb, 40) & (s.y < 640)
    p.fix_edges(sky)
    glass = s.boxes(*LAMP_GLASS) & (p.light > 0.6)
    lamps = find_lamps(p, s) | glass
    leafy = (g > r + 4) & (g > b + 14)
    ferns = p.on_sheet(*FERNS)
    # Leaf by leaf, and not a straight cut.
    ragged = 26 * make_noise(p.shape, 7, 6, 51) + 18 * make_noise(p.shape, 17, 11, 52) - 22
    leaves_end = s.y > s.at(SHRUB_FOOT) + ragged
    shrub = p.on_sheet(*SHRUB) & ~leaves_end
    # Between the fronds at its rim lies the dark water.
    ferns &= widen(clean(leafy & (p.light > 0.27), 3), 2)
    front = p.on_sheet(*FRONT[0]) | p.on_sheet(*FRONT[1])
    evergreen, bushes = (find_bushes(p, s, group) & ~lamps for group in (EVERGREEN, BUSHES))
    cypress = (
        p.on_sheet(*CYPRESS) & ~sky & ~ferns & ~shrub & ~(s.box(1240, 78, 1400, 500) & grey(p))
    )
    cypress &= ~(leaves_end & (s.x > 1320))
    # At its rim the dark water shows between the leaves.
    at_water = s.box(1225, 737, 1364, 815) & (s.x < 1284 + 1.05 * (s.y - 737))
    at_water &= ~widen(clean(leafy & (p.light > 0.22), 3), 2)
    cypress &= ~at_water
    shrub &= ~at_water
    # The painter's sky between the needles stays light in the evening: there the needles beside it go on.
    pale = cypress & (b > r) & (p.light > 0.26)
    p.rgb = np.where(pale[..., None], grow(p.rgb, cypress & ~widen(pale, 1), 12), p.rgb)
    p.light = p.rgb @ GREY / 255
    r, g, b = (p.rgb[..., i] for i in range(3))
    trunk = cypress & (r > g + 8) & (p.light < 0.5) & (s.x > 1464) & (s.x < 1512) & (s.y < 700)
    front |= p.on_sheet(*CYPRESS) & (s.y > 690) & (s.x > 1400) & ~cypress
    belt = (s.y > s.at(TREE_TOPS)) & (s.y < 716 + 0.4 * ragged) & (s.x < 1340) & ~cypress & ~sky
    dark = (p.light < 0.24) & (g > r) & (g > b)
    # 2 trees are yellow all year.
    yellow = (r > b + 40) & (g > b + 30) & s.boxes((0, 460, 110, 700), (850, 560, 916, 700))
    crowns = belt & (clean(leafy | dark, 3) | (s.y > s.at(TREE_TOPS) + 36) | yellow)
    # A dark window right over the leaves is no leaf.
    crowns &= widen(narrow(crowns, 2), 3)
    rock = p.on_sheet(*ROCK) & ~evergreen & ~bushes
    rock &= ~leafy
    # Its lit rim is as yellow as a leaf.
    rock |= widen(rock, 2) & (s.y < 700) & (p.light > 0.3) & ~evergreen & ~bushes
    lawn = s.box(400, 694, 930, 800) & (s.y > 699)
    crowns &= ~rock & ~bushes & ~evergreen & ~lamps & ~lawn & ~ferns
    stones = np.any([p.on_sheet(*shape) for shape in STONES], 0) & (np.ptp(p.rgb, -1) < 46)
    stones &= p.light > 0.36
    # The tops of the biggest trees stand before the sky, and their rim is nearly yellow.
    crowns |= widen(crowns, 3) & leafy & ~sky & s.box(440, 440, 600, 520)
    water = (s.y > s.at(SHORE)) | (p.on_sheet(*INLET) & ~stones)
    water &= ~front & ~ferns & ~shrub & ~cypress & ~lamps & ~s.box(1340, 800, 1400, 850)
    stones &= ~water
    path = np.any([p.on_sheet(*shape) for shape in PATH], 0) & grey(p) & ~water & ~stones & ~bushes

    p.set(np.ones(p.shape, bool), 'built')
    p.away[:] = 16
    for left, right, away in TOWERS:
        p.away[(s.x >= left) & (s.x < right)] = away
    set_front_towers(p, s)
    ground = (s.y > 694) & ~water
    p.set(ground, 'grass')
    p.lay_floor(ground | water, HORIZON)
    p.away[ground] = np.minimum(p.away, 6.2)[ground]
    p.set(path, 'path')
    p.set(water, 'water')
    p.set(rock, 'rock')
    p.away[rock] = 3.4
    p.set(stones, 'rock')
    p.away[rock & (s.y > 760)] = 2.8
    for (foot, shape), kind in [
        *((x, 'needle') for x in EVERGREEN),
        *((x, 'leaf') for x in BUSHES),
    ]:
        own = p.on_sheet(*shape) & (evergreen | bushes)
        p.set(own, kind)
        p.away[own] = min(6, float(s.foot(foot)))
    p.set(front, 'needle')
    p.away[front] = 0.95
    p.set(shrub, 'leaf')
    p.away[shrub] = 3.4
    p.set(ferns, 'grass')
    p.away[ferns] = 1.0
    x, foot = np.array([x for x, *_ in LAMPS]), np.array([foot for _, _, foot, _ in LAMPS])
    own_lamp = np.argmin(np.abs(s.x[..., None] - x), -1)
    p.set(lamps, 'built')
    p.away[lamps] = s.foot(foot)[own_lamp][lamps]
    p.set(sky, 'sky')
    p.away[sky] = 60

    none = np.zeros(p.shape, bool)
    p.measure_mirror(none, water, none, HORIZON, soft=44)
    p.turn[:] = 1
    p.turn[p.has('built', 'path', 'rock')] = 0
    p.turn[water] = get_shore(water)[water]
    for box in REEDS:
        reeds = s.box(*box) & p.has('grass')
        p.sway[reeds] = np.interp(s.y, [box[1], box[3]], [0.14, 0.02])[reeds]
    p.sway[ferns] = 0.08
    p.sway[front | shrub] = 0.07
    p.sway[bushes | evergreen] = 0.05
    lay_snow(p, s, lamps)
    # At the lower edge the plants lie in their own shade.
    p.snow_late[front & (s.y > 928)] = 2
    p.set(cypress | crowns, 'leaf')
    p.away[crowns | cypress] = TREES_AWAY
    p.sway[crowns] = 0.09
    p.sway[cypress] = 0.12
    # In winter the whole lawn is short and dull.
    lawn = p.has('grass') & (s.y < 800) & ~ferns & ~s.boxes(*REEDS)
    p.set(trunk, 'bark')
    p.sway[trunk] = 0
    # In winter it has the drawn trunk.
    p.turn[trunk] = 0.5
    set_falling(p, crowns | cypress | bushes | shrub | lawn, 4)
    # The bushes, and all that is low before the park wall, hold their leaves longer than the trees. The grass gets dull at last:
    # else it has spots all autumn.
    low = bushes | ((crowns | cypress | shrub) & (s.y > 684 + ragged))
    p.turn[low] = 0.66 + 0.3 * p.turn[low]
    p.turn[lawn] = 0.9 + 0.07 * p.turn[lawn]
    light_towers(p, s, crowns | cypress | trunk)
    draw_winter(
        p, s, crowns, cypress & ~trunk, trunk, bushes, shrub, lawn, BUSHES, p.on_sheet(*ROCK)
    )
    for box in LAMP_GLASS:
        light_up(p, s.box(*box) & glass, ALWAYS, 0.5, 0.75, 1)


def grey(p):
    return np.ptp(p.rgb, -1) < 34


def find_lamps(p, s):
    """The 3 lamps of the park: a thin post with a lantern on it."""
    posts = np.zeros(p.shape, bool)
    for x, top, foot, wide in LAMPS:
        post = (np.abs(s.x - x) < wide) & (s.y > top) & (s.y < foot)
        head = (np.abs(s.x - x) < 5) & (s.y > top) & (s.y < top + 18)
        base = (np.abs(s.x - x) < 5.5) & (s.y > foot - 6) & (s.y < foot + 1)
        posts |= (post | head | base) & (np.max(p.rgb, -1) < 46)
    return posts


def find_bushes(p, s, group):
    r, g = p.rgb[..., 0], p.rgb[..., 1]
    planted = (g > r + 4) | (p.light < 0.3) | (r > g + 20)
    own = np.zeros(p.shape, bool)
    for foot, shape in group:
        own |= p.on_sheet(*shape) & clean(planted, 3) & (s.y < foot + 6)
    return own


def set_front_towers(p, s):
    """Where 2 towers share a column, the nearer one hides the foot of the other."""
    for (left, top, right), away in (
        ((166, 78, 227), 19),
        ((0, 200, 172), 9.6),
        ((172, 396, 205), 10.6),
        ((564, 78, 746), 17),
        ((666, 78, 724), 32),
    ):
        p.away[s.box(left, top, right, 700)] = away
    gm = s.box(562, 78, 746, 700) & (
        s.y > s.at([(564, 268), (590, 256), (592, 246), (698, 204), (746, 232)])
    )
    p.away[gm] = 17
    sherry = s.box(584, 78, 670.5, 700) & (
        s.y > s.at([(584, 336), (606, 304), (626, 254), (632, 254), (650, 304), (672, 336)])
    )
    p.away[sherry] = 13.4
    plaza = s.box(928, 78, 1274, 700) & (
        s.y
        > s.at(
            [
                # The round tower at its left corner has a dark dome.
                *((928, 473), (930, 462), (938, 452), (940, 444), (943, 454), (949, 460)),
                *((951, 447), (956, 447), (958, 460), (963, 450), (967, 426), (1000, 416)),
                *((1160, 392), (1166, 372), (1206, 366), (1232, 382), (1240, 414), (1244, 432)),
                *((1258, 446), (1270, 462), (1274, 470)),
            ]
        )
    )
    p.away[plaza] = 11.4
    tall = s.box(1056, 78, 1306, 700) & ~plaza
    p.away[tall] = 15
    tan = s.box(1236, 394, 1304, 700) & ~plaza & (s.x < 1302)
    p.away[tan] = 14.6
    white = s.box(772, 412, 878, 700) & (
        s.y
        > s.at(
            [
                (772, 508),
                (780, 508),
                (782, 464),
                (798, 464),
                (800, 418),
                (832, 414),
                (846, 436),
                (860, 470),
                (878, 550),
            ]
        )
    )
    p.away[white] = 22


def get_shore(water):
    """How near a shore is, from 0 to 1. The pond lies flat before us, so a step up in the picture is as far as many to the side."""
    small = Image.fromarray((~water * 255).astype(np.uint8)).resize(
        (water.shape[1] // FLAT, water.shape[0]), Image.BOX
    )
    # The rows go on past both edges of the picture.
    wide = np.pad(np.asarray(small) > 127, ((0, 0), (ICE_ROWS, ICE_ROWS)), mode='edge')
    away = get_distance_to(wide, ICE_ROWS)[:, ICE_ROWS:-ICE_ROWS] / ICE_ROWS
    wide = Image.fromarray(away.astype(np.float32)).resize(water.shape[::-1], Image.BICUBIC)
    return np.clip(1 - blur(np.asarray(wide), FLAT), 0, 1)


def lay_snow(p, s, lamps):
    """Snow lies on the roofs and the ledges, and not on a wall."""
    built = p.has('built')
    p.snow_late[built] = 2
    green_roof = built & (p.rgb[..., 1] > p.rgb[..., 0] + 14) & (p.rgb[..., 1] > p.rgb[..., 2] + 4)
    steep = s.boxes((250, 90, 336, 160), (596, 250, 660, 336), (944, 366, 1232, 470))
    p.snow_late[green_roof & steep] = 0.35
    top = built & (np.roll(p.has('sky'), 3, 0)) & (s.y > SHEET_TOP + 8)
    p.snow_late[top] = -0.3
    p.snow_late[lamps] = 2
    p.snow_late[widen(lamps, 1) & lamps & ~np.roll(lamps, 2, 0)] = -0.1
