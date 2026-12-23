"""Takes the day sky of the painter out of what stands before it (see make-whole.py). He painted one flat light blue, and the
engine draws the real sky: what is left of the blue would hang in the air in the evening, around the leaves and the twigs."""

import numpy as np

from painted_pieces import GREY, grow
from whole_painting import SHEET_TOP, clean, narrow, unmix_edges, widen

LEAVES = 'leaf', 'near_leaf', 'crown', 'twig'
PLANTS = *LEAVES, 'bark'
# How many pixels from the sky a twig can have some of it in its color.
REACH = 6
# From this share of sky on, a pixel is no twig, but a gap between them.
GAP = 0.6
# So near, a wood has its own color, and not the blue of the air.
NEAR = 10


def get_sky_share(rgb, sky):
    """How much of the painted sky each pixel of a plant has, from 0 to 1. A plant has none of its blue."""
    blue = rgb[..., 2] - rgb[..., 0]
    return np.clip((blue + 20) / (sky[2] - sky[0] + 20), 0, 1)


def paint_bark(rgb):
    """Bark as light as the pixel is now."""
    return np.clip(rgb @ GREY / 255 * 0.7, 0.14, 0.4)[..., None] * [270, 232, 200]


def spread(p, goal, known, steps):
    """What a pixel of the goal is, how far away it lies and how it moves: the same as the nearest known pixel."""
    known = known.copy()
    for _ in range(steps):
        for axis, way in ((0, 1), (1, 1), (0, -1), (1, -1)):
            new = goal & ~known & np.roll(known, way, axis)
            for values in (p.rgb, p.kind, p.away, p.turn, p.sway, p.snow_late):
                values[new] = np.roll(values, way, axis)[new]
            known |= new


def let_rims_fall(p, bare):
    """The last pixels at the rim of a crown are leaves too: they go in autumn with the leaf beside them."""
    leaves = p.has(*LEAVES)
    was, now = (rgb[..., 1] - rgb[..., [0, 2]].mean(-1) for rgb in (p.rgb, bare.astype(float)))
    rim = p.has('rock', 'built') & widen(leaves, 2) & (was > 14) & (was > now + 10)
    own = p.rgb.copy()
    spread(p, rim, leaves, 2)
    p.set(rim, 'leaf')
    p.rgb = own


def fill_specks(p):
    """A few pixels in a far hill that have the color of the sky are no hole."""
    sky = p.has('sky')
    open_sky = widen(narrow(sky, 1), 2)
    specks = sky & ~open_sky & ~widen(p.has(*PLANTS, 'built'), 3)
    spread(p, specks, ~sky, 6)


def find_near_needles(p):
    """Evergreens. A far wood is blue by itself."""
    return p.has('needle') & (p.away < NEAR)


def clean_leaves(p, sky):
    """The wide gaps between the leaves become sky, and the small ones take the color of the leaves beside them."""
    leaves = (p.has(*PLANTS) & ~p.has('twig')) | find_near_needles(p)
    is_gap = np.abs(p.rgb - sky).max(-1) < 30
    wide = leaves & is_gap & clean(is_gap, 5)
    is_blue = p.rgb[..., 2] > p.rgb[..., 1] - 14
    mixed = leaves & is_blue & (get_sky_share(p.rgb, sky) > 0.24) & (p.light > 0.3)
    p.rgb = np.where(mixed[..., None], grow(p.rgb, leaves & ~mixed, 12), p.rgb)
    return wide


def clean_twigs(p, bare, sky, lowest):
    share = get_sky_share(bare, sky)
    over_hills = p.y * p.unit + SHEET_TOP < lowest
    is_gap = (np.abs(bare - sky).max(-1) < 36) & over_hills
    behind = widen(p.has('sky', 'crown') | (p.has(*PLANTS) & is_gap), REACH)
    mixed = p.has('leaf', 'twig', 'bark') & behind & over_hills & (share > 0.3) & ~is_gap
    gaps = is_gap | (mixed & (share > GAP))
    p.set(gaps & p.has('leaf', 'bark'), 'crown')
    p.set(gaps & p.has('twig'), 'sky')
    p.set(p.has('crown') & ~over_hills, 'leaf')
    return np.where(mixed[..., None], paint_bark(bare), bare)


def go_on_under_sky(rgb, sky):
    """The wind and a small picture read the colors beside a pixel too. So the land goes on a bit where the sky covers it."""
    return np.where(sky[..., None], grow(rgb, ~sky, 3), rgb)


def take_sky_out(p, bare, lowest):
    """Cleans the painting, and gives the bare one back clean. lowest: under this row of the sheet, or
    under one for each column, the light blue between the twigs is a far hill."""
    if not p.has('sky').any():
        return bare
    sky = np.median(p.rgb[p.has('sky')], 0)
    fill_specks(p)
    wide = clean_leaves(p, sky)
    if bare is not None:
        bare = clean_twigs(p, bare.astype(float), sky, lowest)
        shows_twig = wide & ~p.has('crown')
        p.set(shows_twig, 'twig')
        wide &= ~shows_twig
        open_sky = p.has('sky', 'crown') | wide
        needles = find_near_needles(p)
        blue = needles & (get_sky_share(bare, sky) > 0.24) & (bare @ GREY > 76)
        blue &= bare[..., 2] > bare[..., 1] - 14
        bare = np.where(blue[..., None], grow(bare, needles & ~blue, 12), bare)
        # Where the land is lower in the bare painting, the sky over it is land too.
        land = ~open_sky & ~p.has(*PLANTS)
        lower = land & widen(open_sky, REACH) & (np.abs(bare - sky).max(-1) < 24)
        bare = np.where(lower[..., None], grow(bare, land & ~lower, 12), bare)
        bare = np.where(land[..., None], unmix_edges(bare, open_sky), bare)
        bare = go_on_under_sky(bare, open_sky)
    p.set(wide, 'sky')
    p.rgb = go_on_under_sky(p.rgb, p.has('sky', 'twig'))
    p.light = p.rgb @ GREY / 255
    return bare
