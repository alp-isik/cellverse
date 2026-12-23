"""Leafy trees with no leaves, for a painting that has no second picture of its bare trees. strip_trees thins the crowns of small
or far ones, and draw_bare_trees draws new ones."""

import numpy as np
from PIL import Image, ImageDraw

from painted_pieces import grow
from whole_painting import blur, make_noise, widen

TWIG = np.array([116, 94, 90])
BARK = np.array([80, 62, 52])
# Each pixel of the drawing has this many smaller ones, so a twig can be thinner than a pixel.
FINER = 4


def draw_bare_trees(shape, trees, seed=5, finest=0, wide=0.206, uneven=0):
    """How much light gets past the twigs: 1 is no twig, 0 is bark. shape: rows and columns of the picture. trees: for each one the
    column of its trunk, the row of its foot and how high it is, in pixels. finest: how long the last twigs are next to the
    trunk: a big tree needs longer ones, or they fill its crown. wide: how thick the trunk is next to its length. uneven: how
    different the boughs of one tree are, from 0 to 1. With 0, all twigs of a crown end on one arc."""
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
            share = 0.72 * (1 + uneven * random.uniform(-1, 1) if uneven else 1)
            grow_branch(
                *to, angle + lean + random.normal(0, 0.14), long * share, wide * 0.62, least
            )

    for x, foot, height in trees:
        long = height * FINER / 3.05
        least = max(5, finest * long)
        grow_branch(x * FINER, foot * FINER, random.normal(0, 0.05), long, wide * long, least)
    return np.asarray(image.resize((columns, rows), Image.BOX), float)[..., None] / 255


def draw_weeping_trees(shape, trees, seed=8):
    """Weeping trees: the boughs of draw_bare_trees, with long thin twigs that hang from them. Gives the same as draw_bare_trees.
    trees: for each one the column of its trunk, the row of its foot, the row of its top, half the width of its crown and the row
    where the longest twigs end."""
    rows, columns = shape
    image = Image.new('L', (columns * FINER, rows * FINER), 255)
    draw = ImageDraw.Draw(image)
    random = np.random.default_rng(seed)
    for x, _, top, half, end in trees:
        high = end - top
        for lean in np.linspace(-1, 1, round(1.5 * half)):
            # The crown is round like an umbrella: a twig begins a bit under its rim.
            at_x = x + lean * half + random.uniform(-1, 1)
            at_y = top + high * (0.08 + 0.42 * abs(lean) ** 2.4 + random.uniform(0, 0.2))
            long = (end - at_y) * random.uniform(0.35, 1)
            aside = 0.06 * lean * half
            twig = [
                (at_x + aside * np.sin(1.5 * t) + 0.5 * np.sin(6 * t + at_x), at_y + long * t)
                for t in np.linspace(0, 1, 9)
            ]
            points = [(column * FINER, row * FINER) for column, row in twig]
            draw.line(points, fill=round(random.uniform(0, 40)), width=random.choice([1, 1, 2]))
    twigs = np.asarray(image.resize((columns, rows), Image.BOX), float)[..., None] / 255
    boughs = [(x, foot, foot - top) for x, foot, top, _, _ in trees]
    return twigs * draw_bare_trees(shape, boughs, seed, finest=0.2, wide=0.13, uneven=0.12)


def fill_behind(rgb, trees):
    """The picture without its trees: each pixel of them gets the nearest one beside them in its row, so the lines of a house go on."""
    filled = rgb.copy()
    for row in np.where(trees.any(1))[0]:
        others, own = np.where(~trees[row])[0], np.where(trees[row])[0]
        after = np.clip(np.searchsorted(others, own), 1, len(others) - 1)
        left, right = others[after - 1], others[after]
        filled[row, own] = rgb[row, np.where(own - left < right - own, left, right)]
    return filled


def strip_trees(p, trees, sky):
    """Gives the picture in winter: of the trees only the trunks stay, in a haze of brown twigs. What stands before the open sky
    becomes a crown: some twigs stay there, and the sky shows between them."""
    # Behind them lies the dark wood, and not their own white trunks.
    behind = grow(p.rgb, ~trees & ~sky & (p.light < 0.4), 40)
    behind = np.stack([blur(behind[..., i], 3) for i in range(3)], -1)
    twig = 0.6 * make_noise(p.shape, 1.5, 4.5, 21) + 0.4 * make_noise(p.shape, 2.6, 2.4, 22)
    share = np.clip(0.34 + 1.1 * (twig - 0.4), 0.1, 0.8)[..., None]
    color = TWIG * (0.62 + 0.7 * p.light)[..., None]
    bare = np.where(trees[..., None], behind * (1 - share) + color * share, p.rgb)
    # A crown before a hill has no sky behind it.
    over = widen(sky, 1) & trees
    for _ in range(8):
        over = widen(over, 1) & trees
    p.set(over & (twig < 0.5), 'crown')
    return np.where(over[..., None], color * 0.9, bare)
