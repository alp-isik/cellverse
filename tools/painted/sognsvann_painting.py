"""Sognsvann, a forest lake at the edge of Oslo, from its south beach: what each part of the painting is (see make-whole.py).
The bare birches come from code: they are too small and too far away for a painting of their own."""

import numpy as np
from PIL import Image

from bare_trees import strip_trees
from city_masks import Sheet, frost_trees, is_sky, set_falling
from oslo_pieces import MIDDLES
from painted_pieces import GREY
from sognsvann_birches import strip_birches
from whole_painting import MIRROR_UNITS, blur, clean, get_distance_to, make_noise, widen

PAINTING = 'sognsvann.png'
BARE = 'sognsvann.png'
HORIZON = 192.5
GREEN_SPRITES = ()
PARTS = {}
SPRITES = {'cloudTiny': ('6-sky.png', (1165, 638, 1344, 718), 3.6)}
__all__ = ['BARE', 'GREEN_SPRITES', 'HORIZON', 'MIDDLES', 'PAINTING', 'PARTS', 'SPRITES']

# Shapes on the sheet, as a picture viewer shows them.
PINE = [
    *((1262, 80), (1536, 80), (1536, 850), (1500, 850), (1380, 866), (1280, 846), (1420, 788)),
    *((1470, 660), (1512, 420), (1500, 356), (1262, 392)),
]
TRUNK = [
    *((1500, 340), (1505, 400), (1500, 440), (1494, 480), (1488, 520), (1481, 560), (1473, 600)),
    *((1468, 640), (1461, 690), (1452, 730), (1432, 768), (1478, 772), (1476, 790), (1500, 802)),
    *((1534, 797), (1526, 768), (1520, 740), (1522, 690)),
    *((1526, 640), (1529, 600), (1535, 560), (1537, 540), (1537, 340)),
]
STONE = [(1300, 728), (1340, 688), (1400, 666), (1480, 664), (1536, 672), (1536, 736)]
ISLET = [
    *((236, 572), (262, 540), (270, 380), (360, 376), (550, 440), (566, 566), (400, 573)),
]
ISLET_ROCKS = [(236, 566), (262, 557), (545, 559), (562, 560), (565, 566), (540, 568), (236, 568)]
WEST = [(0, 566), (0, 440), (290, 440), (290, 552), (150, 566)]
EAST = [(1020, 552), (1150, 480), (1512, 360), (1536, 360), (1536, 572), (1440, 570)]
# The big birches on the islet and on the east shore. The small ones are found by their light green.
BIRCHES = [
    [
        (320, 440),
        (345, 400),
        (378, 405),
        (396, 446),
        (398, 490),
        (388, 532),
        (325, 532),
        (318, 495),
    ],
    [(478, 470), (492, 446), (508, 448), (520, 480), (520, 528), (470, 532), (464, 505)],
    [(1374, 520), (1374, 470), (1396, 418), (1412, 406), (1430, 425), (1428, 490), (1400, 524)],
    [(1428, 440), (1440, 408), (1455, 394), (1478, 418), (1482, 500), (1440, 508)],
    [(1236, 530), (1240, 475), (1265, 460), (1285, 478), (1292, 512)],
]
BEACH = [(0, 784), (800, 773), (1300, 756), (1536, 750)]
# So many rows of sand lie at the water, then the trodden grass begins.
SAND_ROWS = (16, 60)
# And over so many rows the water gets deep.
SHALLOW_ROWS = 60
THIN_AIR = np.array([142, 146, 158])
# The ice comes from the shores, over so many rows. A row is as far as so many columns.
ICE_ROWS, FLAT = 26, 8


def describe(p):
    s = Sheet(p, HORIZON)
    r, g, b = (p.rgb[..., i] for i in range(3))
    green = (g > r + 8) & (g > b + 12)
    sky = is_sky(p.rgb, 34) & (s.y < 480)
    p.fix_edges(sky)
    pine = p.on_sheet(*PINE) & ~sky
    trunk = p.on_sheet(*TRUNK) & ~sky
    crown = green & (s.y < 430)
    wood = (r > b + 24) & (((s.x > 1440) & (s.y < 545)) | (s.y < 380) | (s.y > 770))
    pine = clean(pine & (crown | wood | ((s.y < 392) & (p.light < 0.3))), 3)
    pine = (pine & ((s.y < 800) | (r > g + 8))) | trunk
    wood |= trunk
    beach = (s.y > s.at(BEACH)) & ~pine
    stone = p.on_sheet(*STONE) & ~pine
    islet, west, east = (p.on_sheet(*shape) & ~sky & ~pine for shape in (ISLET, WEST, EAST))
    # Between its trees the islet lets the far shore through, but only over its bushes.
    bluish = clean((b > r + 10) & (b > g - 30), 3)
    wet = clean((b > r + 24) & (p.light < 0.31), 3) & (s.y > 546) & ~p.on_sheet(*ISLET_ROCKS)
    islet &= ~(bluish & (s.y < 546)) & ~wet
    west, east = west & ~wet, east & ~wet
    land = islet | west | east
    water = (s.y > 547) & ~beach & ~stone & ~pine & ~land

    p.set(np.ones(p.shape, bool), 'needle')
    ridges = ~sky & ~water & ~beach & ~stone & ~pine & ~land
    p.away[ridges] = np.interp(s.y, [440, 480, 500, 547], [58, 50, 38, 30])[ridges]
    p.away[west] = np.interp(s.x, [0, 290], [17, 24])[west]
    p.away[east] = np.interp(s.x, [1020, 1200, 1536], [26, 12, 6])[east]
    p.away[islet] = 8
    rocks = land & ~green & (p.light > 0.42) & (s.y > 536)
    birches = land & (g > 118) & (g > b + 60) & (s.y > 480) & (s.y < 556) & (s.x < 1330) & ~islet
    big = np.any([p.on_sheet(*shape) for shape in BIRCHES], 0)
    # The brightest leaves are nearly yellow.
    leafy = green | ((g > b + 40) & (g > r - 8))
    # On the islet, their dark leaves are as blue as the wood behind them.
    dark = (s.x > 362) & (s.x < 600) & (g > r) & ~sky & (p.light < 0.5)
    big &= (land & leafy) | dark
    birches = (widen(clean(birches, 3), 1) & land & leafy) | big
    p.set(land & green & (s.y > 536), 'grass')
    p.set(rocks, 'rock')
    p.set(water, 'water')
    p.set(beach, 'sand')
    p.lay_floor(water | beach, HORIZON)
    p.set(stone, 'rock')
    p.away[stone] = float(s.foot(732))
    p.away[pine] = float(s.foot(840))
    p.set(pine & ~wood, 'needle')
    p.set(pine & wood, 'bark')
    p.set(sky, 'sky')
    p.away[sky] = 60
    grass = sow_grass(p, s, beach, green)
    p.set(birches, 'leaf')
    p.measure_mirror(np.zeros(p.shape, bool), water, pine, HORIZON)
    # The trunk hides the shore over the last columns.
    beside = water & (s.x > 1510)
    p.sway[beside] = np.clip((s.y - 567) / p.unit / MIRROR_UNITS, 0, 1)[beside]

    p.sway[land | ridges] = 0.03
    p.sway[east & (s.x > 1200)] = 0.07
    p.sway[islet & (s.y < 536)] = 0.08
    p.sway[pine] = np.where(wood, 0, 0.2)[pine]
    p.sway[grass] = 0.12
    p.sway[grass & ~green] = 0
    # How near the beach is: there the water is shallow, and the first ice comes, as at each shore.
    beach_near = 1 - (s.at(BEACH) - s.y) / SHALLOW_ROWS
    p.turn[water] = np.clip(np.maximum(beach_near, get_shore(water | pine)), 0, 1)[water]
    p.turn[~water] = 1
    p.turn[grass] = 0.5
    p.turn[p.has('rock', 'sand', 'bark')] = 0
    small = birches & ~big
    p.bare = strip_trees(p, small, sky)
    # The light shines through their thin twigs.
    p.bare = np.where(small[..., None], 0.68 * p.bare + 0.32 * THIN_AIR, p.bare)
    bare = strip_birches(p, s, big, land & p.has('needle') & ~islet)
    p.bare = np.where(big[..., None], bare, p.bare)
    set_falling(p, birches | p.has('crown'), 3)
    frost_trees(p, p.has('needle') & ~pine, 0.9, more=0.02)
    frost_trees(p, birches, 0.9, p.bare, 0.0)
    p.snow_late[stone] = -0.25
    # On the upright trunk only some snow holds, on the roots more.
    p.snow_late[pine & wood] = np.interp(s.y, [350, 720, 800], [0, 0.45, 0.1])[pine & wood]


def get_shore(water):
    """How near a shore is, from 0 to 1. The lake lies flat before us, so a step up in the picture is as far as many to the side."""
    small = Image.fromarray((~water * 255).astype(np.uint8)).resize(
        (water.shape[1] // FLAT, water.shape[0]), Image.BOX
    )
    # The rows go on past both edges of the picture.
    wide = np.pad(np.asarray(small) > 127, ((0, 0), (ICE_ROWS, ICE_ROWS)), mode='edge')
    away = get_distance_to(wide, ICE_ROWS)[:, ICE_ROWS:-ICE_ROWS] / ICE_ROWS
    wide = Image.fromarray(away.astype(np.float32)).resize(water.shape[::-1], Image.BICUBIC)
    return 1 - blur(np.asarray(wide), FLAT)


def sow_grass(p, s, beach, green):
    """The painter made a wide beach. In life it is trodden grass, with a thin line of sand at the water."""
    down = s.y - s.at(BEACH)
    patches = 0.65 * make_noise(p.shape, 90, 22, 11) + 0.35 * make_noise(p.shape, 19, 6, 12)
    share = np.interp(down, SAND_ROWS, [0, 1]) * 1.25 - 0.42 * patches
    share -= 0.32 * (patches > 0.66)
    grass = beach & ~green & (share + 0.24 * (make_noise(p.shape, 2.4, 5, 13) - 0.5) > 0.42)
    tone = np.clip(p.light / np.maximum(0.05, blur(p.light, 14)), 0.72, 1.24)
    blades = 0.84 + 0.34 * make_noise(p.shape, 2.2, 5.5, 14)
    dry = make_noise(p.shape, 60, 16, 15)[..., None]
    color = np.array([101, 128, 54]) * (1 - dry) + np.array([146, 150, 78]) * dry
    # In front of us it lies in a bit more shade, so the clock text can be read on it.
    color = color * (tone * blades)[..., None]
    p.rgb = np.where(grass[..., None], color, p.rgb)
    p.light = p.rgb @ GREY / 255
    p.set(grass | (beach & green), 'grass')
    return grass | (beach & green)


def fix_bare(p, bare):
    return p.bare
