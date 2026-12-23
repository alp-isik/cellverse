"""What the masks of the views of Oslo share: small helpers for a painting of a city (see make-whole.py)."""

import numpy as np

from painted_pieces import GREY, grow
from whole_painting import SHEET_TOP, SNOW_START, blur, get_floor_away, make_noise, narrow

SKY = np.array([114, 187, 243])


class Sheet:
    """The places of a painting in pixels of its sheet, as a picture viewer shows them."""

    def __init__(self, p, horizon):
        self.p, self.horizon = p, horizon
        self.x, self.y = p.x * p.unit, p.y * p.unit + SHEET_TOP

    def at(self, line):
        """The row of a line at each column."""
        return np.interp(self.x, *zip(*line, strict=True))

    def box(self, left, top, right, bottom):
        return (self.x > left) & (self.x < right) & (self.y > top) & (self.y < bottom)

    def boxes(self, *boxes):
        return np.any([self.box(*box) for box in boxes], 0)

    def foot(self, row):
        """How far away a thing is that stands on this row of the sheet."""
        return get_floor_away((np.asarray(row, float) - SHEET_TOP) / self.p.unit, self.horizon)


def is_sky(rgb, most=30):
    return np.abs(rgb - SKY).max(-1) < most


def find_water(p):
    """The fjord: dark green-blue."""
    r, g, b = (p.rgb[..., i] for i in range(3))
    return (b > r + 26) & (g > r + 14) & (b > g - 4) & (p.light < 0.56)


def find_windows(p, walls, dark=0.05, wide=4.5):
    """Glass is darker than the wall around it, and not warm."""
    r, g, b = (p.rgb[..., i] for i in range(3))
    around = blur(np.where(walls, p.light, p.light.mean()), wide)
    glass = walls & (p.light < around - dark) & (b > r - 12) & (p.light < 0.5) & (g < b + 14)
    return glass & narrow(walls, 1)


def fix_bare(p, bare):
    """Only the plants differ from the summer painting. The sky behind the twigs takes the color of bark: the wind reads
    the colors between 2 pixels."""
    plants = p.has('leaf', 'crown', 'twig', 'flower')
    behind = is_sky(bare, 34)
    own = np.where((p.is_high & behind)[..., None], grow(bare, ~behind, 5), bare)
    return np.where(plants[..., None], own, p.rgb)


def set_falling(p, leaves, fine=5, seed=43):
    """When each leaf falls: one by one, the first ones in clumps."""
    clumps = make_noise(p.shape, 30, 24, seed)
    single = make_noise(p.shape, fine, fine, seed + 1)
    p.turn[leaves] = np.clip(0.08 + 0.36 * clumps + 0.54 * single, 0.05, 0.97)[leaves]


def keep_snow_off(p, walls, ledge=2):
    """No snow on a steep wall: only on its upper edge. ledge: how thick the snow lies there, in pixels."""
    above = np.roll(walls, ledge, 0)
    # A wall that goes on over the picture has no edge there.
    above[:ledge] = True
    top = walls & ~above
    p.snow_late[walls] = np.where(top, -0.6, 2)[walls]


def get_layers(p, dull=0):
    """What each pixel is behind the trees in winter: its color, how far away it is, when snow covers it, and the sort of its window
    or 0. dull: how much of its own color a plant that stays green has lost, from 0 to 1, as the app shows it beside the trees."""
    start = np.zeros(p.shape)
    for kind, value in SNOW_START.items():
        start[p.has(kind)] = value
    # The same as in inSeason of src/painted/whole/shaders/land.js.
    grey = p.light[..., None] * 255 * [1.02, 1, 0.8]
    rgb = np.where(p.has('needle', 'grass')[..., None], p.rgb + dull * (grey - p.rgb), p.rgb)
    lights = np.where(p.has('window'), np.round(p.sway * 255), 0)
    return np.dstack([rgb, p.away, start + p.snow_late, lights])


def frost_trees(p, trees, fine, colors=None, more=0):
    """Snow lies on the light side of each twig and each far tree top, and the gaps between them stay dark: else a wood is
    one white wall. fine: how big a twig or a far tree is, in units. colors: the painting with no leaves.
    more: how much more of them gets white."""
    light = p.light if colors is None else np.asarray(colors, float) @ GREY / 255
    ridge = light - blur(light, fine * p.unit) + more
    # The snow counts from 0 to 1.2: the darkest half never gets it.
    p.snow_late[trees] = np.interp(ridge, [-0.02, 0.012, 0.08], [2, 0.3, -0.25])[trees]
