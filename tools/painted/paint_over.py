"""Takes things out of a painting that a painter got wrong, and lets what is beside them go on in their place. The lists of the
views use it before they make their masks, like akerselva_repairs.py. Places are pixels of the sheet, as a picture viewer shows
them."""

import numpy as np

from whole_painting import SHEET_TOP


def box(left, top, right, bottom):
    return np.s_[top - SHEET_TOP : bottom - SHEET_TOP, left:right]


def copy_over(rgb, places):
    """Paints over things with what is beside them. places: [(left, top, right, bottom, from_left, from_top)], in this order."""
    for left, top, right, bottom, from_left, from_top in places:
        source = box(from_left, from_top, from_left + right - left, from_top + bottom - top)
        rgb[box(left, top, right, bottom)] = rgb[source].copy()


def go_on(rgb, places):
    """Lets the rows of a wall or a floor go on behind a post, from its left side to its right one. places:
    [(left, top, right, bottom, how)], how: 'mix' for a floor, or the column where the left side ends and the right one begins."""
    for left, top, right, bottom, how in places:
        here = box(left, top, right, bottom)
        before = rgb[box(left - 2, top, left, bottom)].mean(1, keepdims=True)
        after = rgb[box(right, top, right + 2, bottom)].mean(1, keepdims=True)
        columns = np.arange(left, right)[None, :, None]
        share = (columns - left + 1) / (right - left + 1) if how == 'mix' else columns >= how
        rgb[here] = before + (after - before) * share


def knit(rgb, places, seed=5):
    """Lets leaves or rough stone grow together behind a post, from both sides, with no seam. places: [(left, top, right,
    bottom)]."""
    random = np.random.default_rng(seed)
    for left, top, right, bottom in places:
        wide = right - left
        # A mirror from another row, so nobody sees that it is one.
        before = rgb[box(left - wide, top - 6, left, bottom - 6)][:, ::-1]
        after = rgb[box(right, top + 5, right + wide, bottom + 5)][:, ::-1]
        # Clumps of 2 pixels: single ones would be dust between the leaves.
        grain = random.random(((bottom - top) // 2 + 1, wide // 2 + 1)).repeat(2, 0).repeat(2, 1)
        share = (np.arange(wide) + 0.5) / wide
        is_after = (0.25 + 0.5 * grain[: bottom - top, :wide]) < share
        rgb[box(left, top, right, bottom)] = np.where(is_after[..., None], after, before)
