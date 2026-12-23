"""Checks the masks of a painting before they are written (see make-whole.py): what a person would see at once as a mistake."""

import numpy as np

from whole_painting import SHEET_TOP, blur, clean

# A pane may mirror the sky: so many pixels of a house may have its color.
MOST_SKY = 60
# The foot of a thing may stand so many pixels beside what it stands on.
BESIDE, BEFORE = 12, 5
# Fog draws a shape that nobody painted where the distance jumps and the color does not: so many pixels of one square.
MOST_FOG_EDGES, SQUARE = 250, 48


def find_sky_in_houses(p):
    """A shape around a house that is larger than the house takes pieces of the day sky for its walls: they stay blue at night and
    in snow. Gives how many pixels, and the box around them on the sheet."""
    sky = p.has('sky')
    if not sky.any():
        return 0, None
    # The sky gets lighter toward the horizon, so each row has its own color.
    of_all = np.median(p.rgb[sky], 0)
    colors = [
        np.median(p.rgb[y][sky[y]], 0) if sky[y].sum() > 50 else of_all for y in range(len(sky))
    ]
    is_sky_blue = np.abs(p.rgb - np.array(colors)[:, None]).max(-1) < 14
    wrong = clean(p.has('built', 'window') & is_sky_blue, 3)
    if not wrong.any():
        return 0, None
    rows, columns = np.where(wrong)
    box = columns.min(), rows.min() + SHEET_TOP, columns.max(), rows.max() + SHEET_TOP
    return int(wrong.sum()), tuple(int(side) for side in box)


def find_loose_things(p, stands_on):
    """stands_on: [(what, column, row, kind)], the foot of a thing on the sheet and what must be there: a path for a lamp, stone for
    the end of a bridge. Gives the ones that stand somewhere else."""
    loose = []
    for what, column, row, kind in stands_on:
        foot = row - SHEET_TOP
        around = np.s_[
            foot - BEFORE : foot + BEFORE + 1, max(0, column - BESIDE) : column + BESIDE + 1
        ]
        if not p.has(kind)[around].any():
            loose.append(f'{what} at {column}, {row} stands on no {kind}.')
    return loose


def find_fog_edges(p, bare, fog_reach):
    """In winter, a wood behind a bare crown with the distance of the crown is a dark blob in fog. Gives how many pixels
    of such an edge the worst square has, and where it lies on the sheet. Only for the picture with bare trees: leaves
    have too many edges of their own. It does not see a gutter with a wrong distance, because that has its own color."""
    fog = 1 - np.exp(-p.away * fog_reach)
    color = np.stack([blur(bare[..., i].astype(float), 1) for i in range(3)], -1)
    is_solid = ~p.has('sky', 'water', 'crown', 'twig')
    edges = np.zeros(p.shape, bool)
    for here, there in ((np.s_[:-3], np.s_[3:]), (np.s_[:, :-3], np.s_[:, 3:])):
        has_same_color = np.abs(color[there] - color[here]).max(-1) < 9
        has_fog_step = np.abs(fog[there] - fog[here]) > 0.2
        edges[here] |= has_same_color & has_fog_step & is_solid[here] & is_solid[there]
    sums = np.pad(edges.astype(int).cumsum(0).cumsum(1), ((1, 0), (1, 0)))
    n = SQUARE
    counts = sums[n:, n:] - sums[:-n, n:] - sums[n:, :-n] + sums[:-n, :-n]
    row, column = np.unravel_index(counts.argmax(), counts.shape)
    return int(counts.max()), (int(column), int(row) + SHEET_TOP)


def check_bare(p, bare, fog_reach):
    count, place = find_fog_edges(p, bare, fog_reach)
    if count > MOST_FOG_EDGES:
        raise ValueError(
            f'Fog draws a shape that is not painted, near {place} of the sheet ({count} pixels): '
            'what stands behind a bare crown needs its own distance.'
        )


def check_painting(p, stands_on=()):
    count, box = find_sky_in_houses(p)
    if count > MOST_SKY:
        raise ValueError(f'{count} pixels of the houses are sky, in the box {box} of the sheet.')
    loose = find_loose_things(p, stands_on)
    if loose:
        raise ValueError(' '.join(loose))
