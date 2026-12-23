"""Street lamps far away. The painters made none, so at night the lights hung over bare ground. Each one gets a thin post that
stands on its quay, wall or pavement, as high as a real one is there. The list has one home, src/painted/views/<view>/lamps.json:
the column of each lamp, and the rows of its foot and its top on the sheet."""

import json
from pathlib import Path

import numpy as np

from whole_painting import SHEET_TOP

VIEWS = Path(__file__).parents[2] / 'src/painted/views'
IRON, HOOD, GLASS = np.array([74, 80, 88]), np.array([52, 57, 64]), np.array([236, 234, 220])
# A lamp that is higher than this has a post of 2 pixels, with a light and a dark side.
THIN = 17


def set_far_lamps(p, view, away, before=None):
    """Draws the lamps into the painting and its masks. away: how far away the ground is, from its row. before: the pixels of
    what stands before the lamps. Gives the pixels of all lamps."""
    y, x = np.mgrid[SHEET_TOP : SHEET_TOP + p.shape[0], : p.shape[1]]
    lamps = np.zeros(p.shape, bool)
    for lamp in json.loads((VIEWS / view / 'lamps.json').read_text(encoding='utf8')):
        foot, top, aside = lamp['foot'], lamp['top'], x - lamp['x']
        is_wide = foot - top > THIN
        if p.has('water', 'stream', 'sky')[foot - SHEET_TOP, lamp['x']]:
            raise ValueError(f'The lamp at {lamp["x"]}, {foot} stands on water or in the sky.')
        parts = [
            ((y > top + 1) & (y <= foot) & (aside >= 0) & (aside <= is_wide), IRON),
            ((y > top + 1) & (y <= foot) & (aside == 1) & is_wide, HOOD),
            ((y == top) & (aside >= -1) & (aside <= 1 + is_wide), HOOD),
            ((y == top + 1) & (aside >= 0) & (aside <= is_wide), GLASS),
        ]
        own = np.zeros(p.shape, bool)
        for part, color in parts:
            part = part if before is None else part & ~before
            p.rgb[part] = color
            own |= part
        p.set(own, 'built')
        p.away[own] = float(away(foot))
        p.sway[own], p.turn[own], p.snow_late[own] = 0, 0, 2
        lamps |= own
    return lamps
