"""The street Damstredet with no leaves and no flowers (see damstredet_painting.py). No second painting shows it, so code takes the
plants away: the walls go on behind them with their own boards, bricks and plaster, and bare trees and dry stems stand there."""

import numpy as np

from bare_trees import BARK, draw_bare_trees
from painted_pieces import grow
from whole_painting import SHEET_TOP, clean, make_noise, widen

# Shapes on the sheet, as a picture viewer shows them.
# The 2 old trunks on the slope with their boughs, and the edge of the slope behind the black house.
TRUNKS = [
    [
        *((8, 78), (44, 78), (47, 200), (47, 252), (51, 266), (58, 274), (44, 272), (32, 277)),
        *((20, 272), (4, 276), (8, 264), (10, 250), (12, 200)),
    ],
    [
        *((92, 178), (99, 140), (105, 78), (113, 78), (112, 130), (117, 152), (146, 137)),
        *((172, 104), (177, 107), (152, 146), (124, 168), (126, 200), (120, 250), (114, 285)),
        *((106, 306), (106, 317), (92, 313), (82, 318), (70, 316), (79, 304), (92, 230)),
    ],
]
SLOPE_EDGE = [(0, 250), (60, 262), (106, 286), (140, 300)]
# The bare trees: the column of the trunk, the row of its foot, and how high each one is.
HILL_TREES = [
    *((28, 140, 250), (108, 100, 150), (174, 107, 120), (66, 290, 250), (168, 262, 330)),
    *((236, 240, 220), (296, 246, 150), (340, 252, 110)),
]
STREET_TREE = (745, 694, 176)
SHRUB = [
    *((1296, 772, 210), (1334, 776, 290), (1378, 778, 350), (1424, 780, 410), (1474, 780, 430)),
    (1522, 780, 400),
]
# The garden rises behind it: the upper edge of the ground, from the corner of the white house on.
BANK = [(1350, 526), (1390, 516), (1440, 511), (1490, 496), (1536, 490)]
# The walls of the black and yellow house: its boards end on this row, and its bricks begin on the next one.
HOUSE = (106, 300, 598, 760)
BOARDS_END, BRICKS = 506, 516
COURSES = 26
WINDOW = (238, 532, 338, 643)
# The posts and the bars of the trellis.
TRELLIS_POSTS = [
    *((386, 535, 712), (404, 535, 716), (423, 535, 716), (441, 535, 706)),
    (457, 560, 684),
]
TRELLIS_POSTS += [(475, 560, 684), (494, 556, 664), (512, 552, 658)]
TRELLIS_BARS = [
    *((371, 442, 548), (371, 442, 567), (371, 518, 586), (371, 518, 606), (371, 518, 625)),
    *((371, 518, 644), (371, 505, 664), (371, 482, 684)),
]
CLIMBERS = (398, 742, 190), (432, 744, 226), (466, 742, 180)
# The earth of the bed under it.
BED = (272, 640, 492, 802)
# The white gable, and its red foot.
GABLE = [(1176, 395), (1262, 340), (1350, 394), (1350, 762), (1176, 762)]
FOOT = [(1176, 762), (1350, 762), (1350, 800), (1176, 812)]
FRONT = [(1140, 670), (1176, 670), (1176, 762), (1140, 754)]
# The yellow house down the street, behind the tree: its ridge, its gutter, the upper edge of its stone foot, and the street. They
# go on in the direction of what the tree leaves free.
FAR_HOUSE = [(676, 518), (800, 518), (843, 588), (843, 700), (722, 700), (722, 600), (690, 570)]
FAR_RIDGE, FAR_GUTTER = [(676, 538), (798, 546)], [(676, 584), (852, 598)]
FAR_FOOT, FAR_STREET = [(722, 689), (852, 681)], [(722, 700), (780, 694), (852, 688)]
FAR_ROOF = [(676, 538), (798, 546), (852, 597), (676, 584)]
FAR_DOOR = (757, 638, 782, 692)


def borrow(rgb, hole, clear, shifts):
    """Fills a hole in a wall with the first clear piece of it that lies one of these shifts away."""
    filled, left = rgb.copy(), hole.copy()
    rows, columns = np.indices(hole.shape)
    for across, down in shifts:
        y, x = rows + down, columns + across
        inside = (y >= 0) & (y < hole.shape[0]) & (x >= 0) & (x < hole.shape[1])
        y, x = np.where(inside, y, 0), np.where(inside, x, 0)
        own = left & inside & clear[y, x]
        filled[own] = rgb[y, x][own]
        left &= ~own
    return np.where(left[..., None], grow(filled, clear | (hole & ~left), 60), filled)


def get_shifts(across, down, most):
    """All shifts of so many steps, the nearest ones first."""
    steps = [(i, j) for i in range(-most, most + 1) for j in range(-most, most + 1) if i or j]
    steps.sort(key=lambda at: abs(at[0]) + 2 * abs(at[1]))
    return [(i * across, j * down) for i, j in steps]


def draw_winter(p, s, plants, flowers, sky, posts):
    """Gives the colors of p.bare, the twigs, where the sky shows between them, the twigs beyond the leaves, and the ground of the
    slopes. plants: what loses its leaves. flowers: the garden. posts: what stands before them."""
    noise = make_noise(p.shape, 3, 2.4, 31)[..., None]
    large = make_noise(p.shape, 22, 12, 32)[..., None]
    litter = np.array([70, 60, 54]) + 52 * noise + 26 * large
    bare = p.rgb.copy()
    gone = plants | flowers
    # What is only green in summer is dry and brown.
    light = p.light[..., None]
    bare = np.where(gone[..., None], [38, 30, 26] + light * [150, 124, 102], bare)
    bare = clear_house(p, s, bare, gone)
    bare = clear_far_house(p, s, bare, gone)
    # The plaster of the white house: its side, and its front beside the pot.
    grain = 26 * (make_noise(p.shape, 2, 2, 34)[..., None] - 0.5) + 10 * (large - 0.5)
    for shape, sample in ((GABLE, (1180, 450, 1240, 500)), (FRONT, (1120, 560, 1170, 660))):
        color = np.median(p.rgb[s.box(*sample)], 0)
        bare = np.where((gone & p.on_sheet(*shape))[..., None], color + grain, bare)
    foot = gone & p.on_sheet(*FOOT)
    red = p.on_sheet(*FOOT) & (p.rgb[..., 0] > p.rgb[..., 1] + 40) & (s.x > 1282) & ~gone
    bare = borrow(bare, foot, red, get_shifts(9, 6, 9))

    # The slope behind the houses: dry leaves on the ground.
    slope = gone & (s.x < 140) & (s.y > s.at(SLOPE_EDGE)) & ~((s.x > 105) & (s.y > 300))
    ground = np.array([104, 88, 74]) * (0.72 + 0.4 * large) + 30 * (noise - 0.5)
    fallen = np.clip(5 * make_noise(p.shape, 2.6, 1.8, 40)[..., None] - 3, 0, 0.8)
    ground += fallen * ([164, 112, 54] * (0.6 + 0.6 * noise) - ground)
    bare = np.where(slope[..., None], ground, bare)
    between = gone & s.box(0, 640, 270, 716)
    bare = np.where(between[..., None], 0.62 * litter, bare)
    # Behind the shrub the garden rises, and over it is the sky.
    behind = gone & (s.x > 1350) & (s.y < 800)
    bank = behind & (s.y > s.at(BANK) - 7 * large[..., 0])
    bare = np.where(bank[..., None], ground, bare)
    open_ = behind & ~bank
    open_ |= gone & ((s.x < 420) & (s.y <= s.at(SLOPE_EDGE)) & (s.y < 300))
    open_ |= gone & s.box(1340, 280, 1351, 396)

    kinds = (
        # The trees, a seed, how long their last twigs are, how thick they are, and how uneven.
        (HILL_TREES, 8, 0.12, 0.07, 0.3),
        ([STREET_TREE], 5, 0.11, 0.14, 0),
        (SHRUB, 12, 0.17, 0.05, 0.25),
    )
    trees = np.min(
        [
            draw_bare_trees(p.shape, move(places), seed, finest, wide, uneven)[..., 0]
            for places, seed, finest, wide, uneven in kinds
        ],
        0,
    )
    climbers = draw_bare_trees(p.shape, move(CLIMBERS), 3, finest=0.16, wide=0.05)[..., 0]
    # Before the ground only the boughs show: a thin twig there would be a dot.
    is_twig = trees < np.where(slope | bank, 0.36, 0.62)
    # A shrub stands behind the pot too, whose flowers are gone.
    is_shrub = plants | (flowers & s.box(1430, 734, 1514, 797))
    # Twigs reach a little beyond the leaves of summer, but only before the sky.
    # The ones of the small tree down the street end before the far houses.
    # Beside the lamp hang only the tips of a tree that stands farther right.
    reach = is_twig & sky & widen(plants, 14) & ~s.boxes((600, 0, 1180, 943), (1180, 0, 1325, 400))
    twigs = is_twig & (is_shrub | reach) & ~posts
    bark = BARK + 40 * (1 - trees[..., None]) * noise
    bare = np.where(twigs[..., None], bark, bare)
    stems = flowers & (climbers < 0.6) & s.box(360, 520, 520, 745)
    bare = np.where(stems[..., None], [96, 72, 58], bare)
    bare, dry_stems = draw_garden(p, s, bare, flowers, noise)
    for trunk in TRUNKS:
        own = p.on_sheet(*trunk)
        wood = own & (p.rgb[..., 0] > p.rgb[..., 1] + 7) & (p.light < 0.36)
        whole = borrow(p.rgb, own & ~wood, wood, [(0, i) for i in (-24, 24, -48, 48, -72, 72, -96)])
        # High up only leaves are painted: a bough has the brown of the drawn ones there.
        is_wood = whole[..., 0] > whole[..., 1] + 14
        whole = np.where(is_wood[..., None], whole, 0.7 * BARK + 30 * (noise - 0.5))
        bare = np.where(own[..., None], whole, bare)
        open_ &= ~own
        twigs |= own & plants
    twigs |= dry_stems
    return bare, twigs, open_ & ~twigs, reach, (slope | bank | between) & ~twigs


def move(trees):
    return [(x, foot - SHEET_TOP, high) for x, foot, high in trees]


def clear_house(p, s, bare, gone):
    house = s.box(*HOUSE)
    glass = s.box(*WINDOW)
    boards = house & (s.y < BOARDS_END)
    rail = house & (s.y >= BOARDS_END) & (s.y < BRICKS)
    bricks = house & (s.y >= BRICKS) & ~glass
    holes = gone & house
    bare = borrow(bare, holes & boards, boards & ~gone & (p.light < 0.3), get_shifts(39, 1, 6))
    bare = borrow(bare, holes & rail, rail & ~gone, [(i, 0) for i in range(30, 200, 10)])
    warm = p.rgb[..., 0] > p.rgb[..., 2] + 34
    clear = clean(bricks & ~gone & warm & (p.light > 0.62), 3) & ~s.box(355, 516, 575, 800)
    clear &= ~s.boxes((0, 625, 274, 760), (BED[0], 640, BED[2], BED[3]))
    clear &= p.rgb[..., 1] > p.rgb[..., 2] + 20
    bare = borrow(bare, holes & bricks, clear, get_shifts(23, COURSES, 12))
    # The other half of the window is clear.
    mirrored = bare[:, np.clip(WINDOW[0] + WINDOW[2] - np.arange(p.shape[1]), 0, p.shape[1] - 1)]
    corner = gone & s.box(WINDOW[0], 600, 288, WINDOW[3])
    return np.where(corner[..., None], mirrored, bare)


def clear_far_house(p, s, bare, gone):
    """The house behind the tree goes on as the free part of it: tiles in courses, the gutter, boards, a door and a foot of stone.
    Over its ridge are the grey houses behind it."""
    ridge, gutter, foot = s.at(FAR_RIDGE), s.at(FAR_GUTTER), s.at(FAR_FOOT)
    own = gone & p.on_sheet(*FAR_HOUSE)
    rough = make_noise(p.shape, 4, 3, 33) - 0.5
    grey = np.array([128, 118, 116]) + 16 * rough[..., None]
    course = (gutter - s.y) / 6.4
    low = course % 1
    across = ((s.x + 3 * np.floor(course)) % 6) / 6
    tiles = np.where(low < 0.22, 0.62, 0.86 + 0.2 * low) * np.where(across < 0.2, 0.84, 1)
    roof = np.array([228, 112, 58]) * (tiles + 0.3 * rough)[..., None]
    boards = np.where(s.x % 8 < 1.1, 0.8, 1) + 0.12 * rough
    boards = np.where(s.y < gutter + 8, 0.74, 1) * boards
    wall = np.median(p.rgb[s.box(786, 664, 802, 680)], 0) * boards[..., None]
    joint = ((s.x + 5 * np.floor((s.y - foot) / 5)) % 11 < 1.1) | ((s.y - foot) % 5 < 1)
    stone = (
        np.median(p.rgb[s.box(790, 687, 830, 690)], 0) * (1 - 0.3 * joint + 0.3 * rough)[..., None]
    )
    colors = np.where((s.y < ridge)[..., None], grey, roof)
    colors = np.where((s.y >= gutter)[..., None], [58, 56, 60], colors)
    colors = np.where((s.y >= gutter + 3.5)[..., None], wall, colors)
    colors = np.where((s.y >= foot)[..., None], stone, colors)
    left, top, right, _ = FAR_DOOR
    door = np.median(p.rgb[s.box(773, 656, 779, 684)], 0) * (1 + 0.08 * rough)[..., None]
    seam = (np.abs(s.x - (left + right) / 2) < 0.8) | (np.abs(s.y - 664) < 0.8)
    frame = (s.x < left + 2.4) | (s.x > right - 2.4) | (s.y < top + 2.4)
    door *= np.where(frame, 1.14, np.where(seam, 0.74, 1))[..., None]
    colors = np.where(s.box(*FAR_DOOR)[..., None], np.minimum(door, 255), colors)
    own &= s.y < s.at(FAR_STREET)
    return np.where(own[..., None], colors, bare)


def draw_garden(p, s, bare, flowers, noise):
    """The trellis with dry stems, and dark earth in the bed. Gives the colors, and where the short stems are."""
    for x, top, foot in TRELLIS_POSTS:
        own = flowers & s.box(x - 2.2, top, x + 1.8, foot)
        bare = np.where(own[..., None], np.where((s.x < x - 0.4)[..., None], 150, 116) * SLAT, bare)
    for left, right, y in TRELLIS_BARS:
        own = flowers & s.box(left, y - 2.2, right, y + 1.8)
        bare = np.where(own[..., None], np.where((s.y < y - 0.4)[..., None], 156, 120) * SLAT, bare)
    top = 748 - 26 * make_noise(p.shape, 34, 400, 35) - 5 * make_noise(p.shape, 6, 400, 36)
    clods = make_noise(p.shape, 9, 5, 39)[..., None]
    earth = flowers & s.box(*BED) & (s.y > top)
    bare = np.where(earth[..., None], np.array([40, 32, 28]) + 46 * noise + 50 * clods, bare)
    # Short dry stems stand in the bed and behind the fence.
    column = make_noise(p.shape, 1.6, 400, 37)
    high = 60 * make_noise(p.shape, 5, 400, 38)
    bed = flowers & s.box(*BED) & (s.y > top - high) & (s.y < top + 14) & (column > 0.7)
    garden = flowers & s.box(106, 560, 262, 642) & (s.y > 640 - 1.3 * high) & (column > 0.7)
    dry = bed | garden
    return np.where(dry[..., None], np.array([112, 90, 70]) + 40 * noise, bare), dry


SLAT = np.array([1, 0.68, 0.46])
