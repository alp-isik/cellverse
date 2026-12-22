"""Oslo from the crossing beside the Parliament: up the main street Karl Johans gate, past the tower of the Grand Hotel, to the
Royal Palace on its hill (see make-whole.py). Its trees stand before the sky and the park, so code draws the bare ones."""

import numpy as np
from PIL import Image

from bare_trees import BARK, draw_bare_trees
from city_masks import Sheet, frost_trees, is_sky, keep_snow_off, set_falling
from city_windows import ALWAYS, light_up, read_lights, set_lights
from oslo_pieces import GREEN_SPRITES, MIDDLES, pick
from painted_pieces import GREY, grow
from whole_painting import SHEET_TOP, clean, make_noise, widen

PAINTING = BARE = 'karl-johans-gate/summer.png'
# The street is one level floor, about 3 m under us: 1 bottom is 13.7 m.
HORIZON = 234.2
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

LIGHTS = read_lights('karljohan')
# The houses whose windows are dots.
FAR = 'Royal', 'red', 'yellow', 'cream'

# Shapes on the sheet, as a picture viewer shows them.
STREET = [
    *((0, 858), (583, 718), (640, 706), (735, 672), (785, 672), (870, 697), (1434, 706)),
    *((1434, 760), (1536, 768), (1536, 943), (0, 943)),
]
# The way up to the palace.
HILL = [(730, 672), (752, 616), (766, 616), (786, 672)]
PALACE = (684, 570, 816, 618)
# The right lamp stood before the clock tower. It stands farther down the pavement: the columns of the near posts, before and now,
# what of it stood before the houses, its foot and its shadow.
LEFT_POST, OLD_POST, NEW_POST = 662, 967, 1018
OLD_STEM, OLD_ARM = (961, 394, 974, 704), (903, 326, 974, 394)
OLD_FOOT, SHADOW = (954, 704, 1006, 749), (979, 734, 1006, 749)
# The plain stone of the hotel, and the row where its roof begins beside the tower.
HOTEL_STONE, HOTEL_TOP = 988, 456
# The green cap of the small tower, and where the one of the clock tower stands: its middle, its foot and how much bigger it is.
SMALL_CAP = (995, 358, 1017, 406)
CLOCK_CAP = 937, 394, 1.4
# The lamp posts: left, top, right, bottom of the arm, the row of the foot, and the column of the post.
POSTS = [
    (655, 314, 708, 385, 740, 662),
    (972, 316, 1026, 389, 744, NEW_POST),
    (675, 548, 696, 575, 704, 678),
    (862, 596, 888, 624, 717, 880),
]
FAR_POSTS = [(850, 640, 858, 708), (831, 655, 837, 696), (812, 660, 817, 690)]
# The limes along the street: the column of the trunk, the row of the foot, and how high they are.
TREES = [
    *((629, 717, 152), (650, 710, 138), (677, 704, 118), (688, 700, 104), (695, 695, 92)),
    *((702, 691, 82), (708, 687, 74), (713, 684, 66), (718, 681, 58)),
]
TRUNKS = (612, 655, 735, 722)
# The dark roofs, and the green caps: what looks up a bit.
ROOFS = [
    [(975, 452), (984, 424), (998, 404), (1036, 374), (1104, 364), (1070, 440), (1040, 430)],
    [(872, 545), (893, 523), (893, 538), (876, 556)],
    [(816, 592), (846, 560), (846, 572), (816, 604)],
]
CAPS = (898, 325, 976, 396), (995, 358, 1037, 406), (848, 495, 884, 532)
AWNINGS = [(890, 642, 910, 664), (970, 624, 1057, 650), (822, 644, 852, 666)]
# The ledges of the Parliament: the lower edge of each strip of snow, as lines.
LEDGES = [
    [(0, 303), (56, 319), (228, 372), (360, 415), (540, 490)],
    [(58, 678), (218, 678)],
    [(253, 676), (358, 676)],
    [(384, 675), (446, 675)],
    [(0, 742), (228, 726), (534, 700), (583, 690)],
]


def read_bare(p, _):
    p.rgb = move_lamp(p.rgb)
    p.light = p.rgb @ GREY / 255


def fix_bare(p, _):
    return p.bare


def get_box(left, top, right, bottom):
    return np.s_[top - SHEET_TOP : bottom - SHEET_TOP, left:right]


def move_lamp(rgb):
    """Takes the right lamp away from the clock tower, and puts one like the left one farther to the right."""
    clear = rgb.copy()
    # The tower and the hotel go on behind the post with the stones beside it.
    left, top, right, bottom = OLD_STEM
    clear[get_box(left, top, OLD_POST, bottom)] = rgb[get_box(left - 7, top, OLD_POST - 7, bottom)]
    clear[get_box(OLD_POST, top, right, bottom)] = rgb[
        get_box(HOTEL_STONE, top, HOTEL_STONE + 7, bottom)
    ]
    sky = rgb[get_box(976, 340, 977, 341)]
    clear[get_box(OLD_POST, top, right, HOTEL_TOP)] = sky
    left, _, right, _ = OLD_FOOT
    clear[get_box(*OLD_FOOT)] = rgb[get_box(right, OLD_FOOT[1], 2 * right - left, OLD_FOOT[3])]
    middle, foot, bigger = CLOCK_CAP
    # The eaves of the tower are the same on both sides.
    eaves = rgb[get_box(middle - 40, foot, middle, foot + 14)][:, ::-1]
    clear[get_box(middle, foot, middle + 40, foot + 14)] = np.where(
        is_sky(eaves, 40)[..., None], sky, eaves
    )
    clear[get_box(*OLD_ARM)] = sky
    half = rgb[get_box(*SMALL_CAP)]
    cap = np.concatenate([half, 0.92 * half[:, ::-1]], 1)
    is_cap = clean(~is_sky(half, 40), 3)
    is_cap = np.concatenate([is_cap, is_cap[:, ::-1]], 1)
    size = round(cap.shape[1] * bigger), round(cap.shape[0] * bigger)
    colors = grow(cap, is_cap, 4).astype(np.uint8)
    big = np.asarray(Image.fromarray(colors).resize(size, Image.LANCZOS), float)
    solid = np.asarray(Image.fromarray(is_cap).resize(size, Image.BICUBIC))
    start = middle - size[0] // 2
    place = get_box(start, foot - size[1], start + size[0], foot)
    clear[place] = np.where(solid[..., None], big, clear[place])

    left, top, right, _, base, post = POSTS[0]
    columns, rows = np.arange(rgb.shape[1]), np.arange(rgb.shape[0])[:, None] + SHEET_TOP
    dark = (rgb @ GREY / 255 < 0.42) & (np.ptp(rgb, -1) < 34)
    arm = (columns >= left) & (columns < right) & (rows < 390) & ~is_sky(rgb, 40)
    stem = (columns >= post - 3) & (columns < post + 5) & (rows >= 390) & (rows < 704) & dark
    foot_ = (columns > post - 8) & (columns < post + 11) & (rows >= 704) & dark
    # The light parts of its foot belong to it too.
    foot_ = np.maximum.accumulate(foot_, 1) & np.maximum.accumulate(foot_[:, ::-1], 1)[:, ::-1]
    own = (arm | stem | foot_) & (rows >= top) & (rows < base + 2)
    y, x = np.nonzero(own)
    clear[y + 4, NEW_POST + post - x] = rgb[y, x]
    left, top, right, bottom = SHADOW
    aside = NEW_POST - OLD_POST
    shadow = rgb[get_box(*SHADOW)]
    place = get_box(left + aside, top, right + aside, bottom)
    is_shade = shadow[..., 2] > shadow[..., 0]
    clear[place] = np.where(is_shade[..., None], shadow, clear[place])
    return clear


def describe(p):
    s = Sheet(p, HORIZON)
    r, g, b = (p.rgb[..., i] for i in range(3))
    # Glass mirrors the sky, and has its color.
    glass = p.on_sheet((1060, 392), (1104, 366), (1246, 327), (1440, 357), (1440, 706), (1060, 706))
    glass |= s.boxes((1438, 78, 1536, 620), (0, 78, 480, 720), (900, 470, 1060, 706))
    sky = is_sky(p.rgb) & (s.y < 624) & ~glass
    street = p.on_sheet(*STREET)
    posts, post_away = find_posts(p, s, sky)
    green = (g > r + 8) & (g > b + 12) & ~posts
    p.fix_edges(sky)

    p.set(np.ones(p.shape, bool), 'built')
    floor = street & ~posts
    p.set(floor, 'cobbles')
    left, right = ~street & (s.x < 584), ~street & (s.x > 796)
    p.away[:] = 45
    p.away[left] = np.interp(s.x, [0, 400, 550, 584], [0.9, 2.4, 5, 6.4])[left]
    p.away[right] = np.interp(
        s.x,
        [800, 830, 880, 900, 975, 1090, 1436, 1440, 1536],
        [30, 17, 11, 8.5, 6.5, 5, 4.6, 2.2, 1.3],
    )[right]
    p.lay_floor(floor, HORIZON)
    palace = s.box(*PALACE) & ~green & ~sky & (s.x < 812)
    p.away[palace] = 58
    hill = p.on_sheet(*HILL) & ~green & ~palace
    p.set(hill, 'path')
    p.away[hill] = np.interp(s.y, [616, 672], [56, 36])[hill]

    park = s.box(583, 558, 742, 722) & ~sky & ~posts & ~palace & ~hill
    slope = s.box(762, 600, 822, 692) & green
    trees = clean(~street & ((park & (green | s.box(*TRUNKS))) | slope), 3)
    # The dark leaves beside a post too.
    trees |= widen(trees, 3) & ~street & (park | slope)
    trees |= park & ~street & (s.y > 640)
    p.away[trees] = np.interp(s.x, [583, 660, 740, 816], [7, 11, 26, 34])[trees]
    far_trees = trees & ((s.x > 762) | (s.x > 684) & (s.y < 622) & (g < 150))
    p.away[far_trees] = 48
    p.set(trees, 'leaf')
    p.away[posts] = post_away[posts]
    p.set(sky, 'sky')
    p.away[sky] = 60
    draw_winter(p, s, trees, far_trees, sky)

    p.measure_mirror(floor, np.zeros(p.shape, bool), posts, HORIZON)
    leaves = p.has('leaf', 'crown', 'twig')
    p.sway[leaves] = 0.12
    p.turn[:] = np.where(p.has('built', 'cobbles', 'path'), 0, 1)
    set_falling(p, leaves, 4)
    houses = (left | right | palace) & ~trees & ~sky & ~posts
    lay_snow(p, s, houses, palace, posts)
    # The wood far behind gets less snow than the twigs before it.
    is_far = trees & (np.ptp(p.bare, -1) < 16)
    frost_trees(p, trees | p.has('twig'), 0.8, p.bare)
    p.snow_late[is_far] += 0.5
    light_city(p, s, houses, palace, trees | posts | sky)


def find_posts(p, s, sky):
    """The lamp posts, and how far away each one stands."""
    posts, away = np.zeros(p.shape, bool), np.ones(p.shape)
    dark = (p.light < 0.34) & (np.ptp(p.rgb, -1) < 24)
    for left, top, right, bottom, foot, post in POSTS:
        head = s.box(left, top, right, bottom) & ~sky & (dark | (p.light > 0.8) | (bottom < 400))
        stem = (np.abs(s.x - post - 0.5) < 4.6 * (foot - top) / 420 + 0.6) & (s.y > top + 12)
        own = head | (stem & dark & (s.y < foot))
        own |= (np.abs(s.x - post - 0.5) < 11) & (s.y > foot - 38) & (s.y < foot + 4) & dark
        posts |= own
        away[own] = float(s.foot(foot))
    for left, top, right, foot in FAR_POSTS:
        own = s.box(left, top, right, foot) & dark
        posts |= own
        away[own] = float(s.foot(foot))
    return posts, away


def draw_winter(p, s, trees, far_trees, sky):
    """The same street with no leaves: bare limes before the sky, and the brown wood of the park far behind them."""
    places = [(x, foot - SHEET_TOP, high) for x, foot, high in TREES]
    twigs = draw_bare_trees(p.shape, places, finest=0.13, wide=0.12)[..., 0]
    is_twig = (twigs < 0.6) & (s.y < 716)
    # The crowns of the wood in the park, and the twigs of the palace hill: the painted leaves in brown and grey.
    top = 630 - 14 * make_noise(p.shape, 26, 400, 3) - 6 * make_noise(p.shape, 7, 400, 4)
    light = p.light[..., None]
    wood = np.array([92, 80, 78]) + (light - 0.4) * [120, 104, 98]
    grain = make_noise(p.shape, 2.6, 3.4, 8)[..., None]
    park = (
        np.array([128, 122, 128])
        + (grain - 0.5) * 44
        - np.clip((s.y - 640) / 60, 0, 1)[..., None] * 34
    )
    bare = np.where(far_trees[..., None], wood, park)
    trunk = trees & s.box(*TRUNKS) & (p.rgb[..., 0] > p.rgb[..., 1] + 14)
    hedge = trees & (s.y > 682) & ~trunk
    bare = np.where(hedge[..., None], 0.5 * p.rgb + 0.5 * light * [150, 140, 96], bare)
    bark = BARK + 34 * (1 - twigs[..., None])
    bare = np.where((is_twig & ~far_trees)[..., None], bark, bare)
    open_ = trees & ~far_trees & ~is_twig & (s.y < top)
    p.set(open_, 'crown')
    reach = is_twig & sky
    p.set(reach, 'twig')
    p.away[reach] = np.interp(s.x, [583, 660, 740], [7, 11, 26])[reach]
    bare = np.where(trunk[..., None], p.rgb, bare)
    own = trees | reach
    bare = np.where(own[..., None], bare, p.rgb)
    # The wind reads the colors between 2 pixels: the sky beside a twig has the color of bark.
    solid = own & ~open_
    p.bare = np.where(
        (widen(solid, 3) & (sky | open_) & ~reach)[..., None], grow(bare, solid, 4), bare
    )
    near = (sky & ~reach) & widen(trees, 3)
    p.rgb = np.where((near | reach)[..., None], grow(p.rgb, ~(sky | reach), 14), p.rgb)


def lay_snow(p, s, houses, palace, posts):
    """Snow lies on the roofs, the awnings and the ledges, and not on a wall."""
    keep_snow_off(p, houses, 2)
    for roof in ROOFS:
        p.snow_late[houses & p.on_sheet(*roof)] = 0.05
    caps = s.boxes(*CAPS) & houses
    p.snow_late[caps] = 0.15
    p.snow_late[s.boxes(*AWNINGS[:2]) & houses & (p.rgb[..., 0] > p.rgb[..., 1] + 50)] = -0.2
    p.snow_late[s.box(*AWNINGS[2]) & houses & (p.light > 0.6)] = -0.2
    p.snow_late[palace & (s.y < 581)] = -0.3
    for ledge in LEDGES:
        low = s.at(ledge)
        inside = (s.x > ledge[0][0]) & (s.x < ledge[-1][0])
        p.snow_late[houses & inside & (s.y < low) & (s.y > low - 4)] = -0.1
    p.snow_late[posts] = 2


def light_city(p, s, houses, palace, hidden):
    """Every light at night, from the list of the houses and lamps (lights/karljohan.json)."""
    r, g, b = (p.rgb[..., i] for i in range(3))
    frames = (p.light < 0.3) & (g < r + 9) & (b < r + 20)
    set_lights(p, LIGHTS['buildings'], hidden, FAR, frames=frames, deep=0.45)
    # In winter the glass mirrors bare trees.
    green = p.has('window') & (g > b + 4) & (p.light < 0.6)
    p.bare[green] = (p.light[..., None] * [205, 190, 186] + [16, 16, 20])[green]
    for lamp in LIGHTS['lamps']:
        wide = max(4, 13 * lamp['reach'] / 210)
        own = (np.hypot((s.x - lamp['x']) / 0.8, s.y - lamp['y']) < wide) & (p.light > 0.6)
        # The sky around the glass is not part of it, or it stays blue in the rain.
        own &= ~is_sky(p.rgb, 40)
        light_up(p, own & (s.y > lamp['y'] - 0.55 * wide), ALWAYS, 0.5, 0.42, 1)
    for dial in LIGHTS['dials']:
        own = np.hypot((s.x - dial['x']) / dial['wide'], (s.y - dial['y']) / dial['high']) < 1
        light_up(p, own, ALWAYS, 0.5, 0.4, 0.8)
    # Light from below at night: warm and strong on the stone house, softer on the Parliament, the clock tower and the palace.
    p.turn[houses & (s.x < 584) & p.has('built')] = 0.3
    p.turn[houses & s.box(898, 340, 968, 704) & p.has('built')] = 0.4
    p.turn[palace & p.has('built')] = 0.5
    stone = houses & (s.x > 1436) & (s.y < 610) & p.has('built')
    up = np.interp((s.y - 78) % 118, [0, 118], [0.55, 0.95])
    p.turn[stone] = (up * np.interp(s.y, [540, 610], [1, 0]))[stone]
