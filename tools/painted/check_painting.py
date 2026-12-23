"""Checks the masks of a painting before they are written (see make-whole.py): what a person would see at once as a mistake."""

import numpy as np

from day_sky import NEAR, PLANTS
from whole_painting import SHEET_TOP, blur, clean, widen

# A pane may mirror the sky: so many pixels of a house may have its color.
MOST_SKY = 60
# The foot of a thing may stand so many pixels beside what it stands on.
BESIDE, BEFORE = 12, 5
# Fog draws a shape that nobody painted where the distance jumps and the color does not: so many pixels of one square.
MOST_FOG_EDGES, SQUARE = 250, 48
# The same for a painting with its leaves, where a view has no bare one. Bare twigs draw more small edges of their own.
MOST_SUMMER_FOG_EDGES = 200
# The same along one straight line: so many pixels long, and the strips on both sides of it have nearly the same color. A real edge has
# 2 colors.
CUT, STRIP, SAME_COLOR = 24, 4, 16
# So many pixels of a square, on plants before the sky, may have the blue of the painted sky: an olive leaf is a bit blue by itself.
MOST_DAY_SKY = 24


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


def find_worst_square(mask):
    """How many pixels of the mask the fullest square has, and where it lies on the sheet."""
    sums = np.pad(mask.astype(int).cumsum(0).cumsum(1), ((1, 0), (1, 0)))
    n = SQUARE
    counts = sums[n:, n:] - sums[:-n, n:] - sums[n:, :-n] + sums[:-n, :-n]
    row, column = np.unravel_index(counts.argmax(), counts.shape)
    return int(counts.max()), (int(column), int(row) + SHEET_TOP)


def find_day_sky(p, rgb, open_sky, lowest):
    """Blue of the painter's sky in the leaves and twigs before the sky: it stays there in the evening, and hangs in the air. rgb: one
    of the 2 paintings, open_sky: where the sky shows in it. lowest: under this row of the sheet, the light blue between the
    twigs is a far hill."""
    if not p.has('sky').any():
        return 0, None
    sky = np.median(p.rgb[p.has('sky')], 0)
    plants = (p.has(*PLANTS) | (p.has('needle') & (p.away < NEAR))) & ~open_sky
    plants &= p.y * p.unit + SHEET_TOP < lowest
    return find_worst_square(plants & widen(open_sky, 6) & (np.abs(rgb - sky).max(-1) < 60))


def find_fog_edges(p, rgb, fog_reach):
    """In winter, a wood behind a bare crown with the distance of the crown is a dark blob in fog. Gives how many pixels
    of such an edge the worst square has, and where it lies on the sheet. Not for the summer picture of a view that has a bare one:
    big crowns have too many edges of their own. It does not see a gutter with a wrong distance, because that has its own color."""
    fog = 1 - np.exp(-p.away * fog_reach)
    color = np.stack([blur(rgb[..., i].astype(float), 1) for i in range(3)], -1)
    is_solid = ~p.has('sky', 'water', 'crown', 'twig') & ~p.boughs
    edges = np.zeros(p.shape, bool)
    for here, there in ((np.s_[:-3], np.s_[3:]), (np.s_[:, :-3], np.s_[:, 3:])):
        has_same_color = np.abs(color[there] - color[here]).max(-1) < 9
        has_fog_step = np.abs(fog[there] - fog[here]) > 0.2
        edges[here] |= has_same_color & has_fog_step & is_solid[here] & is_solid[there]
    return find_worst_square(edges)


def get_means(values, long):
    """The mean of each strip of so many rows and columns that begins at a pixel."""
    sums = np.pad(values.cumsum(0).cumsum(1), ((1, 0), (1, 0)))
    ends = sums[STRIP:, long:] - sums[:-STRIP, long:] - sums[STRIP:, :-long] + sums[:-STRIP, :-long]
    return ends / (STRIP * long)


def find_fog_cuts(p, rgb, away, fog_reach):
    """A tower or a tree that a straight line cuts in 2 distances: fog takes one half of it. Gives each line on the sheet as (way, place),
    and where it begins."""
    fog = np.exp(-away * fog_reach)
    is_solid = ~p.has('sky', 'water', 'crown', 'twig') & ~p.boughs
    cuts = {}
    for way in ('row', 'column'):
        turned = way == 'column'
        far, solid = (fog.T, is_solid.T) if turned else (fog, is_solid)
        colors = [rgb[..., i].T if turned else rgb[..., i] for i in range(3)]
        means = np.stack([get_means(color.astype(float), CUT) for color in colors], -1)
        steps = np.pad(np.abs(np.diff(far, axis=0)) > 0.05, ((0, 1), (0, 0)))
        steps &= solid & np.roll(solid, -1, 0)
        runs = np.pad(steps.cumsum(1), ((0, 0), (1, 0)))
        runs = runs[:, CUT:] - runs[:, :-CUT]
        fogs = get_means(far, CUT)
        # A soft edge of the painter takes one pixel on each side.
        last = np.arange(STRIP, len(means) - STRIP - 2)
        before, after = last - STRIP, last + 2
        is_cut = runs[last] > 0.8 * CUT
        is_cut &= np.abs(means[before] - means[after]).max(-1) < SAME_COLOR
        is_cut &= np.abs(fogs[before] - fogs[after]) > 0.05
        for i, start in zip(*np.where(is_cut), strict=True):
            place, first = int(last[i]), int(start)
            line = (way, place) if turned else (way, place + SHEET_TOP)
            cuts.setdefault(line, first + SHEET_TOP if turned else first)
    return cuts


def check_seasons(p, bare, fog_reach, lowest, leaves_away=1, real_edges=None):
    """Checks what a visitor sees in fog and in the evening. bare: the painting with no leaves, or None. lowest: see
    find_day_sky. leaves_away: how far away the leaves are that hang before far land. real_edges: the lines of find_fog_cuts where one
    thing really ends before another one of its color. None: nobody looked at them yet."""
    skies = [find_day_sky(p, p.rgb, p.has('sky', 'twig'), lowest)]
    if bare is not None:
        skies.append(find_day_sky(p, bare, p.has('sky', 'crown'), lowest))
    for count, place in skies:
        if count > MOST_DAY_SKY:
            raise ValueError(
                f'Leaves or twigs near {place} of the sheet have the blue of the painted sky ({count} pixels).'
            )
    is_summer = bare is None
    count, place = find_fog_edges(p, p.rgb if is_summer else bare, fog_reach)
    if count > (MOST_SUMMER_FOG_EDGES if is_summer else MOST_FOG_EDGES):
        raise ValueError(
            f'Fog draws a shape that is not painted, near {place} of the sheet ({count} pixels): '
            'what stands behind it needs its own distance.'
        )
    has_leaves = p.has('near_leaf', 'lit_leaf')
    cuts = find_fog_cuts(p, p.rgb, np.where(has_leaves, leaves_away, p.away), fog_reach)
    if bare is not None:
        cuts |= find_fog_cuts(p, bare, p.away, fog_reach)
    unknown = [
        f'{way} {place} from {first}'
        for (way, place), first in cuts.items()
        if (way, place) not in (real_edges or ())
    ]
    if unknown:
        text = f'In fog, a straight line cuts something in 2 at {", ".join(unknown)} of the sheet.'
        if real_edges is not None:
            raise ValueError(text + ' Give it one distance, or add a real edge to REAL_EDGES.')
        print(text, 'Look at each one, and then give the view its REAL_EDGES.')


def check_painting(p, stands_on=()):
    count, box = find_sky_in_houses(p)
    if count > MOST_SKY:
        raise ValueError(f'{count} pixels of the houses are sky, in the box {box} of the sheet.')
    loose = find_loose_things(p, stands_on)
    if loose:
        raise ValueError(' '.join(loose))
