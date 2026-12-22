"""Sognsvann, a forest lake at the edge of Oslo, from its south beach: what each part of the painting is (see make-whole.py).
The bare birches come from code: they are too small and too far away for a painting of their own."""

import numpy as np

from bare_trees import strip_trees
from city_masks import Sheet, frost_trees, is_sky, set_falling
from oslo_pieces import MIDDLES
from painted_pieces import GREY
from whole_painting import blur, clean, make_noise, widen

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
STONE = [(1300, 728), (1340, 688), (1400, 666), (1480, 664), (1536, 672), (1536, 736)]
ISLET = [
    *((236, 572), (262, 540), (270, 380), (360, 376), (550, 440), (566, 566), (400, 573)),
]
WEST = [(0, 566), (0, 440), (290, 440), (290, 552), (150, 566)]
EAST = [(1020, 552), (1150, 480), (1512, 360), (1536, 360), (1536, 572), (1440, 570)]
BEACH = [(0, 784), (800, 773), (1300, 756), (1536, 750)]
# So many rows of sand lie at the water, then the trodden grass begins.
SAND_ROWS = (16, 60)


def describe(p):
    s = Sheet(p, HORIZON)
    r, g, b = (p.rgb[..., i] for i in range(3))
    green = (g > r + 8) & (g > b + 12)
    sky = is_sky(p.rgb, 34) & (s.y < 480)
    p.fix_edges(sky)
    pine = p.on_sheet(*PINE) & ~sky
    crown = green & (s.y < 430)
    wood = (r > b + 24) & ((s.x > 1440) | (s.y < 380) | (s.y > 770))
    pine = clean(pine & (crown | wood | ((s.y < 392) & (p.light < 0.3))), 3)
    pine &= (s.y < 800) | (r > g + 8)
    beach = (s.y > s.at(BEACH)) & ~pine
    stone = p.on_sheet(*STONE) & ~pine
    islet, west, east = (p.on_sheet(*shape) & ~sky & ~pine for shape in (ISLET, WEST, EAST))
    # Between its trees the islet lets the far shore through, but only over its bushes.
    land = islet | west | east
    water = (s.y > 547) & ~beach & ~stone & ~pine & ~land

    p.set(np.ones(p.shape, bool), 'needle')
    ridges = ~sky & ~water & ~beach & ~stone & ~pine & ~land
    p.away[ridges] = np.interp(s.y, [440, 480, 500, 547], [58, 50, 38, 30])[ridges]
    p.away[west] = np.interp(s.x, [0, 290], [17, 24])[west]
    p.away[east] = np.interp(s.x, [1020, 1200, 1536], [26, 12, 6])[east]
    p.away[islet] = 8
    rocks = land & ~green & (p.light > 0.42) & (s.y > 536)
    birches = land & (g > 118) & (g > b + 60) & (s.y < 556)
    birches = widen(clean(birches, 3), 1) & land & green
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

    p.sway[land | ridges] = 0.03
    p.sway[east & (s.x > 1200)] = 0.07
    p.sway[islet & (s.y < 536)] = 0.08
    p.sway[pine] = np.where(wood, 0, 0.2)[pine]
    p.sway[grass] = 0.12
    p.sway[grass & ~green] = 0
    p.turn[~water] = 1
    p.turn[grass] = 0.5
    p.turn[p.has('rock', 'sand', 'bark')] = 0
    p.bare = strip_trees(p, birches, sky)
    set_falling(p, birches | p.has('crown'), 3)
    frost_trees(p, p.has('needle') & ~pine, 0.9, more=0.02)
    frost_trees(p, birches, 0.9, p.bare, 0.02)
    p.snow_late[stone] = -0.25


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
