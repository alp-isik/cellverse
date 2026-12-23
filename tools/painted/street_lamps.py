"""Cuts one good lamp out of a painting, and sets it again and again: a row of street lamps is the same lamp, only smaller. A
painter often sets a lamp on the roadway, or leaves the head off the far ones. Where each lamp stands is in the list of the
lights of a view (lights/<view>.json). Places are pixels of the sheet, as a picture viewer shows them."""

from dataclasses import dataclass

import numpy as np
from PIL import Image

from painted_pieces import grow
from whole_painting import SHEET_TOP


@dataclass
class Lamp:
    """A lamp that was cut out: its colors, how much each pixel covers, which ones are its glass, and the column and the row of
    its foot in the cut."""

    colors: np.ndarray
    cover: np.ndarray
    glass: np.ndarray
    middle: float
    foot: float


def cut_lamp(rgb, own, glass, middle, foot):
    """own: the pixels of the lamp, glass: the ones of its light. middle, foot: the column of its post, and the row of its foot."""
    rows, columns = np.where(own.any(1))[0], np.where(own.any(0))[0]
    window = slice(rows[0], rows[-1] + 1), slice(columns[0], columns[-1] + 1)
    solid = own[window]
    colors = grow(rgb[window], solid, 8)
    return Lamp(colors, solid, glass[window], middle - columns[0], foot - SHEET_TOP - rows[0])


def set_lamp(rgb, lamp, x, foot, size, side):
    """Sets the lamp with its foot at a place. side: 1 for an arm to the right, -1 to the left. Gives its pixels and its glass."""
    tall, wide = lamp.cover.shape
    new = max(1, round(wide * size)), max(1, round(tall * size))
    way = 1 if side == 1 else -1

    def fit(values, filter_):
        return np.asarray(Image.fromarray(values[:, ::way]).resize(new, filter_), float)

    cover = np.clip(fit((lamp.cover * 255).astype(np.uint8), Image.LANCZOS) / 255, 0, 1)
    glass = fit((lamp.glass * 255).astype(np.uint8), Image.BOX) / 255 > 0.4
    colors = np.stack(
        [
            fit(np.clip(lamp.colors[..., i], 0, 255).astype(np.uint8), Image.LANCZOS)
            for i in range(3)
        ],
        -1,
    )
    # A thin far post stays dark: it covers its pixels as a whole, or the wall behind it shines through.
    cover = np.clip(cover * (1.5 if size < 0.5 else 1), 0, 1)
    middle = lamp.middle if side == 1 else wide - lamp.middle
    left, top = round(x - middle * size), round(foot - SHEET_TOP - lamp.foot * size)
    place = np.s_[top : top + new[1], left : left + new[0]]
    rgb[place] += (colors - rgb[place]) * cover[..., None]
    own, panes = np.zeros(rgb.shape[:2], bool), np.zeros(rgb.shape[:2], bool)
    own[place], panes[place] = cover > 0.45, glass
    return own, panes


def throw_shadow(rgb, x, foot, size, shade=(0.76, 0.8, 0.88)):
    """The shadow of a lamp on the floor: the light of the painter comes from the upper left, so it lies at the right."""
    y, columns = np.mgrid[: rgb.shape[0], : rgb.shape[1]]
    along = (columns - x) / size
    middle = foot - SHEET_TOP - size * (5 + 0.05 * along)
    thick = np.maximum(size * (3.4 - 0.03 * along), 0.6)
    own = (along > 2) & (along < 56) & (np.abs(y - middle) < thick)
    rgb[own] *= shade
