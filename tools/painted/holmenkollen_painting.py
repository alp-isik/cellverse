"""Oslo from the air behind the ski jump of Holmenkollen: its tower and its bowl, the ski stadium and the chapel in the wood, the
city and the fjord (see make-whole.py). Few trees lose their leaves here, so code takes them."""

import numpy as np

from city_masks import Sheet, frost_trees, is_sky, keep_snow_off, set_falling
from city_windows import ALWAYS, HALL, HOME, OFFICE, light_up, read_lights, set_dots
from holmenkollen_repairs import repair
from oslo_pieces import GREEN_SPRITES, MIDDLES, pick
from painted_pieces import GREY
from whole_painting import SHEET_TOP, blur_inside, clean, make_noise, widen

PAINTING = BARE = 'holmenkollen/summer.png'
# Nobody stands here: we are 50 m over the wood. 1 bottom is about 38 m.
HORIZON = 121.7
PARTS = {}
SPRITES = pick('flag')
__all__ = [
    'BARE',
    'GREEN_SPRITES',
    'HORIZON',
    'MIDDLES',
    'PAINTING',
    'PARTS',
    'SPRITES',
    'fix_bare',
]

LIGHTS = read_lights('holmenkollen')

# Shapes on the sheet, as a picture viewer shows them.
# How far away the land is, by its row.
ROWS, FAR = [370, 400, 426, 470, 560, 700, 800, 943], [56, 44, 34, 22, 9, 3.6, 2, 0.9]
TOWER = [
    *(
        (524, 321),
        (634, 321),
        (646, 343),
        (660, 370),
        (669, 400),
        (675.5, 420),
        (680, 440),
        (684.5, 460),
    ),
    *(
        (690, 480),
        (696, 500),
        (702, 520),
        (708, 540),
        (715, 560),
        (724, 580),
        (735, 600),
        (752, 620),
    ),
    *(
        (763, 630),
        (783, 637),
        (797, 638),
        (843, 634),
        (833, 660),
        (810, 669),
        (783, 673),
        (767, 680),
    ),
    *(
        (733, 700),
        (717, 727),
        (707, 777),
        (702, 812),
        (642, 812),
        (647, 763),
        (653, 720),
        (660, 684),
    ),
    *(
        (648, 667),
        (633, 630),
        (623, 600),
        (610, 563),
        (597, 523),
        (583, 493),
        (570, 460),
        (555, 420),
    ),
    *((550, 414), (540, 377), (533, 353), (524, 328)),
]
FLAG_POLE = (584, 230, 591, 322)
# The 2 sides of the landing, each with its house for the judges, the wall between them, and the posts under it.
WINGS = [
    [
        *((557, 589), (610, 589), (610, 605), (631, 622), (633, 630), (648, 667), (583, 656)),
        *((583, 617), (560, 617)),
    ],
    [
        *((886, 634), (900, 633), (920, 625), (945, 613), (970, 604), (990, 601), (1019, 601)),
        *((1019, 593), (1055, 593), (1054, 623), (1029, 624), (1029, 652), (1000, 652), (960, 657)),
        (898, 661),
    ],
    [(838, 633), (892, 633), (900, 661), (830, 663)],
]
POSTS = [
    *((571, 617, 581, 744), (591, 656, 598, 763), (800, 668, 806, 727), (864, 660, 870, 719)),
    *((921, 660, 927, 706), (935, 659, 941, 706), (1036, 622, 1043, 720)),
]
# The bowl with its steps.
BOWL = (598, 640, 1152, 756)
STADIUM = [
    *((0, 768), (60, 742), (300, 694), (380, 688), (446, 700), (470, 712), (380, 770), (340, 800)),
    *((260, 818), (40, 808), (0, 800)),
]
GRAVEL = [
    *((14, 772), (70, 752), (300, 704), (380, 694), (446, 706), (448, 720), (384, 764), (300, 796)),
    *((240, 806), (40, 802)),
]
STAND = [(40, 684), (300, 646), (312, 652), (340, 690), (100, 742), (62, 738), (42, 706)]
CHAPEL = [
    *((127, 428), (134, 480), (140, 500), (148, 520), (160, 528), (161, 548), (90, 549), (88, 528)),
    *((97, 515), (108, 488), (118, 478)),
]
# The masts of the floodlights: the middle of the lamps, and the row of the foot.
MASTS = [(358, 538, 684), (575, 526, 746), (1153, 547, 692)]
ROADS = [(392, 612, 512, 632), (738, 600, 880, 634), (1050, 616, 1352, 650)]
# The lawns: at the chapel, at the stadium and at the bowl.
LAWNS = [(78, 534, 182, 560), (0, 705, 66, 756), (304, 660, 492, 722), (1010, 640, 1150, 700)]
BIRCHES = [
    *((468, 520, 516, 616), (204, 552, 254, 622), (28, 592, 92, 682), (40, 500, 82, 566)),
    *((0, 508, 36, 562), (1186, 688, 1280, 786), (1360, 540, 1402, 602), (1184, 560, 1226, 620)),
    *((1096, 566, 1136, 622), (416, 640, 446, 690)),
]
FJORD = (1322, 404, 1536, 448)
PLAZA = [(1254, 405, 1267, 434), (1268, 411, 1277, 434), (1279, 409, 1293, 434)]
CITY_HALL = (1376, 424, 1405, 442)
# The streets of the city, in parts: left, right, the highest and the lowest row, and how many. Many lie close to the middle of it.
CITY_STREETS = [
    *((-20, 1536, 429, 446, 74), (-20, 1536, 444, 470, 52), (380, 1536, 468, 500, 30)),
    (690, 1500, 498, 556, 22),
]


def read_bare(p, _):
    p.rgb = repair(p)
    p.light = p.rgb @ GREY / 255
    s = Sheet(p, HORIZON)
    r, g, b = (p.rgb[..., i] for i in range(3))
    # The old wood of the chapel is nearly black.
    chapel = p.on_sheet(*CHAPEL) & ~((g > r + 2) & (g > b + 8))
    p.rgb[chapel] = (p.rgb @ GREY)[chapel][:, None] * [0.6, 0.52, 0.47]
    # The stadium is fine gravel, not paved.
    gravel = clean(p.on_sheet(*GRAVEL) & (np.ptp(p.rgb, -1) < 34) & (p.light < 0.62), 7)
    grain = make_noise(p.shape, 5, 2, 21) + make_noise(p.shape, 40, 9, 22) - 1
    smooth = np.stack([blur_inside(p.rgb[..., i], gravel, 14) for i in range(3)], -1)
    p.rgb = np.where(gravel[..., None], smooth + 13 * grain[..., None], p.rgb)
    p.light = p.rgb @ GREY / 255
    p.gravel = gravel | (p.on_sheet(*STADIUM) & s.box(0, 690, 480, 820))


def fix_bare(p, _):
    return p.bare


def describe(p):
    s = Sheet(p, HORIZON)
    r, g, b = (p.rgb[..., i] for i in range(3))
    pole = s.box(*FLAG_POLE) & ~is_sky(p.rgb, 40)
    tower = p.on_sheet(*TOWER) & ~((s.y > 760) & (g > r + 4))
    sky = is_sky(p.rgb) & (s.y < 372) & ~tower & ~pole
    p.fix_edges(sky)
    green = (g > r + 6) & (g > b + 8)
    far = np.interp(s.y, ROWS, FAR)

    p.set(np.ones(p.shape, bool), 'needle')
    p.away = far
    wings = (np.any([p.on_sheet(*wing) for wing in WINGS], 0) | s.boxes(*POSTS)) & ~green & ~tower
    bowl = s.box(*BOWL) & ~green & ~tower & ~wings & (p.light > 0.22)
    masts, mast_away = find_masts(p, s)
    chapel = p.on_sheet(*CHAPEL) & ~green
    stand = p.on_sheet(*STAND) & ~green & ~p.gravel
    poles = s.box(60, 610, 304, 684) & (p.light > 0.62) & ~green
    lawn = clean(s.boxes(*LAWNS) & green & (p.light > 0.36) & (r > b + 40), 5) & ~tower & ~wings
    lawn &= ~s.boxes(*BIRCHES)
    road = s.boxes(*ROADS) & (np.abs(r - b) < 40) & (p.light > 0.4) & ~wings & ~tower
    water = clean(s.box(*FJORD) & (b > r + 100), 3)
    light = (p.light > 0.4) & ~green
    city = (s.y > 398) & (s.y < 568) & ~(tower | masts | chapel | water) & (light | (r > g + 24))
    birches = s.boxes(*BIRCHES) & green & (g > 112) & ~lawn
    birches = clean(widen(clean(birches, 5), 3), 5) & s.boxes(*BIRCHES) & ~lawn & (s.y > 499)
    # The bright leaves at the edge of a crown belong to it too.
    birches |= widen(birches, 5) & green & (r > 95) & (g > 112) & ~lawn & (s.y > 499)
    birches &= ~(tower | wings | masts | stand | poles | p.gravel | city)

    for own, kind, away in (
        (city | road, 'built', None),
        (water, 'water', None),
        (lawn, 'grass', None),
        (bowl, 'rock', 3.4),
        (p.gravel & ~green, 'path', None),
        (stand | poles, 'built', 4),
        (chapel, 'built', 11),
        (wings, 'built', 2.6),
        (masts, 'built', mast_away),
        (tower | pole, 'built', 1.7),
        (birches, 'leaf', None),
    ):
        p.set(own, kind)
        if away is not None:
            p.away = np.where(own, away, p.away)
    p.lay_floor(water, HORIZON)
    # The fjord lies 416 m below us, so it is farther away than its row tells.
    p.away = np.where(water, far, p.away)
    p.set(sky, 'sky')
    p.away[sky] = 60

    none = np.zeros(p.shape, bool)
    p.measure_mirror(none, water, none, HORIZON)
    wood = p.has('needle')
    p.sway[wood] = np.interp(s.y, [560, 943], [0, 0.15])[wood]
    p.sway[birches] = 0.1
    p.turn[:] = np.where(p.has('built', 'rock', 'path'), 0, 1)
    set_falling(p, birches, 4)
    # Of a bare birch we see the pale trunk and a haze of brown twigs, and through them the wood behind it.
    p.bare = p.rgb.copy()
    behind, seen = p.rgb.copy(), ~birches
    for aside in (-56, 56, -110, 110):
        found = ~seen & np.roll(wood, aside, 1)
        behind[found] = np.roll(p.rgb, aside, 1)[found]
        seen |= found
    twigs = (p.light[..., None] + 0.1) * [190, 166, 154]
    p.bare[birches] = (behind + (twigs - behind) * 0.5)[birches]
    lay_snow(p, s, wood, birches, city, tower, wings, stand | chapel, masts | poles | pole, bowl)
    p.snow_late[p.gravel] = -0.4
    p.snow_late[road] = 0.35
    light_city(p, s, tower, wings, wood, city)


def find_masts(p, s):
    masts, away = np.zeros(p.shape, bool), np.ones(p.shape)
    for x, y, foot in MASTS:
        own = s.box(x - 14, y - 12, x + 14, y + 12)
        own |= s.box(x - 4.5, y, x + 5, foot) & (np.ptp(p.rgb, -1) < 50) & (p.light > 0.3)
        masts |= own
        away[own] = np.interp(foot, ROWS, FAR)
    return masts, away


def lay_snow(p, s, wood, birches, city, tower, wings, houses, thin, bowl):
    """Snow lies on the wood, the roofs, the steps and the upper edges of the jump, and not on its walls."""
    frost_trees(p, wood & (s.y < 470), 0.8, more=0.02)
    frost_trees(p, wood & (s.y >= 470), 1.6, more=0.012)
    frost_trees(p, birches, 1, p.bare)
    keep_snow_off(p, tower, 3)
    keep_snow_off(p, wings, 3)
    # The roofs are darker than the walls under them, and red or grey.
    p.snow_late[city] = np.where(p.light > 0.68, 2, -0.3)[city]
    roofs = houses & ((p.light > 0.2) & (np.ptp(p.rgb, -1) < 30))
    keep_snow_off(p, houses, 2)
    p.snow_late[roofs] = -0.1
    p.snow_late[thin] = 2
    p.snow_late[bowl] = -0.5


def light_city(p, s, tower, wings, wood, city):
    """The lights of the city at night: a dot for a window or a street lamp. The jump stands in white light."""
    random = np.random.default_rng(5)
    is_free = (city | wood) & ~tower & ~wings & (s.y > 424)

    def is_land(x, y):
        return 0 <= x < 1535 and is_free[int(y) - SHEET_TOP, int(x)]

    homes, lamps = [], []
    for left, right, high, low, count in CITY_STREETS:
        for _ in range(count):
            x, y = random.uniform(left, right), random.uniform(high, low)
            slope, bend = random.uniform(-0.07, 0.07), random.uniform(-0.0004, 0.0004)
            apart = np.interp(y, [430, 550], [4, 13]) * random.uniform(0.9, 1.4)
            for along in np.arange(0, random.uniform(50, 150), apart):
                row = y + slope * along + bend * along * along
                if random.random() < 0.6:
                    lamps.append((x + along, row))
                else:
                    homes.append((x + along, row + random.choice([-2, 2])))
    set_dots(p, s, [at for at in homes if is_land(*at)], HOME, 1.7, 0.25, 0.7)
    set_dots(p, s, [at for at in lamps if is_land(*at)], ALWAYS, 1.7, 0.22, 0.62)
    # A window on the light wall of each painted house.
    dots = [(x, y) for x, y in LIGHTS['dots'] if is_land(x, y)]
    near = [(x, y) for x, y in dots if y > 480]
    set_dots(p, s, dots, HOME, 2.2, 0.3, 0.8)
    set_dots(p, s, [(x + 4, y) for x, y in near if is_land(x + 4, y)], HOME, 2.2, 0.3, 0.8, 9)
    for left, up, right, foot in PLAZA:
        rows = [(x, y) for y in range(up + 3, foot - 2, 3) for x in range(left + 2, right - 1, 4)]
        set_dots(p, s, rows, OFFICE, 1.7, 0.6, 0.62)
    p.turn[s.box(*CITY_HALL) & p.has('built') & (p.rgb[..., 0] > p.rgb[..., 2] + 20)] = 0.5

    for x, y, _ in MASTS:
        own = s.box(x - 13, y - 11, x + 13, y + 11) & (p.light > 0.6)
        light_up(p, own, HALL, 0.5, 0.95, 1)
    for building in LIGHTS['buildings']:
        for shape in building['windows']:
            own = p.on_sheet(*shape) & (p.light < 0.62)
            light_up(p, own, HALL, 0.5, 0.6, 0.62)
    # White light on the jump at night, strongest at the foot of the tower.
    p.turn[tower & p.has('built')] = np.interp(s.y, [319, 660], [0.55, 0.8])[tower & p.has('built')]
    p.turn[wings & p.has('built')] = 0.6
