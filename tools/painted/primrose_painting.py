"""London from Primrose Hill: what each part of the painting is, and where its sprites lie (see make-whole.py). The bare
painting is the same place in January, with no leaves."""

import numpy as np

from city_masks import frost_trees, keep_snow_off
from day_sky import paint_bark
from painted_pieces import GREY, grow
from primrose_repairs import repair
from whole_painting import SHEET_TOP, blur, clean, get_floor_away, make_noise, narrow, widen

PAINTING = 'hill.png'
BARE = 'hill-bare.png'
# The meadow falls away from us, but it counts as one level floor, seen from 6.7 m over it. The row where it would end.
HORIZON = 165
GREEN_SPRITES = ()
PARTS = {}
MIDDLES = {}
ANIMALS = 'animals.png'
# At its size 1, an animal is as big as next to an adult of 60 units.
SPRITES = {
    'parakeet1': (ANIMALS, (20, 505, 352, 700), 15, 1.5),
    'parakeet2': (ANIMALS, (405, 595, 742, 692), 15, 1.5),
    'parakeet3': (ANIMALS, (788, 610, 1118, 782), 15, 1.5),
    'parakeet4': (ANIMALS, (1175, 560, 1505, 695), 15, 1.5),
}

SKY = np.array([112, 183, 240])
# Shapes on the sheet, as a picture viewer shows them. The crown of the hawthorn and its trunk.
CROWN = [
    *((0, 380), (20, 362), (50, 368), (60, 395), (150, 388), (180, 385), (205, 425), (255, 440)),
    *((290, 500), (330, 560), (345, 600), (372, 700), (366, 715), (345, 752), (300, 738)),
    *((250, 742), (200, 728), (150, 715), (100, 700), (60, 700), (30, 770), (0, 765)),
]
TRUNK = [
    *((34, 842), (52, 800), (38, 745), (0, 712), (0, 672), (30, 690), (60, 640), (80, 600)),
    *((110, 640), (100, 680), (150, 670), (215, 668), (180, 705), (125, 742), (104, 760)),
    *((112, 800), (140, 842)),
]
# Trees and bushes behind it: a shape, and the row where they stand.
BUSHES = [
    (
        [(236, 470), (290, 436), (340, 440), (400, 480), (440, 530), (500, 590), (540, 594)]
        + [(592, 645), (590, 660), (360, 664), (300, 664)],
        660,
    ),
]
# The edge between the wood of the park and the meadow, and the single trees before it: left, top, right, foot.
MEADOW = [(0, 545), (440, 532), (700, 534), (1000, 548), (1290, 552), (1536, 556)]
TREES = [
    *((468, 440, 546, 537), (552, 448, 634, 536), (630, 470, 682, 534), (712, 450, 808, 547)),
    *((810, 474, 882, 541), (934, 444, 1054, 553), (1064, 438, 1188, 556), (1190, 442, 1306, 560)),
    *((1294, 486, 1420, 602), (1404, 446, 1536, 604)),
]
LAMPS = [(552, 540, 600), (633, 565, 637), (873, 544, 605), (1257, 568, 656), (1502, 573, 665)]
# Each lamp stands at a path (see check_painting.py).
STANDS_ON = [('The lamp', x, foot, 'path') for x, _, foot in LAMPS]
PATHS = [
    [
        *((548, 540), (590, 546), (690, 590), (742, 630), (840, 720), (920, 800), (1080, 944)),
        *((950, 944), (880, 810), (780, 700), (700, 620), (640, 588), (556, 556)),
    ],
    [(580, 628), (1100, 640), (1536, 654), (1536, 668), (1100, 654), (580, 640)],
    [(1390, 608), (1536, 614), (1536, 626), (1390, 616)],
]
# The upper edge of the wood, under the roofs of the city.
WOOD_TOP = [(0, 404), (240, 412), (700, 418), (1100, 412), (1536, 414)]
# The 3 white blocks of Ampthill Square, 1.7 km away, with flat tops in red, yellow and blue: the left edge and the row of the
# top of each one. How wide they are, and the row where the wood hides their feet.
BLOCKS = [(300, 383, (196, 82, 66)), (325, 382, (222, 188, 84)), (355, 383, (70, 112, 176))]
BLOCK = (20, 415)
# The dark tower of flats beside Euston Tower: left, top, right.
FLATS = (894, 367, 916)
# One Blackfriars, a tower of blue glass on the south bank, with a slanted top and a belly to the right. Its edges on each row
# of the sheet: (row, left, right).
GLASS = [
    (366, 798, 800),
    (369, 793, 801),
    (376, 792, 803),
    (387, 791, 806),
    (390, 791, 806),
    (401, 790, 805),
]
# The meadow there, as a mean.
MEADOW_COLOR = np.array([122, 153, 55])


def fix_bare(p, bare):
    """Only the trees differ from the summer painting."""
    trees = p.has('leaf', 'crown', 'twig') | p.is_wood
    twig = p.is_high & (np.abs(bare - SKY).max(-1) > 34) & (bare[..., 2] > bare[..., 0] - 4)
    bark = paint_bark(bare)
    own = np.where(twig[..., None], bark, bare)
    # The wind reads the colors between 2 pixels, so the sky next to a twig has the color of bark too. It never shows.
    sky = p.is_high & (np.abs(bare - SKY).max(-1) <= 34)
    own = np.where(sky[..., None], grow(own, ~sky, 5), own)
    return np.where(trees[..., None], own, p.rgb)


def read_bare(p, bare):
    p.bare = draw_towers(draw_blocks(bare.astype(float)))
    p.rgb, p.thin_ways = repair(draw_towers(draw_blocks(p.rgb)))
    p.light = p.rgb @ GREY / 255


def draw_blocks(rgb):
    """Draws the 3 blocks before the towers of the City: a side in the shade, a side in the light, and rows of windows."""
    drawn = rgb.copy()
    wide, foot = BLOCK
    rows, columns = np.arange(rgb.shape[0])[:, None] + SHEET_TOP, np.arange(rgb.shape[1])
    # Trees are before the feet.
    is_tree = (rows > 402) & (rgb[..., 1] > rgb[..., [0, 2]].max(-1) + 8)
    for left, top, color in BLOCKS:
        aside, down = columns - left, rows - top
        own = (aside >= 0) & (aside < wide) & (down >= 0) & (rows < foot) & ~is_tree
        shade = np.where(aside < 8, 0.8, 1)
        shade = np.where((down % 4 == 2) & (aside % 4 > 1), 0.66 * shade, shade)
        drawn = np.where(own[..., None], [236, 230, 216] * shade[..., None], drawn)
        edge = (aside >= -1) & (aside <= wide) & (down < 0) & (down >= -2)
        drawn = np.where(edge[..., None], color, drawn)
        room = (aside > 6) & (aside < 14) & (down < -2) & (down >= -5)
        drawn = np.where(room[..., None], [176, 178, 184], drawn)
    return drawn


def draw_towers(rgb):
    """Draws the dark flats and One Blackfriars, behind the low roofs."""
    rows, columns = np.arange(rgb.shape[0])[:, None] + SHEET_TOP, np.arange(rgb.shape[1])
    # Between the roofs only the blue hills lie behind them.
    is_behind = (rows < 401) | (rows < 410) & (rgb[..., 2] > rgb[..., 0] + 14)
    left, top, right = FLATS
    aside, down = columns - left, rows - top
    # The balconies stand out a bit, so its edges have teeth.
    is_balcony = (down > 3) & (down % 3 > 0)
    own = (aside >= 1 - is_balcony) & (columns < right - 1 + is_balcony) & (down >= 0)
    shade = np.where(columns < right - 7, 1, 0.76) * np.where(is_balcony, 1, 0.78)
    shade = np.where((down > 3) & (down % 3 == 1) & (aside % 4 > 1), 1.45 * shade, shade)
    color = np.array([66, 72, 88]) * shade[..., None]
    drawn = np.where((own & is_behind)[..., None], color, rgb)

    at, lefts, rights = zip(*GLASS, strict=True)
    from_, to = np.interp(rows, at, lefts), np.interp(rows, at, rights)
    inside = np.clip(np.minimum(columns + 1 - from_, to + 1 - columns), 0, 1)
    inside *= (rows >= at[0]) & (rows < at[-1])
    share = np.clip((columns - from_) / np.maximum(1, to - from_), 0, 1)
    # The sky lies in the glass: light at the left edge and in the belly, with thin lines between the floors.
    shade = 1.2 - 0.46 * share + 0.4 * (share > 0.7) * (np.abs(rows - 389) < 2)
    shade = np.where(rows % 3 == 0, 0.94 * shade, shade)
    return drawn + (np.array([88, 122, 164]) * shade[..., None] - drawn) * inside[..., None]


def describe(p):
    r, g, b = (p.rgb[..., i] for i in range(3))
    sheet_x, sheet_y = p.x * p.unit, p.y * p.unit + SHEET_TOP

    def at(line):
        return np.interp(sheet_x, *zip(*line, strict=True))

    def in_box(left, top, right, bottom):
        return (sheet_x > left) & (sheet_x < right) & (sheet_y > top) & (sheet_y < bottom)

    def foot_of(row):
        """How far away a thing is that stands on this row of the sheet."""
        return get_floor_away((row - SHEET_TOP) / p.unit, HORIZON)

    sky = (np.abs(p.rgb - SKY).max(-1) < 30) & (sheet_y < 414)
    bare_sky = (np.abs(p.bare - SKY).max(-1) < 34) & (sheet_y < 414)
    is_green = (g > r * 1.02) & (g > b * 1.2)
    crown_area = p.on_sheet(*CROWN)
    high = crown_area & (sheet_y < at(WOOD_TOP) + 2)
    is_bark = (r > g + 2) | (np.ptp(p.rgb, -1) < 30) & (g < r + 6)
    trunk = p.on_sheet(*TRUNK) & is_bark & (p.light < 0.7)
    trunk = clean(trunk, 5)
    # Where the 2 paintings differ, or where the bare one is not green, stands a plant. The rest is the meadow.
    bare_green = p.bare[..., 1] > p.bare[..., 0] + 10
    is_plant = ~bare_green | (np.abs(p.bare - p.rgb).max(-1) > 48)
    is_plant = narrow(widen(is_plant, 2), 2)
    is_grass = (sheet_y > 656) & ~is_plant
    haw = crown_area & ~trunk & ~sky & ~is_grass
    haw &= ~high | is_green | (np.abs(p.bare - p.rgb).max(-1) > 60)
    haw |= crown_area & ~high & ~trunk & (sheet_y < 656)
    # At its edge, only its own bright leaves are in front, in clumps. The dark gaps belong to the trees behind, and in
    # winter the twigs get thin there: so its depth goes over into the one of the wood (see inner).
    is_top = sheet_y < 520
    leafy = (g > np.where(is_top, 165, 140)) & (r > np.where(is_top, 138, 118)) & (b < 100)
    leafy = clean(narrow(widen(leafy, 3), 2), 5)
    soft = blur(crown_area * 1.0, 24)
    inside = soft + 0.36 * (make_noise(p.shape, 16, 14, 51) - 0.5)
    own = leafy | (inside > 0.8) | widen(trunk, 6)
    own |= narrow(widen(own, 5), 5) & (soft > 0.72)
    haw &= own | high
    haw = clean(haw, 5)
    inner = np.clip((soft - 0.52) / 0.42, 0, 1)
    inner = np.maximum(inner, 0.36 * blur(leafy * 1.0, 2))
    twigs = high & sky & ~bare_sky
    # The bright edge of its leaves before the sky and the city falls with them.
    haw |= widen(haw & high, 3) & high & (g > b + 24) & ~sky & (np.abs(p.bare - p.rgb).max(-1) > 40)
    p.is_high = high
    p.rgb = np.where(twigs[..., None], grow(p.rgb, haw & high, 30), p.rgb)

    wood = (sheet_y > at(WOOD_TOP)) & (sheet_y < at(MEADOW)) & ~crown_area
    wood &= is_green | (p.light < 0.3) | (sheet_y > at(WOOD_TOP) + 8)
    wood |= crown_area & ~haw & ~high & (sheet_y < 560)
    # The meadow begins a bit above its line here and there. It keeps its green in autumn.
    lawn = (sheet_y > at(MEADOW) - 14) & (sheet_y < at(MEADOW) + 6) & (p.light > 0.38)
    # Under a tree it shows too, as smooth as everywhere: leaves are much brighter and darker next to each other.
    rough = np.sqrt(np.maximum(0, blur(p.light**2, 3) - blur(p.light, 3) ** 2))
    is_near_color = np.abs(np.stack([blur(p.rgb[..., i], 3) for i in range(3)], -1) - MEADOW_COLOR)
    is_smooth = (rough < 0.05) & (is_near_color.max(-1) < 34) & (sheet_y > at(MEADOW))
    lawn |= widen(is_smooth, 3) & narrow(widen(bare_green, 1), 2)
    lawn &= narrow(widen(bare_green, 2), 2) & ~crown_area
    wood &= ~lawn
    p.is_wood = wood
    away = np.exp(np.interp(sheet_y, [404, 440, 540], np.log([34, 24, 8.4])))
    trees, trunks, under_crowns = (np.zeros(p.shape, bool) for _ in range(3))
    # On the meadow, a single tree is where its twigs are in winter, and what lies between them.
    boughs = narrow(widen(~bare_green, 7), 7)
    for left, top, right, foot in TREES:
        middle = (left + right) / 2, (top + foot) / 2
        ball = np.hypot(
            (sheet_x - middle[0]) / (right - left), (sheet_y - middle[1]) / (foot - top)
        )
        own = (ball < 0.52) & (sheet_y < foot) & (sheet_y > at(WOOD_TOP) + 10)
        # Lower than the wood, only the crown and the trunk of the tree stand before the grass.
        on_grass = sheet_y > at(MEADOW)
        own &= ~on_grass | boughs
        # Its depth begins with the one of the wood behind it, or the mist would show a disc.
        # It never gets steep, or the shadow of a cloud would draw rings on the tree.
        low = np.clip((sheet_y - at(MEADOW)) / 40, 0, 1)
        near = np.maximum(0.5 * np.clip((0.5 - ball) / 0.5, 0, 1), low) * own
        away = np.exp(np.log(away) + near * (np.log(float(foot_of(foot))) - np.log(away)))
        trees |= own
        # Under the crown is only its trunk, and the grass beside it stays green.
        under_crowns |= own & on_grass & (sheet_y > foot - 15)
        trunks |= own & (np.abs(sheet_x - middle[0]) < 13) & (sheet_y > foot - 34) & (g < r + 4)
    bushes = np.zeros(p.shape, bool)
    for shape, foot in BUSHES:
        # Its outline is the one of its twigs.
        shape = p.on_sheet(*shape)
        own = widen(shape, 22) & ~haw & (sheet_y < foot + 6)
        own &= narrow(shape, 26) | narrow(widen(is_plant, 5), 5) | (sheet_y < at(MEADOW))
        own &= shape | (sheet_y > at(MEADOW))
        near = 0.5 * np.clip((blur(shape * 1.0, 34) - 0.5) / 0.5, 0, 1)
        near = np.maximum(near, np.clip((sheet_y - at(MEADOW)) / 90, 0, 1)) * own
        away = np.exp(np.log(away) + near * (np.log(float(foot_of(foot))) - np.log(away)))
        bushes |= own
    trees &= ~lawn
    trunks = clean(trunks, 3) | clean(under_crowns & (g < r + 14), 5)
    trees &= ~under_crowns | trunks
    bushes &= ~lawn & ~(widen(is_smooth, 2) & ~narrow(shape, 16))

    p.fix_edges(sky)
    r, g, b = (p.rgb[..., i] for i in range(3))
    city = ~sky & (sheet_y <= at(WOOD_TOP) + 8) & ~haw & ~wood & ~twigs & ~trunk
    p.set(np.ones(p.shape, bool), 'grass')
    p.lay_floor(np.ones(p.shape, bool), HORIZON)
    # The path begins beside the bushes, and no twigs hang over it.
    bushes &= ~p.thin_ways & ~in_box(586, 628, 640, 645)
    trees &= ~p.thin_ways
    green_trees = wood | trees | bushes
    p.set(green_trees, 'leaf')
    p.away[green_trees] = away[green_trees]
    stems = (trees | bushes) & (r > g + 4) & (p.light < 0.6)
    p.set(stems | (trunks & trees), 'bark')

    ways = np.any([p.on_sheet(*shape) for shape in PATHS], 0)
    ways = clean(ways & (r > g + 14) & (p.light > 0.4) & ~green_trees, 3)
    ways |= p.thin_ways & ~green_trees
    p.set(ways, 'path')
    daisies = (sheet_y > 780) & (np.minimum(np.minimum(r, g), b) > 120) & ~ways & (sheet_x > 370)
    daisies = widen(daisies, 2) & (sheet_y > 780) & ~ways
    p.set(daisies, 'flower')

    # The towers: here and there a window that is lit at night. The low houses have fewer of them.
    p.set(city, 'built')
    p.away[city] = 50
    p.away[city & (sheet_x > 830) & (sheet_x < 960)] = 42
    p.away[city & in_box(1148, 280, 1178, 412)] = 40
    for left, top, _ in BLOCKS:
        p.away[city & in_box(left - 2, top - 6, left + BLOCK[0] + 1, BLOCK[1])] = 40
    solid = narrow(city, 1)
    cells = (sheet_x // 2 + 0.5) * 12.9898 + (sheet_y // 2 + 0.5) * 78.233
    chance = (np.sin(cells) * 43758.5453) % 1
    is_tower = solid & (sheet_y < 392)
    ring = in_box(1186, 360, 1256, 400)
    lit = solid & ~ring & (chance < np.where(is_tower, 0.24, 0.1)) & (p.light < 0.86)
    p.set(lit, 'window')

    # The lamps along the paths.
    for x, top, foot in LAMPS:
        tall = foot - top
        lamp = (np.abs(sheet_x - x) < 0.13 * tall) & (sheet_y > top) & (sheet_y < foot)
        # A path behind the head is no glass.
        lamp &= r < b + 50
        lamp &= (p.light < 0.24) | ((sheet_y < top + 0.3 * tall) & (g < r + 14) & (sheet_y > top))
        glass = (
            lamp & (sheet_y > top + 0.09 * tall) & (sheet_y < top + 0.24 * tall) & (p.light > 0.4)
        )
        p.set(lamp, 'built')
        p.set(glass, 'window')
        p.away[lamp] = float(foot_of(foot))

    near = float(foot_of(838))
    p.set(haw, 'leaf')
    p.set(haw & bare_sky, 'crown')
    p.set(twigs, 'twig')
    p.set(trunk, 'bark')
    p.away[twigs | trunk] = near
    before_wood = haw & ~high & (sheet_y < 600)
    p.away[haw & ~before_wood] = near
    p.away[before_wood] = np.exp(np.log(away) + inner * (np.log(near) - np.log(away)))[before_wood]
    p.set(sky & ~twigs, 'sky')
    near_leaves = sky & ~twigs & widen(high, 4)
    p.rgb = np.where(near_leaves[..., None], grow(p.rgb, ~near_leaves, 5), p.rgb)

    # The wind moves the high grass near us, and the leaves.
    grass = p.has('grass', 'flower')
    p.sway[grass] = np.clip((sheet_y[grass] - 640) / 420, 0, 0.62)
    p.sway[green_trees] = np.clip(1.1 / p.away[green_trees], 0.04, 0.3)
    p.sway[haw | twigs] = 0.4
    p.sway[stems | trunk] = 0

    clumps = 0.6 * make_noise(p.shape, 34, 26, 43) + 0.4 * make_noise(p.shape, 8, 8, 44)
    p.turn[:] = 1
    leaves = green_trees | haw | twigs
    # They fall one by one, and not a whole clump at a time: a hole in a crown would show the winter behind it.
    single = np.where(haw | twigs, make_noise(p.shape, 7, 7, 48), make_noise(p.shape, 4, 4, 49))
    p.turn[leaves] = np.clip(0.1 + 0.3 * clumps + 0.6 * single, 0.1, 0.97)[leaves]
    p.turn[grass] = np.clip(clumps, 0.05, 0.95)[grass]
    p.turn[grass & ~daisies] = 1
    p.turn[p.has('window')] = np.clip((chance * 97.3) % 1, 0.02, 0.98)[p.has('window')]
    for x, top, foot in LAMPS:
        p.turn[in_box(x - 12, top, x + 12, foot) & p.has('window')] = 0
    p.snow_late[p.has('window') & city] = 2
    p.snow_late[city] = 0.15
    p.snow_late[ways] = 0.12
    # Where a depth begins softly, there is no edge for the snow to lie on (see get_snow_times).
    is_soft = np.roll(p.away, round(p.unit), 0) > p.away * 1.06
    p.snow_late[(trees | bushes) & is_soft] = 0.4
    frost_trees(p, green_trees, 1, p.bare, 0.02)
    frost_trees(p, haw | twigs, 1.6, p.bare)
    keep_snow_off(p, trunk, 3)
