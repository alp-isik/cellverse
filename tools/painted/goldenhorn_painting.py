"""Istanbul from the Galata Bridge: the hill of the old city over the Golden Horn, with the Süleymaniye Mosque and the Beyazıt
Tower (see make-whole.py). Few trees lose their leaves, so code draws the bare ones."""

import numpy as np

from bare_trees import BARK, draw_bare_trees, fill_behind
from city_masks import SKY, Sheet, frost_trees, is_sky, set_falling
from city_windows import (
    HOME,
    leave_dark,
    light_behind,
    light_up,
    name_shapes,
    set_walls,
    split_shapes,
)
from goldenhorn_windows import WALLS
from oslo_pieces import MIDDLES, pick
from painted_pieces import GREY
from whole_painting import SHEET_TOP, SNOW_START, clean, widen

PAINTING = BARE = 'golden-horn/summer-nano.png'
# The water is one level floor, 8 m under us: 1 bottom is 84 m.
HORIZON = 238.3
GREEN_SPRITES = ()
PARTS = {}
# The small motorboat has its picture with the ones of Oslo.
SPRITES = {name: (f'../oslo/{sheet}', *rest) for name, (sheet, *rest) in pick('motorboat').items()}
__all__ = ['GREEN_SPRITES', 'MIDDLES', 'PAINTING', 'PARTS', 'SPRITES']

# The row where the water begins.
SHORE = 723.5
# The hulls that lie at the quay go a bit deeper: the first column, the last one and the row of the water line.
HULLS = [
    *((1034, 1078, 725), (1082, 1176, 725), (1178, 1256, 726), (1258, 1335, 726)),
    *((1337, 1411, 725), (1411, 1490, 726), (1500, 1537, 725)),
]
# The moored boats with all their decks.
BOATS = [(left, 657 if left < 1490 and left > 1035 else 665, right) for left, right, _ in HULLS]
PIER = (297, 662, 721, SHORE)
QUAY = [(0, 663), (440, 661), (722, 660), (735, 688), (1033, 688), (1033, 712), (0, 712)]
# How far away the slope is at a row of the sheet.
SLOPE = [430, 470, 540, 600, 662, 690], [12, 10.5, 7.6, 5.7, 4.9, 4.5]
MOSQUE = [
    *((883, 466), (883, 408), (905, 404), (907, 372), (944, 360), (946, 330), (970, 316)),
    *((994, 304), (1020, 316), (1044, 330), (1048, 352), (1065, 362), (1068, 380), (1100, 396)),
    *((1100, 412), (1196, 428), (1196, 466)),
]
# The 4 minarets of the Süleymaniye: the column of the middle, the top, the lowest balcony and the foot.
MINARETS = [
    (1072, 256, 365, 384),
    (1109, 222, 348, 430),
    (1230, 322, 380, 400),
    (1274, 298, 388, 458),
]
TOWER = [
    *((69, 260), (73, 260), (80, 292), (82, 340), (90, 348), (88, 372), (83, 392), (83, 460)),
    *((59, 460), (59, 392), (55, 372), (52, 348), (61, 340), (63, 292)),
]
RUSTEM_MINARET = [(549, 404), (553, 404), (561, 480), (558, 556), (546, 556), (541, 480)]
# The trees that lose their leaves: the box of the crown, the column of the trunk, the row of the foot and how far away it is.
HILL_TREES = [
    *(
        ((0, 440, 57, 464), 28, 464),
        ((92, 444, 168, 465), 116, 465),
        ((180, 394, 256, 456), 221, 458),
    ),
    *(((246, 388, 320, 452), 282, 452), ((326, 404, 378, 424), 352, 424)),
    *(((376, 384, 436, 446), 406, 446), ((326, 432, 363, 461), 345, 461)),
    *(((427, 408, 492, 457), 460, 460), ((486, 414, 547, 457), 523, 461)),
    *(((555, 426, 601, 460), 575, 461), ((783, 422, 808, 455), 796, 460)),
    *(((905, 432, 938, 463), 921, 467), ((943, 442, 981, 466), 962, 468)),
    *(((1070, 424, 1133, 466), 1104, 467), ((1188, 394, 1259, 454), 1228, 463)),
    *(((1268, 404, 1314, 456), 1293, 460), ((1328, 415, 1369, 454), 1350, 458)),
    *(((1364, 412, 1407, 456), 1385, 460), ((1484, 436, 1537, 466), 1511, 468)),
]
NEAR_TREES = [((432, 550, 539, 646), 488, 658, 5.1), ((1007, 598, 1070, 672), 1038, 694, 4.5)]
QUAY_TREES = [
    *(((736, 655, 766, 692), 750, 707), ((772, 655, 803, 692), 788, 707)),
    *(((807, 664, 831, 692), 818, 707), ((852, 652, 882, 692), 868, 707)),
    *(((878, 662, 906, 692), 892, 707), ((924, 662, 955, 694), 939, 707)),
    *(((959, 652, 991, 692), 974, 707), ((1006, 658, 1034, 692), 1018, 707)),
]
TREES = [
    *((*tree, 11) for tree in HILL_TREES),
    *NEAR_TREES,
    *((*tree, 4.1) for tree in QUAY_TREES),
]
# The Rüstem Pasha Mosque looks the same on both sides of this column. Its wall has no windows between these 2 columns.
MOSQUE_MIDDLE, MOSQUE_WALL = 499.5, (522, 534)
# What stands before it, behind the big tree, from the back to the front: the shape, and the way to the place it comes from. The lead
# roof of its porch, the houses under it, and the red roofs of the 2 white houses at the foot of the slope.
BEHIND_BIG_TREE = [
    ([(516, 579), (546, 579), (546, 602), (499, 602)], (50, 0)),
    ([(432, 594), (441, 594), (441, 609), (432, 609)], (-25, 0)),
    (
        [
            *((431, 582), (442, 582), (449, 575), (475, 575), (483, 583), (523, 583), (535, 590)),
            *((535, 618), (431, 618)),
        ],
        (-112, -24),
    ),
    ([(441, 618), (535, 618), (535, 631), (441, 631)], (-112, -37)),
    ([(441, 630), (484, 630), (484, 639), (441, 639)], (-66, -50)),
    ([(486, 638), (494, 630), (529, 630), (540, 638), (540, 639), (486, 639)], (-113, -50)),
]
# What stands behind the other trees, from another place: left, top, right, bottom, and the way to the place it comes from.
BEHIND = [
    # The upper windows of the 2 white houses look like the lower ones.
    ((440, 639, 540, 647), (0, 10)),
    # The arches of the rose house stand 27 pixels apart, and the panes of the glass tower 14.
    *(
        ((748, 640, 771, 688), (81, 0)),
        ((771, 640, 805, 688), (54, 0)),
        ((805, 640, 833, 688), (27, 0)),
    ),
    *(((850, 640, 878, 688), (-27, 0)), ((878, 640, 908, 688), (-54, 0))),
    *(
        ((922, 640, 936, 686), (-14, 0)),
        ((936, 640, 952, 686), (-28, 0)),
        ((955, 648, 994, 688), (0, -44)),
    ),
    *(
        ((900, 430, 942, 466), (128, 0)),
        ((942, 440, 985, 468), (76, 0)),
        ((1118, 420, 1136, 467), (18, 0)),
    ),
    ((326, 431, 366, 462), (-44, 0)),
]
# The trees of the hill that stand before a house.
BEFORE_HOUSES = [
    (322, 432, 367, 462),
    (803, 420, 812, 462),
    (900, 430, 985, 470),
    (1066, 420, 1200, 470),
]
# Walls and minarets that go on behind a tree: the first column, the last one, the rows, and how many rows over them repeat.
COLUMNS = [
    *((1220, 1240, 394, 458, 9), (1264, 1284, 402, 458, 8), (1066, 1101, 425, 467, 12)),
    *((1101, 1118, 420, 467, 14),),
]
# Lines where one thing ends before another one of its color (see find_fog_cuts in check_painting.py): the decks of the
# boats, and the roof of the pier house.
REAL_EDGES = {('row', 656), ('row', 661)}
# So many of the homes never have a light on.
DARK_HOMES = 0.42
# Where the windows of the many small houses are.
HOUSES = [
    *((0, 462, 440, 596), (440, 462, 880, 545), (880, 486, 1120, 545), (1112, 462, 1537, 662)),
    *((548, 545, 676, 600), (440, 636, 548, 662), (1060, 545, 1112, 662), (950, 545, 1060, 584)),
    *((715, 612, 748, 660), (257, 434, 424, 458)),
]


def fix_bare(p, _):
    return p.bare


def describe(p):
    s = Sheet(p, HORIZON)
    r, g, b = (p.rgb[..., i] for i in range(3))
    sky = is_sky(p.rgb, 40) & (s.y < 466)
    green = (g > r + 12) & (g > b + 14)
    hulls = np.zeros(p.shape, bool)
    for left, right, foot in HULLS:
        hulls |= s.box(left, 700, right, foot)
    water = (s.y > SHORE) & ~hulls
    trees, trunks = find_trees(p, s, green)
    sky &= ~trees & ~trunks
    p.fix_edges(sky)

    p.set(np.ones(p.shape, bool), 'built')
    p.away[:] = np.interp(s.y, *SLOPE)
    boats = np.any([s.box(left, top, right, 724) for left, top, right in BOATS], 0) | hulls
    pier = s.box(*PIER)
    paving = p.on_sheet(*QUAY) & ~boats & ~pier & ~trees & ~trunks
    p.set(paving, 'path')
    p.away[paving] = np.interp(s.y, [660, 712], [4.6, 3.95])[paving]
    front = (s.y > 711) & ~water & ~boats
    p.away[front | pier] = 3.9
    p.away[boats] = 3.85
    p.set(water, 'water')
    p.away[water] = np.minimum(p.away[water], 3.9)
    p.lay_floor(water, HORIZON)
    mosque = p.on_sheet(*MOSQUE) & (s.y < 466)
    shafts = np.zeros(p.shape, bool)
    for x, top, _, foot in MINARETS:
        shafts |= s.box(x - 14, top, x + 14, foot)
    tower = p.on_sheet(*TOWER)
    p.away[mosque | shafts] = 11.2
    p.away[tower] = 12
    bushes = green & ~trees & ~trunks & ~water
    p.set(bushes, 'needle')
    p.set(sky, 'sky')
    p.away[sky] = 60

    p.measure_mirror(np.zeros(p.shape, bool), water, np.zeros(p.shape, bool), HORIZON)
    p.turn[:] = 1
    p.turn[p.has('built', 'path')] = 0
    p.sway[trees] = 0.08
    set_falling(p, trees, 4)
    lay_snow(p, s, r, g, b)
    draw_winter(p, s, trees, trunks)
    light_city(p, s, trees | trunks | bushes, mosque | shafts, tower)


def find_trees(p, s, green):
    """The crowns and the trunks of the trees that lose their leaves."""
    crowns, trunks = np.zeros(p.shape, bool), np.zeros(p.shape, bool)
    leafy = clean(green | (widen(green, 3) & (p.light < 0.22)), 3)
    has_green = p.rgb[..., 1] > p.rgb[..., [0, 2]].mean(-1) + 6
    for box, x, foot, away in TREES:
        crown = s.box(*box) & leafy
        # Its rim has some of the sky or of a wall in it. A wall has no green, and would be a yellow line around it in the fall.
        crown |= widen(crown, 2) & ~is_sky(p.rgb, 40) & has_green
        crown &= ~p.on_sheet(*RUSTEM_MINARET)
        trunk = s.box(x - 5, box[3] - 12, x + 5, foot) & (p.light < 0.34) & ~crown
        crowns |= crown
        trunks |= trunk
        p.away[crown | trunk] = away
    p.tree_away = p.away.copy()
    return crowns, trunks & ~crowns


def lay_snow(p, s, r, g, b):
    """Snow lies on the red roofs, the domes of lead and the decks of the boats, and not on a wall."""
    walls = p.has('built')
    p.snow_late[walls] = 2
    roofs = (r > 1.28 * g) & (r > 1.4 * b) & (r > 110) & (s.y < np.where(s.x < 440, 604, 655))
    lead = (b > r + 4) & (p.light > 0.36) & (p.light < 0.86) & (s.y < 612)
    flat = (s.y > 657) & (s.y < 668) & (p.light > 0.8) & (s.x > 1033)
    p.snow_late[walls & (roofs | clean(lead, 3)) & ~s.box(257, 434, 424, 460)] = -0.5
    p.snow_late[walls & (flat | (s.box(*PIER) & (s.y < 666)))] = -0.3


def draw_winter(p, s, crowns, trunks):
    hidden = widen(crowns, 3) & ~trunks
    start = np.zeros(p.shape)
    for kind, value in SNOW_START.items():
        start[p.has(kind)] = value
    layers = np.dstack([p.rgb, p.away, start + p.snow_late])
    behind = fill_behind(layers, hidden)
    for (left, top, right, bottom), (across, down) in BEHIND:
        rows = slice(top - SHEET_TOP, bottom - SHEET_TOP)
        source = slice(rows.start + down, rows.stop + down)
        own = hidden[rows, left:right, None]
        behind[rows, left:right] = np.where(
            own, layers[source, left + across : right + across], behind[rows, left:right]
        )
    draw_behind_big_tree(p, s, layers, hidden, behind)
    # The side of the old stone tower that lies in the shade has the stones of its light side.
    shade = np.s_[596 - SHEET_TOP : 687 - SHEET_TOP, 1006:1059]
    light = layers[594 - SHEET_TOP : 640 - SHEET_TOP, 953:1006]
    stones = np.vstack([light, light])[: 687 - 596]
    stones[..., :3] *= 0.66
    behind[shade] = np.where(hidden[shade][..., None], stones, behind[shade])
    # Most trees of the hill stand before the sky.
    open_ = hidden & (s.y < np.where(s.x < 180, 461, 456)) & ~s.boxes(*BEFORE_HOUSES)
    behind[open_] = [*SKY, 60, 2]
    for left, right, top, bottom, high in COLUMNS:
        for row in range(top - SHEET_TOP, bottom - SHEET_TOP):
            source = top - SHEET_TOP - high + (row - top + SHEET_TOP) % high
            own = hidden[row, left:right, None]
            behind[row, left:right] = np.where(
                own, layers[source, left:right], behind[row, left:right]
            )
    twigs = np.ones((*p.shape, 1))
    # A tree on the hill is small: it needs fewer twigs.
    for trees, finest, wide in (
        (HILL_TREES, 0.3, 0.1),
        # As thick as their painted trunks.
        ([tree[:3] for tree in NEAR_TREES], 0.14, 0.16),
        (QUAY_TREES, 0.2, 0.1),
    ):
        places = [(x, foot - SHEET_TOP, foot - box[1]) for box, x, foot in trees]
        twigs *= draw_bare_trees(p.shape, places, finest=finest, wide=wide, uneven=0.1)
    # The leaves that no twig holds fall first. A spot of a few pixels is the end of a twig that is too thin to see.
    holds = twigs[..., 0] < 0.6
    for rows, columns in split_shapes(name_shapes(widen(holds, 1))):
        holds[rows, columns] &= len(rows) > 24
    p.turn[crowns & ~widen(holds, 3)] *= 0.25
    colors, late = behind[..., :3], behind[..., 4]
    over_sky = crowns & is_sky(colors, 34)
    p.set(crowns, 'leaf')
    p.set(trunks, 'bark')
    p.set(over_sky & (twigs[..., 0] > 0.8), 'crown')
    p.away[crowns | trunks] = p.tree_away[crowns | trunks]
    bare = colors * twigs + BARK * (1 - twigs)
    bare = np.where(over_sky[..., None], BARK + 40 * twigs, bare)
    p.bare = np.where(crowns[..., None], bare, p.rgb)
    frost_trees(p, crowns, 1, p.bare)
    p.snow_late[trunks] = 2
    between = crowns & ~over_sky & (twigs[..., 0] > 0.8)
    p.snow_late[between] = (late - SNOW_START['leaf'])[between]
    light_homes_behind(p, s, colors @ GREY / 255, between)


def draw_behind_big_tree(p, s, layers, hidden, behind):
    left, top, right, bottom = 432, 548, 546, 640
    rows, columns = np.nonzero(hidden & s.box(left, top, right, bottom))
    other = np.round(2 * MOSQUE_MIDDLE - 1 - columns).astype(int)
    # What the tree hides on both sides is the arch, and under it the wall.
    first, last = MOSQUE_WALL
    ledge = 564 - SHEET_TOP
    is_wall = hidden[rows, other] & (rows > ledge - 4)
    other = np.where(hidden[rows, other], columns + 9, other)
    other[is_wall] = (first + columns % (last - first))[is_wall]
    behind[rows, columns] = layers[np.where(is_wall, np.maximum(rows, ledge), rows), other]
    for shape, (across, down) in BEHIND_BIG_TREE:
        rows, columns = np.nonzero(hidden & p.on_sheet(*shape))
        behind[rows, columns] = layers[rows + down, columns + across]
    own = hidden & s.box(left, top, right, bottom)
    behind[own, 3] = np.interp(s.y, *SLOPE)[own]


def light_homes_behind(p, s, light, seen):
    """The windows of the small houses behind the big tree."""
    random = np.random.default_rng(6)
    sorts = np.zeros(p.shape)
    panes = s.box(433, 575, 546, 641) & p.has('leaf') & (light < 0.33)
    for rows, columns in split_shapes(name_shapes(panes)):
        if is_window(rows, columns) and random.random() > DARK_HOMES:
            sorts[rows, columns] = HOME
    light_behind(p, sorts, seen)


def light_city(p, s, plants, mosque, tower):
    """Every light at night. The big houses are a list (see goldenhorn_windows.py). Each small dark hole in the houses of the slope
    is a window."""
    walls = p.has('built')
    warm = p.rgb[..., 0] > p.rgb[..., 2] - 8
    dark = walls & (p.light < 0.33) & ~widen(plants, 5)
    # The light on the big mosque is strongest on the arches under the dome, and gets weaker to every side.
    glow = 0.34 * np.exp(-(((s.x - 992) / 64) ** 2) - ((s.y - 420) / 75) ** 2)
    p.turn[mosque & walls] = glow[mosque & walls]
    for x, top, balcony, _ in MINARETS:
        p.turn[walls & warm & s.box(x - 14, top, x + 14, balcony + 6)] = 0.48
    p.turn[walls & p.on_sheet(*RUSTEM_MINARET) & (s.y < 486)] = 0.42
    dome = ((s.x - 499) / 46) ** 2 + ((s.y - 526) / 32) ** 2 < 1
    p.turn[walls & ((dome & (s.y < 526)) | s.box(453, 526, 545, 546))] = 0.12
    # The weather light shines on all of the tower, most of it on its upper floors (see life.js of the view).
    p.turn[tower & walls] = np.interp(s.y, [376, 460], [1, 0.52])[tower & walls]
    light_holes(p, dark & s.boxes(*HOUSES), HOME, late=DARK_HOMES, far=0.25)
    set_walls(p, s, WALLS, plants | s.boxes(*[(left, 655, right, 725) for left, _, right in BOATS]))


def is_window(rows, columns):
    """A window is a whole upright rectangle, and the shade at the edge of a roof is not."""
    count, wide, high = len(rows), np.ptp(columns) + 1, np.ptp(rows) + 1
    if not 5 <= count <= 150 or not 2 <= wide <= min(12, 1.3 * high) or high > 24:
        return False
    return count >= 0.8 * wide * high


def light_holes(p, dark, sort, late, far, seed=5):
    """Each dark shape is one window. late: how many of them never have a light. far: how much weaker they are."""
    names = name_shapes(dark)
    random = np.random.default_rng(seed)
    for rows, columns in split_shapes(names):
        turn, white, bright = random.random(3)
        if not is_window(rows, columns):
            continue
        hue, strength = 0.7 * white * white, (0.5 + 0.5 * bright) * (1 - far)
        light_up(p, (rows, columns), sort, leave_dark(turn, late), hue, strength)
