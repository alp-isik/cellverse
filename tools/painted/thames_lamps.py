"""The lamps of Westminster Bridge, drawn over the ones of the painting (see thames_painting.py): a pale green post with gold
arms, and 3 pointed lanterns, the middle one higher."""

import numpy as np

from painted_pieces import grow
from whole_painting import SHEET_TOP

# The column, the row of the foot, and the size of each one: at 1, a lamp is 80 pixels high.
BRIDGE_LAMPS = [
    *((330, 558, 1), (571, 564, 0.85), (742, 569, 0.72)),
    *((859, 572, 0.6), (942, 575, 0.5), (1004, 577, 0.45)),
]
GREEN, SHADE = np.array([150, 176, 146]), np.array([92, 118, 98])
GOLD, FRAME = np.array([216, 174, 88]), np.array([74, 100, 84])
GLASS, ROOF = np.array([232, 238, 226]), np.array([104, 124, 106])
# So many small steps in a pixel make a soft edge.
STEPS = 4


def draw_lamps(rgb):
    """Gives the painting with the new lamps, where they are, and where their glass is."""
    drawn = rgb.copy()
    lamps, panes = np.zeros(rgb.shape[:2], bool), np.zeros(rgb.shape[:2], bool)
    for x, foot, size in BRIDGE_LAMPS:
        reach, tall = round(22 * size), round(84 * size)
        place = np.s_[foot - SHEET_TOP - tall : foot - SHEET_TOP, x - reach : x + reach]
        small = (np.arange(2 * reach * STEPS) + 0.5) / STEPS - reach
        rows = tall - (np.arange(tall * STEPS) + 0.5) / STEPS
        aside, high = np.meshgrid(small / size, rows / size)
        behind = take_old_lamp_away(rgb[place], aside, high, 1.2 / size)
        colors, own, glass = draw_lamp(aside, high)
        cover = shrink(own * 1.0)
        mixed = shrink(colors * own[..., None]) + behind * (1 - cover[..., None])
        drawn[place] = mixed
        lamps[place] |= cover > 0.4
        panes[place] |= shrink(glass * 1.0) > 0.5
    return drawn, lamps, panes


def shrink(values):
    tall, wide = values.shape[0] // STEPS, values.shape[1] // STEPS
    return values.reshape(tall, STEPS, wide, STEPS, *values.shape[2:]).mean((1, 3))


def take_old_lamp_away(part, aside, high, edge):
    """The painted lamp has black iron and 3 white balls: the palace grows over it from both sides. edge: how wide the
    soft edge of the painted one is."""
    old = np.hypot(np.abs(aside) - 9.2, high - 52) < 7.4 + edge
    old |= np.hypot(aside, high - 62) < 6.4 + edge
    old |= (np.abs(aside) < 5) & (high > 62) & (high < 76)
    old |= (np.abs(aside) < 10.5) & (high > 32) & (high < 48) | (
        (np.abs(aside) < 6.5) & (high < 34)
    )
    old = shrink(old * 1.0) > 0.1
    return grow(part, ~old, 24)


def draw_lamp(aside, high):
    """aside, high: how far each point is from the middle and from the foot. Gives the colors, the lamp and its glass."""
    colors = np.zeros((*aside.shape, 3))
    own, glass = np.zeros(aside.shape, bool), np.zeros(aside.shape, bool)

    def paint(mask, color):
        own[mask] = True
        glass[mask] = color is GLASS
        colors[mask] = color

    away = np.abs(aside)
    # The post stands on a foot with 4 small columns.
    for part in ((away < 5.6) & (high < 15), (away < 2.5) & (high < 48)):
        paint(part, GREEN)
        paint(part & (aside > 0.4), SHADE)
    paint((away > 1.6) & (away < 2.6) & (high < 14), FRAME)
    paint((away < 6.4) & (high < 3) | (away < 6.2) & (high > 13) & (high < 15), SHADE)
    paint((away > 2.8) & (away < 5.2) & (high >= 15) & (high < 19 - np.abs(away - 4)), GREEN)
    # The arms carry the 2 lower lanterns.
    paint((away < 4) & (high > 32) & (high < 35), GOLD)
    paint((np.abs(away - 0.78 * (high - 35)) < 2) & (high > 34) & (high < 47), GOLD)
    paint((away < 1.8) & (high > 34) & (high < 58), GREEN)
    for middle, foot in ((0, 58), (-9, 46), (9, 46)):
        x, y = aside - middle, high - foot
        beside = np.abs(x)
        paint((beside < 2.6) & (y > 0) & (y < 3), GOLD)
        # The glass gets wider to the top, with a frame at its edges and between its panes.
        half = 4.6 + 0.2 * (y - 2)
        body = (y > 2) & (y < 13)
        paint(body & (beside < half), FRAME)
        paint(body & (beside < half - 1.1) & (np.abs(beside - 2.4) > 0.5) & (y > 3), GLASS)
        roof = (y >= 13) & (beside < 7.6 - 1.25 * (y - 13))
        paint(roof, ROOF)
        paint(roof & (x > 0.8), FRAME)
        paint((beside < 0.9) & (y > 17) & (y < 21.5), GOLD)
    return colors, own, glass
