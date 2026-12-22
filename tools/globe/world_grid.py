"""Small tools for pictures of the whole world, row 0 at the north pole and column 0 at 180 degrees west.

They go around: the right edge touches the left one.
"""

import numpy as np
from PIL import Image


def resize(grid, width, height, method=Image.Resampling.BILINEAR):
    """The grid in another size, as floats."""
    return np.asarray(
        Image.fromarray(np.asarray(grid, dtype=np.float32)).resize((width, height), method),
        dtype=np.float32,
    )


def blur(grid, radius):
    """A soft blur: 3 box blurs in a row, which is close to a Gauss curve."""
    result = grid.astype(np.float64)
    for _ in range(3):
        result = blur_rows(result, radius)
        # Over a pole the picture goes on on its other side. The nearest row is close enough here.
        result = blur_rows(np.pad(result, ((radius, radius), (0, 0)), mode='edge').T, radius).T
        result = result[radius:-radius]
    return result.astype(np.float32)


def blur_rows(grid, radius):
    size = 2 * radius + 1
    padded = np.pad(grid, ((0, 0), (radius + 1, radius)), mode='wrap')
    sums = np.cumsum(padded, axis=1)
    return (sums[:, size:] - sums[:, :-size]) / size


def smoothstep(value, start, end):
    """0 before start, 1 after end, and a soft step between them."""
    share = np.clip((value - start) / (end - start), 0, 1)
    return share * share * (3 - 2 * share)


def mix(first, second, share):
    """Two colors or pictures, mixed. share: 0 is the first one."""
    if np.ndim(first) == 3 or np.ndim(second) == 3 or np.shape(second) == (3,):
        share = np.asarray(share)[..., None]
    return first + (second - first) * share


def make_noise(random, width, height, cells):
    """Soft hills from 0 to 1 that go around, with this many of them from side to side at the equator.

    Near the poles the map is stretched, so the hills are cut from a ball, not from the flat map.
    """
    # The cube of random numbers goes around too, so it can stay small.
    size = min(cells + 4, 96)
    values = random.random((size, size, size)).astype(np.float32)
    longitude = np.linspace(-np.pi, np.pi, width, endpoint=False) + np.pi / width
    latitude = np.linspace(np.pi / 2, -np.pi / 2, height, endpoint=False) - np.pi / height / 2
    # A ball of this many cells around.
    radius = cells / (2 * np.pi)
    x = radius * np.cos(latitude)[:, None] * np.cos(longitude)[None, :]
    y = radius * np.cos(latitude)[:, None] * np.sin(longitude)[None, :]
    z = np.broadcast_to(radius * np.sin(latitude)[:, None], x.shape)
    total = np.zeros(x.shape, dtype=np.float32)
    corners = []
    for place in (x, y, z):
        moved = place + size / 2
        cell = np.floor(moved).astype(np.int32)
        share = (moved - cell).astype(np.float32)
        corners.append((cell, share * share * (3 - 2 * share)))
    for corner in range(8):
        weight = np.ones(x.shape, dtype=np.float32)
        index = []
        for axis, (cell, share) in enumerate(corners):
            step = corner >> axis & 1
            weight *= share if step else 1 - share
            index.append((cell + step) % size)
        total += weight * values[tuple(index)]
    return total


def make_clumps(random, width, height, cells, octaves=4):
    """Noise with small hills on the big ones, from 0 to 1."""
    total = np.zeros((height, width), dtype=np.float32)
    weight = 1.0
    weights = 0.0
    for octave in range(octaves):
        total += weight * make_noise(random, width, height, cells * 2**octave)
        weights += weight
        weight *= 0.55
    return total / weights


def read_at(grid, columns, rows):
    """The grid between its points. columns go around, rows stop at the poles."""
    height, width = grid.shape
    rows = np.clip(rows, 0, height - 1.001)
    column = np.floor(columns).astype(np.int32)
    row = np.floor(rows).astype(np.int32)
    right = (columns - column).astype(np.float32)
    down = (rows - row).astype(np.float32)
    column %= width
    other = (column + 1) % width
    top = grid[row, column] * (1 - right) + grid[row, other] * right
    bottom = grid[row + 1, column] * (1 - right) + grid[row + 1, other] * right
    return top * (1 - down) + bottom * down
