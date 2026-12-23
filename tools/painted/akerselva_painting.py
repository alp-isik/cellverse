"""The falls of the river Akerselva in Oslo, between a brick mill and the red house of Honse-Lovisa: what each part of the
painting is (see make-whole.py). The bare painting is the same place in January, with no leaves and no snow."""

import numpy as np

from akerselva_repairs import COPING, QUAY, SPAN, get_iron, repair
from city_masks import Sheet, frost_trees, is_sky, keep_snow_off, set_falling
from city_masks import fix_bare as keep_what_is_solid
from city_windows import read_lights, set_lights
from falling_water import measure_fall
from oslo_pieces import MIDDLES
from painted_pieces import GREY, grow
from sky_sheets import pick_clouds
from whole_painting import blur_inside, clean, get_distance_to, get_floor_away, narrow, widen

PAINTING = 'akerselva.png'
BARE = 'akerselva-bare.png'
HORIZON = 255
GREEN_SPRITES = ()
PARTS = {}
# The spray at the foot of the falls.
SPRITES = pick_clouds('cloudSoft', 'cloudRagged')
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

LIGHTS = read_lights('akerselva')
# The numbers of the shader count up to so many seconds (see src/painted/views/akerselva/water.js).
MOST_SECONDS = 4
# In high water the falls cover so many more pixels of the rocks at each side.
MORE_WATER = 7
# The numbers of the shader say how far inside the painted water a pixel lies, from so many units outside it to so many inside.
BANK_UNITS = (-3, 12)

# Shapes on the sheet, as a picture viewer shows them.
POOL = [
    *((0, 828), (150, 826), (230, 790), (262, 772), (1100, 772), (1170, 800), (1260, 836)),
    *((1290, 858), (1390, 884), (1400, 886), (1300, 890), (1176, 916), (1180, 943), (0, 943)),
]
FALLS = [
    *((410, 512), (1034, 512), (1080, 560), (1084, 740), (1096, 772), (270, 772), (300, 736)),
    *((400, 640), (410, 540)),
]
# The water that runs out under the log house begins lower.
LOW_SOURCE = (408, 538, 452, 550)
MILL, LOG_HOUSE = (240, 205, 420, 520), (298, 404, 470, 550)
ROOF = (298, 404, 470, 462)
SECOND_MILL = (418, 366, 627, 512)
# The upper edge of its roof. A tree stands right behind it.
SECOND_RIDGE = [(533, 378), (547, 380), (600, 399), (626, 408)]
BRIDGE = (612, 446, 1048, 532)
# Here the 2 paintings differ a bit, but no leaves hang there: the logs, the panes of the second mill, and the green panes of
# the red house.
NO_LEAVES = (
    *((318, 466, 457, 516), (478, 396, 627, 440)),
    *((1125, 383, 1153, 414), (1207, 382, 1236, 413)),
)
# The walls of granite stand steep: snow lies only on their top.
GRANITE = QUAY, (1040, 469, 1150, 540)
# Over this row only small moss grows on the pier. Under the end of the beam lies no snow.
PIER_MOSS, UNDER_BEAM = 505, (QUAY[0], SPAN[3], SPAN[2], SPAN[3] + 8)
RAIL = (612, 440, 1048, 470)
# The bridge lands on stone at both ends, and a second one goes on to the log house (see check_painting.py).
STANDS_ON = [
    ('The left end of the bridge', 580, 490, 'rock'),
    ('The bridge over the left fall', 510, 484, 'built'),
    ('The bridge at the log house', 460, 484, 'built'),
    ('The right end of the bridge', 1052, 490, 'rock'),
]
PILLAR = (832, 496, 860, 532)
# The stone wall under the log house and the terrace.
FOUNDATION = (240, 516, 410, 600)
RED_HOUSE = (1070, 288, 1300, 450)
# Where snow lies on the houses, as the lower edge of each strip of it: the roofs, the rails and the deck of the terrace and
# of the bridge, the gable and the doorstep of the log house, and the cap of the chimney.
SECOND_ROOF = [(418, 385), (541, 386), (624, 411)]
LEDGES = [
    [(230, 224), (345, 219), (420, 302)],
    [(228, 495), (283, 495)],
    [(281, 494), (347, 509)],
    [(281, 532), (347, 538)],
    [(457, 473), (1121, 473)],
    [(474, 453), (1121, 453)],
    [(396, 453), (432, 419), (464, 463)],
    [(1190, 296), (1226, 296)],
]
# The chimneys of the second mill.
SECOND_CHIMNEYS = (475, 364, 492, 379), (520, 367, 536, 379)
AWNINGS = (351, 264, 376, 293), (377, 285, 400, 311), (351, 326, 378, 354), (377, 343, 400, 368)
LOG_ROOF = [(296, 456), (330, 418), (434, 410), (472, 464), (462, 466), (434, 421), (398, 455)]
RED_ROOF = [(1072, 376), (1098, 322), (1284, 318), (1268, 366), (1266, 371)]
CHIMNEY = (1192, 288, 1226, 341)
TRUNK = [
    *((0, 440), (150, 420), (110, 480), (70, 560), (80, 690), (140, 790), (230, 770), (230, 800)),
    *((150, 826), (0, 828)),
]
# Under these rows, one for each column, the far bank stands behind the bare trees, and not the sky (see day_sky.py). Its wood
# is uneven like the tops of trees.
COLUMNS = np.arange(1536)
LOWEST_SKY = 437 + 4 * np.sin(COLUMNS / 11) + 3 * np.sin(COLUMNS / 4.3) + 2 * np.sin(COLUMNS / 1.9)
# The branch of the big tree at the right, that hangs over the river and before the far trees.
NEAR_TREE = [
    *((700, 78), (1536, 78), (1536, 520), (1380, 520), (1330, 400), (1300, 300), (1210, 236)),
    *((1080, 232), (1010, 268), (930, 294), (900, 340), (780, 280), (780, 200), (700, 180)),
]


def read_bare(p, bare):
    p.rgb, p.bare = repair(p.rgb), repair(bare)
    p.light = p.rgb @ GREY / 255


def fix_bare(p, _):
    return keep_what_is_solid(p, p.bare)


def describe(p):
    s = Sheet(p, HORIZON)
    r, g, b = (p.rgb[..., i] for i in range(3))
    differs = np.abs(p.bare - p.rgb).max(-1) > 30
    sky, bare_sky = is_sky(p.rgb) & (s.y < 520), is_sky(p.bare, 60) & (s.y < LOWEST_SKY)
    pool = p.on_sheet(*POOL)
    least = np.minimum(np.minimum(r, g), b)
    white = p.on_sheet(*FALLS) & ((least > 118) & (b > r + 2) | ((s.y < 534) & (b > r + 14)))
    white = clean(widen(clean(white, 3), 1), 5) & ~pool & ~sky
    white = fill_spots(white) & p.on_sheet(*FALLS) & ~pool & ~sky
    p.fix_edges(sky)
    r, g, b = (p.rgb[..., i] for i in range(3))
    green = (g > r + 8) & (g > b + 12)

    behind_roof = (s.x > 533) & (s.x < 627) & (s.y < s.at(SECOND_RIDGE))
    walls = s.boxes(MILL, SECOND_MILL, RED_HOUSE, BRIDGE, QUAY, LOG_HOUSE) & ~behind_roof
    plants = (green | (differs & ~walls)) & ~pool & ~white & ~sky
    # Dark leaves between the bars of the rail are no iron.
    plants |= (
        s.box(*RAIL) & (np.abs(p.bare - p.rgb).max(-1) > 10) & (g > r + 3) & (g > b - 4) & ~sky
    )
    moss = plants & ~differs & (s.y > 500)
    # Pale leaves before a wall are no brick: they fall too.
    pale = walls & differs & (g > 0.88 * r) & (g > b + 14)
    plants |= widen(pale, 1) & walls & differs & ~pool & ~white & ~sky
    trees = plants & ~moss & ~s.box(*ROOF)
    trees &= ~s.boxes(*NO_LEAVES) | behind_roof
    # Moss in the joints of the pier is no leaf that falls.
    trees &= ~(s.box(*QUAY) & (s.y < PIER_MOSS))
    # Between the second beam and the water there are only leaves.
    trees |= s.box(SPAN[0], SPAN[3], QUAY[0], 512)
    trees = clean(trees, 3) & ~sky & ~pool & ~white
    # The pale spots in a crown are light on its leaves.
    trees |= narrow(widen(trees, 3), 3) & (s.y < LOWEST_SKY) & (p.light > 0.6) & ~sky & ~walls

    p.set(np.ones(p.shape, bool), 'rock')
    p.set(s.boxes(MILL, SECOND_MILL, RED_HOUSE, BRIDGE, LOG_HOUSE), 'built')
    p.set(s.box(*MILL) & (s.y > 545), 'rock')
    p.set(s.boxes(QUAY, COPING) & ~green & ~white, 'rock')
    # Under the bridge are the tops of the rocks, and its pillar.
    p.set(s.box(*BRIDGE) & (s.y > 497) & ~s.box(*PILLAR), 'rock')
    set_distances(p, s, green | differs, pool)
    p.set(trees, 'leaf')
    # The iron of the rail stands still before them.
    dark = [(c @ GREY < 62) & (np.ptp(c, -1) < 30) for c in (p.rgb, p.bare)]
    p.set(s.box(*RAIL) & dark[0] & dark[1], 'built')
    second = s.boxes(SPAN, *get_iron()) & ~s.box(552, 470, 1042, 540)
    p.set(second, 'built')
    p.away[second] = 6
    roof = s.box(*ROOF) & green & ~second
    p.set(roof, 'grass')

    # Bare twigs reach a bit farther than the leaves, and the sky shows between them.
    p.is_high = s.y < 470
    p.set(trees & bare_sky & p.is_high, 'crown')
    twigs = sky & ~bare_sky & p.is_high
    p.rgb = np.where(twigs[..., None], grow(p.rgb, trees, 14), p.rgb)
    p.set(twigs, 'twig')
    p.set(sky & ~twigs, 'sky')
    p.away[sky & ~twigs] = 60
    near_leaves = sky & ~twigs & widen(trees & p.is_high, 4)
    p.rgb = np.where(near_leaves[..., None], grow(p.rgb, ~near_leaves, 5), p.rgb)

    p.set(pool, 'water')
    p.lay_floor(pool, HORIZON)
    stones = ~pool & (s.y > 790)
    p.measure_mirror(np.zeros(p.shape, bool), pool, np.zeros(p.shape, bool), HORIZON)

    leaves = p.has('leaf', 'crown', 'twig')
    p.sway[leaves] = np.interp(p.away, [1.4, 3, 8], [0.42, 0.2, 0.07])[leaves]
    p.sway[roof] = 0.1
    p.turn[~pool] = 1
    p.turn[p.has('built', 'rock')] = 0
    set_falling(p, leaves, 4)
    p.turn[roof] = 0.55
    # The pier, the second beam and the new rails stand before the windows of the second mill.
    hidden = trees | sky | roof | s.boxes(QUAY, SPAN, *get_iron())
    # With this seed one window of the red house is lit until late, and the other one only in the evening.
    set_lights(p, LIGHTS['buildings'], hidden, far=('mill behind',), seed=10)
    # The ochre frames of the mill do not glow.
    r, b = p.rgb[..., 0], p.rgb[..., 2]
    p.set(p.has('window') & s.box(*MILL) & (r > b + 50) & (p.light > 0.3), 'built')
    # Moss gets white before the bare rock, and the thin twigs only on their upper side.
    p.snow_late[moss] = -0.42
    p.snow_late[p.has('rock') & ~moss] = -0.22
    p.snow_late[stones & p.has('rock')] = -0.42
    lay_snow(p, s, (p.has('built', 'window') | s.box(*FOUNDATION)) & ~leaves & ~roof & ~pool)
    moss &= ~s.box(QUAY[0], QUAY[1], QUAY[2], PIER_MOSS)
    keep_snow_off(p, s.boxes(*GRANITE) & p.has('rock') & ~moss, 4)
    p.snow_late[s.box(*UNDER_BEAM)] = 2
    frost_trees(p, leaves, 0.9, p.bare)
    low = leaves & (s.y > 500)
    frost_trees(p, low, 1.6, p.bare, 0.02)
    set_falls(p, s, white, pool)


def lay_snow(p, s, houses):
    """Snow lies on the roofs, the awnings, the rails and the sills, and not on a wall."""
    p.snow_late[houses] = 2
    for ledge in LEDGES:
        low = s.at(ledge)
        inside = (s.x > ledge[0][0]) & (s.x < ledge[-1][0])
        p.snow_late[houses & inside & (s.y < low) & (s.y > low - 4)] = -0.2
    roofs = s.box(*SECOND_MILL) & (s.y < s.at(SECOND_ROOF)) & ~s.boxes(*SECOND_CHIMNEYS)
    roofs |= p.on_sheet(*RED_ROOF) & ~s.box(*CHIMNEY)
    roofs |= s.boxes(*AWNINGS) & (p.rgb[..., 0] > 150) & (p.rgb[..., 2] < 90)
    roofs |= p.on_sheet(*LOG_ROOF)
    p.snow_late[houses & roofs] = -0.6
    for building in LIGHTS['buildings']:
        for (left, _), _, (right, low_right), (_, low_left) in building['windows']:
            sill = s.at([(left, low_left), (right, low_right)])
            under = (s.x > left - 1) & (s.x < right + 1) & (s.y > sill) & (s.y < sill + 4)
            p.snow_late[houses & under] = -0.2


def fill_spots(white):
    """A dark drop in the white water is no rock: only what is wider than 9 pixels stays."""
    rock = ~widen(white, 5)
    for _ in range(12):
        rock = widen(rock, 1) & ~white
    return ~rock


def set_distances(p, s, plants, pool):
    p.away[:] = np.interp(s.y, [440, 512, 772, 943], [7, 5.6, 3.1, 1.2])
    p.away[s.box(*SECOND_MILL)] = 11
    p.away[s.box(*BRIDGE) & ((s.y < 497) | s.box(*PILLAR))] = 6
    p.away[s.box(*RED_HOUSE)] = 7
    far_trees = plants & (s.y < 512) & (s.x > 418) & ~s.box(*RED_HOUSE)
    p.away[far_trees & (s.x < 1090)] = 8.5
    p.away[far_trees & (s.x >= 1090)] = 7.6
    mill = s.box(*MILL)
    p.away[mill] = np.interp(s.x, [240, 418], [3.2, 6])[mill]
    p.away[s.box(*LOG_HOUSE)] = 4.6
    # The bank at the right comes toward us without a step.
    down = (1536 - s.x) * 0.8 + (943 - s.y)
    bank = (s.x > 1150) & (s.y > 440) & ~pool & ~s.box(*RED_HOUSE)
    p.away[bank] = np.interp(down, [0, 260, 560, 800], [1.15, 1.7, 3.6, 6])[bank]
    p.away[p.on_sheet(*NEAR_TREE) & (plants | (s.x > 1310))] = 1.6
    trunk = p.on_sheet(*TRUNK)
    willow = trunk | (plants & (s.x < 545) & (s.y < 340)) | (plants & (s.x < 300))
    p.away[willow & (s.y < 830)] = 1.8
    # From the near leaves to the far ones there is no line, or it shows in the fog.
    leaves = plants & (s.x > 1040) & (s.y < 780)
    soft = np.exp(blur_inside(np.log(p.away), leaves, 12 * p.unit))
    p.away[leaves] = soft[leaves]


def set_falls(p, s, white, pool):
    """Where the water falls, and where it covers the rock when the river is high."""
    rock = p.has('rock') & (s.y > 520) & (s.y < 772) & (s.x > 262)
    # A light spot on a rock is no water.
    white = white & widen(clean(white, 9), 6)
    wet = white | (widen(white, MORE_WATER) & rock)
    wet = clean(wet, 3) | white
    source = wet & ((s.y < 517) | s.box(*LOW_SOURCE))
    goal = wet & (widen(pool, 2))
    seconds, edge = measure_fall(p, wet, source, goal)
    p.set(wet, 'stream')
    p.away[wet] = np.interp(p.y, [181, 289], [5.6, get_floor_away(289.2, HORIZON)])[wet]
    p.sway[wet] = np.clip(seconds / MOST_SECONDS, 0, 1)[wet]
    # The columns of the edge, from 160 to 448.
    p.turn[wet] = np.clip((edge - 160) / 288, 0, 1)[wet]
    # The pool and the lip are no banks.
    inside = get_distance_to(~white & ~pool & (s.y > 514), round(BANK_UNITS[1] * p.unit))
    outside = get_distance_to(white, round(-BANK_UNITS[0] * p.unit) + 1)
    bank = np.where(white, inside, -outside) / p.unit
    p.glow[wet] = np.interp(bank, BANK_UNITS, (0, 1))[wet]
