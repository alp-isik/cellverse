"""The street Damstredet with no leaves and no flowers (see damstredet_painting.py). No second painting shows it, so code takes the
plants away: the walls go on behind them with their own boards, bricks and plaster, and bare trees and dry stems stand there."""

import numpy as np

from bare_trees import BARK, draw_bare_trees
from painted_pieces import grow
from whole_painting import SHEET_TOP, clean, make_noise, widen

# Shapes on the sheet, as a picture viewer shows them.
# The 2 old trunks on the slope, and the edge of the slope behind the black house.
TRUNKS = [
    [(8, 78), (44, 78), (47, 200), (46, 270), (10, 270), (12, 200)],
    [(92, 158), (122, 168), (126, 200), (120, 250), (112, 285), (86, 312), (80, 300), (92, 230)],
]
SLOPE_EDGE = [(0, 250), (60, 262), (106, 286), (140, 300)]
# The bare trees: the column of the trunk, the row of its foot, and how high each one is.
HILL_TREES = [
    *((28, 200, 290), (106, 215, 260), (66, 290, 170), (176, 262, 170), (250, 240, 130)),
    (318, 246, 110),
]
STREET_TREE = (745, 694, 176)
SHRUB = [
    *((1296, 772, 230), (1330, 776, 320), (1372, 776, 400), (1412, 776, 440), (1452, 776, 470)),
    *((1488, 776, 480), (1526, 776, 440)),
]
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
# The yellow house down the street, behind the tree: its roof, its wall and its door.
FAR_ROOF = [(700, 526), (776, 531), (800, 545), (852, 597), (724, 597)]
FAR_WALL = [(722, 597), (800, 597), (800, 692), (722, 698)]
FAR_DOOR = (757, 640, 781, 692)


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
    """Gives p.bare. plants: what loses its leaves. flowers: the garden. posts: what stands before them."""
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

    # The slope behind the houses: dry leaves on dark earth, and its rocks.
    shade = 0.72 + 0.5 * large
    slope = gone & (s.x < 140) & (s.y > s.at(SLOPE_EDGE)) & ~((s.x > 105) & (s.y > 300))
    rock = s.box(14, 325, 100, 425) & (np.ptp(p.rgb, -1) < 44) & (p.light > 0.34)
    slope &= ~clean(rock, 3)
    # The flowers before its lower half leave only dry leaves there.
    clumps = make_noise(p.shape, 7, 4, 41)
    dry = np.where(s.y > 436, 0.1 + 0.7 * clumps, p.light)[..., None] * [96, 80, 66] + [44, 36, 32]
    bare = np.where(slope[..., None], dry * shade, bare)
    bare = np.where((gone & clean(rock, 3))[..., None], p.rgb, bare)
    between = gone & s.box(0, 640, 270, 716)
    bare = np.where(between[..., None], 0.62 * litter, bare)
    # The far shrub is one haze of twigs below, and thin at its top.
    behind = gone & (s.x > 1350) & (s.y < 800)
    share = np.interp(s.y, [340, 470, 560], [0.3, 0.5, 0.95])
    haze = np.array([92, 82, 88]) + 58 * noise + 24 * large
    haze *= np.interp(s.y, [560, 760], [1, 0.6])[..., None]
    bare = np.where(behind[..., None], haze, bare)
    open_ = behind & (noise[..., 0] > share)
    open_ |= gone & ((s.x < 420) & (s.y <= s.at(SLOPE_EDGE)) & (s.y < 300))
    open_ |= gone & s.box(1340, 280, 1351, 396)

    trees = np.minimum(
        draw_bare_trees(p.shape, move(HILL_TREES), 8, finest=0.17, wide=0.1)[..., 0],
        np.minimum(
            draw_bare_trees(p.shape, move([STREET_TREE]), 5, finest=0.11, wide=0.14)[..., 0],
            draw_bare_trees(p.shape, move(SHRUB), 12, finest=0.14, wide=0.06)[..., 0],
        ),
    )
    climbers = draw_bare_trees(p.shape, move(CLIMBERS), 3, finest=0.16, wide=0.05)[..., 0]
    is_twig = trees < 0.62
    # Twigs reach a little beyond the leaves of summer, but only before the sky.
    reach = is_twig & sky & widen(plants, 14)
    twigs = is_twig & (plants | reach) & ~posts
    bark = BARK + 40 * (1 - trees[..., None]) * noise
    bare = np.where(twigs[..., None], bark, bare)
    stems = flowers & (climbers < 0.6) & s.box(360, 520, 520, 745)
    bare = np.where(stems[..., None], [96, 72, 58], bare)
    bare = draw_garden(p, s, bare, flowers, noise)
    for trunk in TRUNKS:
        own = p.on_sheet(*trunk)
        wood = own & (p.rgb[..., 0] > p.rgb[..., 1] + 7) & (p.light < 0.36)
        whole = borrow(p.rgb, own & ~wood, wood, [(0, i) for i in (-24, 24, -48, 48, -72, 72, -96)])
        bare = np.where(own[..., None], whole, bare)
        open_ &= ~own
        twigs |= own & plants
    return bare, twigs, open_ & ~twigs, reach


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
    tiles = 0.92 + 0.1 * (np.floor(s.y / 5) % 2) + 0.4 * (make_noise(p.shape, 4, 3, 33) - 0.5)
    roof = gone & p.on_sheet(*FAR_ROOF)
    bare = np.where(roof[..., None], np.array([196, 92, 48]) * tiles[..., None], bare)
    wall = gone & p.on_sheet(*FAR_WALL)
    boards = np.where(s.x % 9 < 1.2, 0.86, 1) * np.where(s.y < 603, 0.45, 1)
    yellow = np.median(p.rgb[s.box(786, 664, 802, 682)], 0)
    bare = np.where(wall[..., None], yellow * boards[..., None], bare)
    door = wall & s.box(*FAR_DOOR)
    return np.where(door[..., None], np.array([188, 186, 192]) * boards[..., None], bare)


def draw_garden(p, s, bare, flowers, noise):
    """The trellis with dry stems, and dark earth in the bed."""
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
    garden = flowers & s.box(0, 560, 262, 642) & (s.y > 640 - 1.3 * high) & (column > 0.7)
    return np.where((bed | garden)[..., None], np.array([112, 90, 70]) + 40 * noise, bare)


SLAT = np.array([1, 0.68, 0.46])
