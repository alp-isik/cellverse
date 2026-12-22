"""Small trees with no leaves, for a painting that has no second picture of its bare trees."""

import numpy as np
from PIL import Image, ImageDraw

BARK = np.array([80, 62, 52])
# Each pixel of the drawing has this many smaller ones, so a twig can be thinner than a pixel.
FINER = 4


def draw_bare_trees(shape, trees, seed=5, finest=0, wide=0.206):
    """How much light gets past the twigs: 1 is no twig, 0 is bark. shape: rows and columns of the picture. trees: for each one the
    column of its trunk, the row of its foot and how high it is, in pixels. finest: how long the last twigs are next to the
    trunk: a big tree needs longer ones, or they fill its crown. wide: how thick the trunk is next to its length."""
    rows, columns = shape
    image = Image.new('L', (columns * FINER, rows * FINER), 255)
    draw = ImageDraw.Draw(image)
    random = np.random.default_rng(seed)

    def grow_branch(x, y, angle, long, wide, least):
        to = x + np.sin(angle) * long, y - np.cos(angle) * long
        draw.line([(x, y), to], fill=round(max(0, 90 - 12 * wide)), width=max(1, round(wide)))
        if long < least:
            return
        for lean in (-0.5, 0.08, 0.55):
            grow_branch(*to, angle + lean + random.normal(0, 0.14), long * 0.72, wide * 0.62, least)

    for x, foot, height in trees:
        long = height * FINER / 3.05
        least = max(5, finest * long)
        grow_branch(x * FINER, foot * FINER, random.normal(0, 0.05), long, wide * long, least)
    return np.asarray(image.resize((columns, rows), Image.BOX), float)[..., None] / 255


def fill_behind(rgb, trees):
    """The picture without its trees: each pixel of them gets the nearest one beside them in its row, so the lines of a house go on."""
    filled = rgb.copy()
    for row in np.where(trees.any(1))[0]:
        others, own = np.where(~trees[row])[0], np.where(trees[row])[0]
        after = np.clip(np.searchsorted(others, own), 1, len(others) - 1)
        left, right = others[after - 1], others[after]
        filled[row, own] = rgb[row, np.where(own - left < right - own, left, right)]
    return filled
