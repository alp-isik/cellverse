"""The savanna with the old acacia: what each part of the painting is, and where its sprites lie (see make-whole.py).
The bare painting is the same place in the dry season."""

import numpy as np

from painted_pieces import GREY, grow
from sky_sheets import pick_clouds
from whole_painting import SHEET_TOP, clean, get_floor_away, make_noise, widen

PAINTING = 'savanna-wet.png'
BARE = 'savanna-dry.png'
# The plain is level, and we sit on it.
HORIZON = 230
GREEN_SPRITES = ()


def hide(left, top, right, bottom):
    """The giraffes stand close on their sheet: a part of the neighbor goes out of a box."""

    def cover(sheet):
        rgb = sheet.copy()
        rgb[top:bottom, left:right] = (255, 0, 255)
        return rgb

    return cover


PARTS = {
    'giraffe1': hide(256, 700, 262, 965),
    'giraffe2': hide(448, 690, 460, 965),
    'giraffe': hide(445, 555, 458, 680),
}
# The column where each body stands or sits.
MIDDLES = {
    'manSits': 185,
    'manDrinks': 485,
    'womanSits': 800,
    'womanReads': 1130,
}
ANIMALS = 'savanna-animals.png'
PEOPLE = 'savanna-people.png'
# At its size 1, everything is as big as next to an adult of 60 units (34.5 units for a meter).
SPRITES = {
    'elephant1': (ANIMALS, (20, 40, 395, 295), 2.1),
    'elephant2': (ANIMALS, (415, 40, 760, 295), 2.1),
    'elephant3': (ANIMALS, (765, 40, 1145, 295), 2.1),
    'elephantDrinks': (ANIMALS, (1165, 40, 1525, 295), 2.1),
    'calf1': (ANIMALS, (15, 380, 200, 525), 2.7),
    'calf2': (ANIMALS, (215, 380, 375, 525), 2.7),
    'calfLifts': (ANIMALS, (390, 355, 565, 525), 2.7),
    'zebra': (ANIMALS, (580, 345, 800, 525), 3.1),
    'zebraGrazes': (ANIMALS, (815, 380, 1030, 525), 3.1),
    'zebra1': (ANIMALS, (1045, 350, 1300, 525), 3.1),
    'zebra2': (ANIMALS, (1315, 350, 1536, 525), 3.1),
    'giraffe1': (ANIMALS, (10, 575, 262, 965), 2.45),
    'giraffe2': (ANIMALS, (258, 578, 459, 965), 2.45),
    'giraffe': (ANIMALS, (452, 555, 645, 965), 2.45),
    'giraffeEats': (ANIMALS, (645, 700, 975, 965), 2.45),
    'vulture': (ANIMALS, (978, 765, 1290, 865), 4),
    'vultureTurns': (ANIMALS, (1288, 685, 1530, 915), 4),
    'manSits': (PEOPLE, (60, 35, 315, 265), 6.6, 2),
    'manDrinks': (PEOPLE, (362, 35, 620, 265), 6.6, 2),
    'womanSits': (PEOPLE, (650, 50, 995, 265), 6.6, 2),
    'womanReads': (PEOPLE, (1035, 50, 1320, 265), 6.6, 2),
    'backpack': (PEOPLE, (1355, 140, 1460, 260), 6.6, 2),
    'bicycle1': (PEOPLE, (30, 285, 335, 572), 4.3),
    'bicycle2': (PEOPLE, (362, 285, 662, 572), 4.3),
    'motorbike': (PEOPLE, (702, 288, 1030, 572), 4.3),
    'pupil1': (PEOPLE, (1070, 312, 1255, 572), 4.9),
    'pupil2': (PEOPLE, (1332, 312, 1430, 572), 4.9),
    'herder1': (PEOPLE, (45, 580, 230, 825), 3.95),
    'herder2': (PEOPLE, (325, 578, 460, 825), 3.95),
    'zebu1': (PEOPLE, (500, 600, 818, 822), 3.9),
    'zebu2': (PEOPLE, (855, 600, 1148, 822), 3.9),
    'zebuGrazes': (PEOPLE, (1200, 630, 1460, 822), 3.9),
    'dogLies': (PEOPLE, (25, 870, 200, 988), 6.4, 2),
    'dogSleeps': (PEOPLE, (212, 905, 360, 988), 6.4, 2),
    'goat1': (PEOPLE, (370, 855, 538, 988), 4.6),
    'goat2': (PEOPLE, (562, 855, 692, 988), 4.6),
    'hornbill': (PEOPLE, (700, 878, 850, 988), 9, 3),
    'hornbillUp': (PEOPLE, (852, 838, 1020, 958), 9, 3),
    'hornbillDown': (PEOPLE, (1026, 882, 1190, 988), 9, 3),
    'guineafowl': (PEOPLE, (1212, 872, 1340, 985), 5.6, 2),
    'guineafowlPecks': (PEOPLE, (1360, 888, 1500, 985), 5.6, 2),
    **pick_clouds('cloudSoft', 'cloudRagged'),
}

# The trunk with its roots, up to the first big branches.
TRUNK = [
    *((0, 700), (60, 655), (110, 545), (185, 420), (300, 330), (440, 330), (460, 480), (425, 500)),
    *((400, 560), (395, 640), (405, 690), (440, 740), (520, 775), (640, 800), (720, 815)),
    *((560, 830), (400, 845), (280, 840), (170, 835), (80, 835), (0, 790)),
]
TRACK = [(380, 713), (1536, 713), (1536, 736), (400, 736)]
# The bare earth in the shade of the tree.
SHADE = [
    *((0, 830), (170, 815), (330, 815), (560, 800), (740, 812), (880, 835), (1080, 858)),
    *((1360, 878), (1536, 890), (1536, 946), (0, 946)),
]
POOL = [(600, 652), (1060, 652), (1060, 694), (600, 694)]
HILL = [(1010, 631), (1010, 612), (1130, 596), (1250, 520), (1420, 512), (1536, 575), (1536, 631)]
FAR_TREES = [
    [(622, 578), (755, 578), (755, 646), (622, 646)],
    [(888, 586), (992, 586), (992, 646), (888, 646)],
    [(420, 612), (465, 612), (465, 638), (420, 638)],
    [(525, 612), (570, 612), (570, 638), (525, 638)],
    [(792, 612), (836, 612), (836, 638), (792, 638)],
    [(15, 612), (58, 612), (58, 638), (15, 638)],
]

# The hills begin under this row there.
HILL_TOP = 613


def cover_top(rgb):
    """The first rows of the frame are dark from its black bar. The leaves under them cover them, moved a bit: a mirror
    image would show."""
    rgb = rgb.copy()
    rgb[:6] = np.roll(rgb[6:12], 7, 1)
    return rgb


def find_far_gaps(p, rgb):
    """The sky between the thin boughs of the 2 trees that stand higher than the hills."""
    r, b = rgb[..., 0], rgb[..., 2]
    between = p.on_sheet(*FAR_TREES[0]) | p.on_sheet(*FAR_TREES[1])
    row = p.y * p.unit + SHEET_TOP
    is_light = (row < HILL_TOP) & (b > r + 12) & (rgb @ GREY > 152)
    return between & (is_light | ((row < HILL_TOP - 5) & (b > r + 40)))


def fix_bare(p, bare):
    """The 2 paintings do not meet on every pixel: where the dry one has sky and the green one has a leaf, the
    dry leaf beside it goes on. A hill or a bough stays as it is in the green one."""
    r, g, b = (bare[..., i].astype(int) for i in range(3))
    is_over = p.y < HORIZON + 0.5
    is_sky = (b > r + 34) & (b > g + 8) & is_over & ~p.has('sky')
    is_sky &= ~(p.has('rock') & (b < 190))
    is_sky |= find_far_gaps(p, bare.astype(float)) & ~p.has('sky')
    known = ~(widen(is_sky, 1) & is_over) & ~p.has('sky')
    leaf = p.has('needle', 'bark') & (p.rgb[..., 1] > p.rgb[..., 0] - 6)
    filled = np.where(leaf[..., None], grow(bare.astype(float), known, 12), p.rgb)
    return cover_top(np.where(known[..., None], bare, filled))


def describe(p):
    p.rgb = cover_top(p.rgb)
    r, g, b = (p.rgb[..., i] for i in range(3))
    sheet_x, sheet_y = p.x * p.unit, p.y * p.unit + SHEET_TOP
    blue = np.median(p.rgb[370:470, 600:1000], (0, 1))
    sky = (np.abs(p.rgb - blue).max(-1) < 22) & (sheet_y < 632)
    # No leaf and no bark is blue: there, some sky is between the twigs.
    sky |= (sheet_y < 505) & (b > g + 4) & (b > r + 24)
    sky |= find_far_gaps(p, p.rgb)
    trunk = p.on_sheet(*TRUNK)
    track = clean(p.on_sheet(*TRACK) & (r > g + 22) & (g > b), 5)
    shade = p.on_sheet(*SHADE) & ~p.greens
    earth_color = (r > g + 8) & (g > b) & (p.light < 0.62)
    pool = p.on_sheet(*POOL)
    water = clean(pool & (b > r + 18), 3)
    rim = pool & earth_color & ~water & widen(water, 14)
    plain = sheet_y > 631
    crown = (sheet_y < 500) & ~sky
    hills = ~sky & ~plain & (sheet_y > 500)

    p.fix_edges(sky)
    p.set(np.ones(p.shape, bool), 'grass')
    p.set(crown, 'bark')
    leaves = crown & p.greens
    p.set(leaves, 'needle')
    trees = np.any([p.on_sheet(*shape) for shape in FAR_TREES], 0) & ~sky
    trees &= (~plain & (b < r + 26) & (b < g)) | (plain & (p.light < 0.42))
    wood = trunk & ~(p.greens & (sheet_y > 628)) & ~(hills & (b > r + 24))
    wood |= hills & (sheet_y < 590) & (sheet_x < 480)
    p.set(wood, 'bark')
    p.set(hills & ~wood, 'rock')
    hill = p.on_sheet(*HILL) & hills
    p.set(hill & p.greens, 'grass')
    p.set(rim | track | (shade & plain & ~trunk), 'path')
    p.set(trees, 'needle')
    p.set(water, 'water')
    p.set(sky, 'sky')

    # How far away it all is.
    foot = float(get_floor_away((790 - SHEET_TOP) / p.unit, HORIZON))
    p.away[:] = foot
    p.lay_floor(plain, HORIZON)
    p.away[hills & ~wood] = 52
    p.away[hill] = 40
    p.away[trees] = 24
    p.away[trees & (sheet_y > 604) & ~p.on_sheet(*FAR_TREES[0]) & ~p.on_sheet(*FAR_TREES[1])] = 34
    # The roots run toward us.
    p.away[wood] = np.minimum(foot, get_floor_away(p.y, HORIZON))[wood]

    # The nearer the grass is, the more it moves. The twigs move with the wind, the big branches do not.
    plants = p.has('grass') & plain
    p.sway[plants] = np.clip(0.62 / p.away[plants], 0, 0.8)
    p.sway[leaves] = np.clip(0.2 + (sheet_x[leaves] - 300) / 2600, 0.15, 0.62)

    # When each pixel gets dry: the grass in patches, the bushes and the crown later, and the water from its rim.
    patches = 0.6 * make_noise(p.shape, 60, 16, 11) + 0.4 * make_noise(p.shape, 13, 6, 12)
    p.turn = np.clip(0.12 + 0.62 * patches, 0.05, 0.98)
    p.turn[p.has('needle')] = np.clip(0.35 + 0.6 * patches, 0, 0.98)[p.has('needle')]
    p.turn[hills] = np.clip(0.3 + 0.5 * patches, 0, 0.98)[hills]
    p.turn[wood] = 1
    p.turn[p.has('bark')] = 1
    middle = np.hypot((sheet_x - 826) / 180, (sheet_y - 673) / 12)
    p.turn[water] = np.clip(1.22 - 0.72 * middle, 0.3, 0.97)[water]
    # In the middle, some water stays.
    p.turn[water & (np.hypot((sheet_x - 826) / 62, (sheet_y - 672.5) / 4.6) < 1)] = 1
