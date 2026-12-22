"""How water runs down over rocks in a painting (see make-whole.py). Each pixel of it gets 2 numbers: how long ago the water there
left the upper edge, and from which place of the edge it came. A shader moves threads along both, so the water goes around
every rock, gets faster on its way, and never starts again."""

import numpy as np

from painted_pieces import grow
from whole_painting import blur

# How fast water runs over the edge, and how much faster for each unit that it falls, in units a second.
START, GAIN = 26, 9.5


def find_heights(fall, source, goal, rounds=9000):
    """A smooth slope from 1 at the source to 0 at the goal, that knows the banks: its steepest way down is the way of the water."""
    rows, columns = np.where(fall)
    box = np.s_[rows.min() - 1 : rows.max() + 2, columns.min() - 1 : columns.max() + 2]
    slope = np.zeros(fall.shape)
    slope[box] = smooth_slope(fall[box], source[box], goal[box], rounds)
    return slope


def smooth_slope(fall, source, goal, rounds):
    known = source | goal
    inside = fall & ~known
    slope = np.zeros(fall.shape)
    rows = np.where(fall.any(1))[0]
    slope[fall] = np.interp(
        np.mgrid[: fall.shape[0], : fall.shape[1]][0], [rows[0], rows[-1]], [1, 0]
    )[fall]
    slope[source], slope[goal] = 1, 0
    moves = [(0, 1), (0, -1), (1, 1), (1, -1)]
    counts = np.maximum(1, sum(np.roll(fall, way, axis) for axis, way in moves))
    for _ in range(rounds):
        total = sum(np.roll(np.where(fall, slope, 0), way, axis) for axis, way in moves)
        slope = np.where(inside, total / counts, slope)
    return slope


def measure_fall(p, fall, source, goal):
    """Gives { seconds, edge } for each pixel of the fall. edge: the column of the edge that the water comes from, in units."""
    slope = find_heights(fall, source, goal)
    down_y, down_x = np.gradient(-np.where(fall, slope, np.nan))
    down_x, down_y = np.nan_to_num(down_x), np.nan_to_num(down_y)
    down_y = blur(down_y, 1.2)
    down_x = blur(down_x, 1.2)
    size = np.maximum(1e-9, np.hypot(down_x, down_y))
    down_x, down_y = down_x / size, down_y / size
    top = p.y[source].min()
    seconds, edge = np.zeros(p.shape), p.x.copy()
    done = source.copy()
    order = np.argwhere(fall & ~source)
    order = order[np.argsort(-slope[fall & ~source])]
    for y, x in order:
        # What it looks like one step up the water.
        from_y, from_x = y - down_y[y, x], x - down_x[y, x]
        y0, x0 = int(from_y), int(from_x)
        fy, fx = from_y - y0, from_x - x0
        near = [
            (y0, x0, (1 - fy) * (1 - fx)),
            (y0, x0 + 1, (1 - fy) * fx),
            (y0 + 1, x0, fy * (1 - fx)),
            (y0 + 1, x0 + 1, fy * fx),
        ]
        near = [(a, b, w) for a, b, w in near if (a, b) != (y, x) and done[a, b] and w > 0]
        if not near:
            near = [(y + a, x + b, 1) for a in (-1, 0, 1) for b in (-1, 0, 1) if done[y + a, x + b]]
        if not near:
            continue
        weight = sum(w for *_, w in near)
        speed = START + GAIN * np.sqrt(max(0, p.y[y, x] - top) * 6)
        seconds[y, x] = sum(seconds[a, b] * w for a, b, w in near) / weight + 1 / p.unit / speed
        edge[y, x] = sum(edge[a, b] * w for a, b, w in near) / weight
        done[y, x] = True
    left_out = fall & ~done
    if left_out.any():
        both = grow(np.stack([seconds, edge, edge], -1), done, 60)
        seconds = np.where(left_out, both[..., 0], seconds)
        edge = np.where(left_out, both[..., 1], edge)
    return seconds, edge
