"""Makes the pictures between 2 painted moments of one thing, such as a wave that curls over. Some points of the first
moment are matched to the same points of the second one. A picture between them bends both to the points halfway, and
takes each small block of pixels from one or the other, so it stays as crisp as the painting."""

import numpy as np

from whole_painting import make_noise

# The pixel art of the sheets has squares of about this many pixels.
BLOCK = 4


def get_bend(goal, start):
    """The smoothest bend that brings the points of the goal to the ones of the start (a thin plate). Gives a function
    from places (n, 2) to places."""

    def pull(a, b):
        square = ((a[:, None] - b[None]) ** 2).sum(-1)
        return 0.5 * square * np.log(np.maximum(square, 1e-9))

    count = len(goal)
    flat = np.concatenate([np.ones((count, 1)), goal], 1)
    left = np.zeros((count + 3, count + 3))
    left[:count, :count] = pull(goal, goal)
    left[:count, count:] = flat
    left[count:, :count] = flat.T
    weights = np.linalg.solve(left, np.concatenate([start, np.zeros((3, 2))]))
    return lambda at: (
        pull(at, goal) @ weights[:count]
        + np.concatenate([np.ones((len(at), 1)), at], 1) @ weights[count:]
    )


def bend_picture(rgb, bend, places):
    height, width = rgb.shape[:2]
    at = np.round(bend(places)).astype(int)
    x, y = np.clip(at[:, 0], 0, width - 1), np.clip(at[:, 1], 0, height - 1)
    return rgb[y, x].reshape(height, width, 3)


def make_between(first, second, first_points, second_points, share, seed):
    """first and second: pictures of one size on the same background. share: 0 is the first, 1 the second."""
    height, width = first.shape[:2]
    first_points, second_points = (np.array(p, float) for p in (first_points, second_points))
    points = first_points + (second_points - first_points) * share
    rows, columns = np.mgrid[:height, :width]
    places = np.stack([columns.ravel(), rows.ravel()], -1).astype(float)
    bent = [
        bend_picture(rgb, get_bend(points, own), places)
        for rgb, own in ((first, first_points), (second, second_points))
    ]
    # Whole patches come together, with ragged edges.
    size = height // BLOCK + 1, width // BLOCK + 1
    random = 0.55 * (make_noise(size, 9, 4, seed) - 0.5) * 1.5
    random += 0.45 * (np.random.default_rng(seed).random(size) - 0.5) + 0.5
    takes_second = random[rows // BLOCK, columns // BLOCK] < share
    return np.where(takes_second[..., None], bent[1], bent[0])
