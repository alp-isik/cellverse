"""The lighthouse Dyna in the Oslo fjord, from a boat south-east of it: what each part of the painting is (see make-whole.py)."""

import numpy as np

from bare_trees import strip_trees
from city_masks import Sheet, find_windows, frost_trees, is_sky, set_falling
from city_windows import HALL, HOME, light_up, read_lights, set_dots, set_lights
from oslo_pieces import MIDDLES, pick
from painted_pieces import GREY
from whole_painting import clean

PAINTING = 'dyna.png'
# The bare trees come from code: they are small and far away.
BARE = 'dyna.png'
HORIZON = 188.3
GREEN_SPRITES = ()
PARTS = {}
SPRITES = pick('sail', 'oldSail', 'motorboat', 'islandBoatLeft', 'islandBoatRight', 'flag')
__all__ = ['BARE', 'GREEN_SPRITES', 'HORIZON', 'MIDDLES', 'PAINTING', 'PARTS', 'SPRITES']

LIGHTS = read_lights('dyna')
# Shapes on the sheet, as a picture viewer shows them.
ROCK = [
    *((456, 618), (497, 598), (497, 566), (716, 566), (716, 578), (1054, 578), (1054, 572)),
    *((1268, 572), (1270, 602), (1294, 616), (1290, 622), (1100, 624), (480, 623)),
]
# The white rails of the terrace and the house over them.
RAILS = [(504, 538, 718, 567), (1052, 541, 1264, 573)]
HOUSE = [
    *((706, 468), (752, 414), (752, 296), (800, 296), (800, 404), (916, 402), (916, 374)),
    *((942, 374), (942, 402), (1002, 464), (984, 480), (1063, 481), (1068, 516), (1063, 516)),
    *((1063, 580), (716, 582), (716, 472)),
]
SLATE = [(792, 404), (938, 404), (998, 462), (836, 462)]
POLE = (1187, 314, 1200, 548)
BOOM = (1264, 568, 1425, 577)
# The long wall looks to the right, so it lies in a light shade.
LONG_WALL = [(833, 462), (975, 462), (975, 580), (822, 580), (822, 470)]
BUOYS = [(409, 633), (1398, 677.5)]
# The far shore: its foot in the water, and the upper edge of its trees.
FOOT = [(0, 531), (512, 531), (516, 537), (720, 538), (1060, 542), (1536, 546)]
TREES = [(500, 500), (1080, 478), (1536, 474)]


def describe(p):
    s = Sheet(p, HORIZON)
    shade = p.on_sheet(*LONG_WALL) & (p.light > 0.6)
    p.rgb = np.where(shade[..., None], p.rgb * [0.89, 0.915, 0.95], p.rgb)
    p.light = p.rgb @ GREY / 255
    r, g, b = (p.rgb[..., i] for i in range(3))
    sky = is_sky(p.rgb, 34) & (s.y < 536)
    p.fix_edges(sky)
    r, g, b = (p.rgb[..., i] for i in range(3))
    green = (g > r + 8) & (g > b + 12)
    rock = p.on_sheet(*ROCK)
    rails = s.boxes(*RAILS) & (p.light > 0.55)
    house = (p.on_sheet(*HOUSE) | (s.box(*POLE) & (p.light > 0.55))) & ~sky
    boom = s.box(*BOOM) & (r > b)
    buoys = np.any([np.hypot(s.x - x, s.y - y) < 9.5 for x, y in BUOYS], 0) & (r > b + 40)
    near = (rock | rails | house | boom | buoys) & ~sky
    water = (s.y > s.at(FOOT)) & ~near

    p.set(np.ones(p.shape, bool), 'built')
    p.set(water, 'water')
    p.lay_floor(water, HORIZON)
    shore = ~water & ~near & ~sky
    hills = shore & ((s.x < 505) | (s.y < s.at(TREES)) | (b > g + 6)) & ~(r > b + 10)
    hills = clean(hills, 5) & shore & (s.y < 531)
    p.away[shore] = 26
    trees = clean(shore & green & ~hills, 3)
    p.set(trees, 'leaf')
    p.set(shore & ~trees & ~hills & (s.y > 528), 'rock')
    p.set(hills, 'needle')
    p.away[hills] = np.where(s.x < 505, 50, 55)[hills]
    foot = float(s.foot(619))
    p.away[near] = foot
    p.set(rock & ~rails & ~house, 'rock')
    for x, y in BUOYS:
        p.away[buoys & (np.abs(s.x - x) < 20)] = float(s.foot(y + 8))
    p.set(sky, 'sky')
    p.away[sky] = 60
    p.measure_mirror(np.zeros(p.shape, bool), water, buoys | boom, HORIZON)
    p.sway[trees] = 0.02
    p.turn[~water] = 1
    p.turn[p.has('built', 'rock')] = 0
    p.bare = strip_trees(p, trees, sky)
    set_falling(p, p.has('leaf', 'crown'), 3)
    frost_trees(p, hills, 0.8, more=0.02)
    frost_trees(p, trees, 0.9, p.bare)
    # Dark glass keeps no snow.
    glass = find_windows(p, house & (s.y > 480))
    p.snow_late[glass] = 2
    p.snow_late[p.on_sheet(*SLATE)] = -0.3
    p.snow_late[buoys] = 0.55
    p.snow_late[rock & (s.y > 596)] = 1.2
    set_lights(p, LIGHTS['buildings'], np.zeros(p.shape, bool), seed=4)
    # The glass of the lantern room goes dark and light with the lamp in it (see life.js of the view).
    for shape in LIGHTS['buildings'][1]['windows']:
        light_up(p, p.on_sheet(*shape), HALL, 0.5, 0.45, 1)
    set_dots(p, s, LIGHTS['dots'], HOME, 4, 0.25, 0.7)


def fix_bare(p, bare):
    return p.bare
