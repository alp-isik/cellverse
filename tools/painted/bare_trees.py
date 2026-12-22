"""Leafy trees with no leaves, made from their summer picture: for trees so small or so far away that a second painting is not
worth it (see make-whole.py)."""

import numpy as np

from painted_pieces import grow
from whole_painting import blur, make_noise, widen

TWIG = np.array([116, 94, 90])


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
    over = widen(sky, 9) & trees
    p.set(over & (twig < 0.5), 'crown')
    return np.where(over[..., None], color * 0.9, bare)
