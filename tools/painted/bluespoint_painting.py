"""Sydney from Blues Point: the Harbour Bridge over the open water of the harbour, with the Opera House far behind it (see
make-whole.py). The figs and gum trees there keep their leaves, so it needs no bare painting."""

import numpy as np

from bluespoint_windows import light_windows
from city_masks import SKY, Sheet, is_sky, keep_snow_off
from far_lamps import set_far_lamps
from oslo_pieces import pick
from painted_pieces import GREY
from whole_painting import clean, widen

PAINTING = 'blues-point/summer-nano.png'
BARE = None
# The water is one level floor, 3.5 m under our eyes: 1 bottom is 15 m.
HORIZON = 217.5
GREEN_SPRITES = ()
PARTS = {}
# The white sailing boat has its picture with the ones of Oslo.
SPRITES = {name: (f'../oslo/{sheet}', *rest) for name, (sheet, *rest) in pick('sail').items()}
MIDDLES = {'sail': 162}
__all__ = ['GREEN_SPRITES', 'HORIZON', 'MIDDLES', 'PAINTING', 'PARTS', 'SPRITES']

# How far away the bridge, the 2 near shores beside it, and all that lies behind them are. The real numbers go up to 90 bottoms: fog
# would hide the bridge first and most.
BRIDGE, PYLONS, NEAR_SHORE, POINT, OPERA, ISLAND, FAR_SHORE = 20, 19.5, 21, 25, 29, 32, 42
# The row of the sheet where the water begins.
SHORE = [
    *((0, 611), (270, 612), (330, 609), (400, 607.5), (480, 605.5), (640, 603.5), (660, 606.5)),
    *((940, 606.5), (985, 610), (1250, 610), (1262, 616.5), (1330, 618), (1536, 618)),
]
# The arch with all its bars, down to the road, and its 2 feet under the road.
ARCH = [
    *((238, 604), (238, 466), (330, 424), (430, 384), (530, 355), (640, 331), (700, 324)),
    *((767, 322), (834, 324), (894, 331), (1004, 355), (1104, 384), (1204, 424), (1293, 466)),
    *((1293, 604), (1262, 604), (1230, 578), (1180, 543), (1120, 502), (410, 502)),
    *((350, 543), (300, 578), (268, 604)),
]
# The road, with its trusses over the land at both ends.
# The far shore ends on this row, behind the point and the island before it.
FAR_FOOT = [(430, 604), (640, 604), (668, 584), (690, 590), (990, 575)]
FLATS = (898, 548, 982, 588)
# The trees and houses of the island that reach over the foot of the far shore.
ISLAND_TOPS = [(752, 579, 804, 600), (835, 574, 872, 600), (872, 579, 990, 600)]
# The right part of the point with its big trees stands before the far shore, down to its last stone.
POINT_END = [
    *((420, 552), (430, 568), (434, 592), (446, 590), (452, 600), (462, 602), (474, 606)),
    (420, 608),
]
# Light holes in the trees before the houses and beside the bridge. They are no sky: only a hill is behind.
HOLES = [
    *((18, 540, 56, 572), (58, 554, 80, 566), (108, 552, 137, 566), (122, 566, 133, 604)),
    *((1188, 562, 1222, 590), (1424, 545, 1456, 578), (1480, 553, 1504, 578)),
]
ROAD = [(0, 482, 1536, 500), (0, 482, 139, 518), (1391, 482, 1536, 518)]
POLES = [(763, 294, 768, 330), (770, 297, 775, 330)]
# The 2 towers of stone at each end. The wharf house stands before the right ones.
PYLON_SHAPES = [
    [
        *((143, 416), (194, 416), (203, 429), (232, 429), (234, 500), (237, 604), (134, 604)),
        *((134, 581), (137, 579), (137, 512), (140, 500)),
    ],
    [
        *((1293, 429), (1334, 416), (1386, 416), (1393, 520), (1393, 578), (1323, 578)),
        *((1317, 576), (1308, 588), (1308, 606), (1290, 606), (1290, 560)),
    ],
]
# What shows between the feet of the arch: the sky, and under this row the low land.
FEET, LAND = [(243, 564, 285, 601), (1252, 574, 1292, 601)], 583
LAND_GREEN = np.array([84, 92, 80])
STEEL = np.array([30, 40, 56])
# Lines where one thing ends before another one of its color (see find_fog_cuts in check_painting.py): a rock before
# the far shore, and the quay beside the tower.
REAL_EDGES = {('row', 603), ('column', 239)}
SHELLS = [
    *((986, 562), (1008, 566), (1010, 552), (1027, 554), (1029, 538), (1050, 545), (1050, 528)),
    *((1075, 545), (1092, 572), (1108, 560), (1130, 558), (1130, 575), (1180, 573), (1170, 596)),
    *((1080, 594), (1046, 582), (1000, 584)),
]


def draw_steel(p, s, others):
    """Sky shows between the bars, and each thin bar has some of it in its color. A pixel that is mostly steel is steel."""
    region = (p.on_sheet(*ARCH) | s.boxes(*ROAD)) & ~others
    share = (SKY @ GREY / 255 - p.light) / ((SKY - STEEL) @ GREY / 255)
    road = s.boxes(ROAD[0]) & ~others
    steel = region & ((share > 0.46) | road)
    own = (p.rgb - (1 - np.clip(share, 0.3, 1))[..., None] * SKY) / np.clip(share, 0.3, 1)[
        ..., None
    ]
    # The light dots in the rail of the road are thin bars before the sky.
    light = np.clip(own @ GREY, 26, 92)[..., None]
    p.rgb[steel] = (light * np.array([0.86, 1, 1.22]))[steel]
    p.light = p.rgb @ GREY / 255
    return steel, region & ~steel


def describe(p):
    s = Sheet(p, HORIZON)
    water = s.y > s.at(SHORE)
    pylons = np.any([p.on_sheet(*shape) for shape in PYLON_SHAPES], 0) & ~is_sky(p.rgb, 34)
    # Behind the feet of the arch stand houses and trees.
    behind = ((s.x < 440) & (s.y > 566)) | ((s.x > 1150) & (s.y > 572))
    dark = (p.light < 0.24) & (p.rgb[..., 2] > p.rgb[..., 1] - 2)
    steel, gaps = draw_steel(p, s, pylons | (behind & ~dark) | water)
    feet = s.boxes(*FEET) & ~steel & (p.rgb[..., 2] > p.rgb[..., 0] + 12)
    gaps |= feet & (s.y < LAND)
    low = feet & (s.y >= LAND)
    p.rgb[low] = (LAND_GREEN * (0.55 + 0.9 * p.light[..., None]))[low]
    sky = (is_sky(p.rgb, 40) | gaps) & (s.y < 606) & ~steel & ~water
    poles = s.boxes(*POLES) & (p.light > 0.8) & (s.y < 329)
    sky &= ~poles
    land = ~sky & ~steel & ~poles
    p.rgb[sky] = SKY
    fixed = p.rgb.copy()
    p.fix_edges(sky)
    p.rgb = np.where(land[..., None], p.rgb, fixed)
    p.light = p.rgb @ GREY / 255

    holes = s.boxes(*HOLES) & land & (p.light > 0.4) & (p.rgb[..., 1] < p.rgb[..., 2] * 1.25)
    p.fill_from_around(holes, 0.5)
    p.light = p.rgb @ GREY / 255
    r, g, b = (p.rgb[..., i] for i in range(3))
    p.set(np.ones(p.shape, bool), 'built')
    p.away[:] = ISLAND
    p.away[(s.x < 240) | (s.x > 1262)] = NEAR_SHORE
    p.away[(s.x >= 240) & (s.x < 482)] = POINT
    p.away[(s.x > 984) & (s.x <= 1262)] = OPERA
    far = land & (s.y < s.at(FAR_FOOT)) & (s.y > 566) & (s.x > 430) & (s.x < 990) & ~water
    far &= ~p.on_sheet(*POINT_END) & ~s.boxes(*ISLAND_TOPS)
    p.away[far] = FAR_SHORE
    # The trees before them are green.
    flats = land & s.box(*FLATS) & (p.rgb[..., 2] > p.rgb[..., 1] - 8) & (p.light > 0.4)
    p.away[flats] = FAR_SHORE
    far &= ~flats
    p.set(far, 'needle')
    p.set((s.y > s.at(SHORE) - 8) & ~water & land, 'rock')
    p.set(water, 'water')
    p.lay_floor(water, HORIZON)
    p.away[water] = np.minimum(p.away[water], 24)
    green = (g > r + 8) & (g > b + 8) & land & ~water & ~far
    trees = clean(green | (widen(green, 2) & (p.light < 0.24)), 3) & land & ~water & (s.y < 603)
    trees &= ~pylons & ~p.on_sheet(*SHELLS)
    p.set(trees, 'leaf')
    p.set(steel, 'built')
    p.away[steel | poles] = BRIDGE
    p.set(poles, 'built')
    p.set(pylons, 'built')
    p.away[pylons] = PYLONS
    p.set(sky, 'sky')
    p.away[sky] = 60

    p.measure_mirror(np.zeros(p.shape, bool), water, np.zeros(p.shape, bool), HORIZON)
    p.turn[:] = 1
    p.turn[p.has('built', 'path')] = 0
    p.sway[trees] = 0.03
    keep_snow_off(p, p.has('built'), 2)
    light_stone(p, s, pylons, steel)
    light_windows(p, s, trees | steel | pylons, far)
    set_far_lamps(p, 'bluespoint', lambda _: BRIDGE - 0.4, pylons)


def light_stone(p, s, pylons, steel):
    """The light from below on the 4 towers of stone, a weaker one on the steel, and one on the shells of the Opera House."""
    p.turn[pylons] = np.interp(s.y, [416, 590, 604], [0.62, 1, 0.8])[pylons]
    p.turn[steel] = 0.3
    shells = p.on_sheet(*SHELLS) & (p.light > 0.6) & p.has('built')
    p.turn[shells] = 0.48
