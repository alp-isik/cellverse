"""What the painter of the falls of the Akerselva got wrong, put right in both paintings before the masks are made (see
akerselva_painting.py). The bridge ended in the air beside the brick house. Now it lands on a quay of granite, as the real
Beierbrua does on both banks: the quay stands on the rock, and its rail goes on along the path beside the house. At the right the
rail goes on along the path too. Places are pixels of the sheet."""

import numpy as np
from PIL import Image, ImageFilter

from paint_over import box, copy_over
from painted_pieces import GREY

# The good stones: the wall at the right bank, under the end of the bridge.
WALL = (1042, 477, 1120, 519)
# The quay at the left: its box, and the edge of the rock that it stands on.
QUAY = (532, 470, 650, 526)
ROCK_EDGE = [(532, 525), (541, 521), (560, 518), (577, 516), (600, 513), (618, 509), (650, 506)]
# The beam lies on the quay: its first column, and its lower edge.
BEAM_START, BEAM_FOOT = 617, 495
# The path at the right is as high as the deck, so the wall there gets a layer of stones more.
COPING = (1042, 470, 1121, 478)
# The rail of the bridge goes on: its rows of iron with their colors, from where to where, and the columns of the posts.
IRON, IRON_LIGHT = (28, 32, 36), (60, 66, 70)
BARS = [(450, 451, IRON_LIGHT), (451, 453, IRON), (458, 460, IRON)]
POST_TOP, POST_FOOT = 447, 471
RAILS = [(534, 617, (534, 575)), (1042, 1118, (1079, 1115))]
# The water left of the quay came over the dam 4 rows higher than the rest.
LOW_WATER = [(459, 510, 540, 525, 459, 506), (459, 506, 540, 510, 459, 502)]
# The log house had a door over a bare wall, with no step before it. The real one has none on this side: its logs go on there,
# behind the post of the balcony.
DOOR = [
    *((339, 464, 356, 489, 322, 464), (356, 464, 373, 489, 374, 464)),
    *(
        (339, 489, 348, 500, 382, 489),
        (348, 489, 356, 518, 383, 489),
        (356, 489, 373, 518, 374, 489),
    ),
]


# Where the willow hangs before the mill, its edge had loose light and dark dots.
DUSTY = (225, 215, 345, 560)


def repair(rgb):
    rgb = rgb.astype(float)
    take_out_dust(rgb)
    copy_over(rgb, LOW_WATER)
    copy_over(rgb, DOOR)
    build_quay(rgb)
    raise_wall(rgb)
    for left, right, posts in RAILS:
        go_on_with_rail(rgb, left, right, posts)
    return rgb


def take_out_dust(rgb):
    part = rgb[box(*DUSTY)]
    light = part @ GREY
    around = [np.roll(light, way, axis) for axis, way in ((0, 1), (0, -1), (1, 1), (1, -1))]
    is_dot = (light > np.max(around, 0) + 45) | (light < np.min(around, 0) - 30)
    soft = Image.fromarray(part.astype(np.uint8)).filter(ImageFilter.MedianFilter(3))
    part[is_dot] = np.asarray(soft, float)[is_dot]


def build_quay(rgb):
    left, top, right, bottom = QUAY
    stones = rgb[box(*WALL)]
    # The second part starts at another stone, so nobody sees the same wall twice.
    wide = np.concatenate([stones[:, ::-1], np.roll(stones, 31, 1)], 1)[:, : right - left]
    tall = np.concatenate([wide, wide[14 : 14 + bottom - top - len(wide)]], 0)
    # Its corner is a clear edge, with a light side and then the shade of the next stones.
    tall[:, 0] *= 0.55
    tall[:, 1:3] *= 1.12
    y, x = np.mgrid[top:bottom, left:right]
    # Under the beam it is dark.
    under = (x >= BEAM_START) & (y >= BEAM_FOOT)
    tall = np.where(under[..., None], tall * np.interp(y, [495, 507], [0.4, 0.72])[..., None], tall)
    beam = (x >= BEAM_START) & (y < BEAM_FOOT)
    here = rgb[box(*QUAY)]
    edge = np.interp(x, *zip(*ROCK_EDGE, strict=True))
    # No water runs between the quay and its rock.
    is_water = (y < edge + 9) & (here[..., 2] > here[..., 0] - 12) & (here @ GREY > 60)
    own = ((y < edge) | is_water) & ~beam
    # The moss of the rock hangs before the lowest stones.
    is_moss = (y > 505) & (here[..., 1] > here[..., 2] + 40) & (here @ GREY < 150) & (x > 590)
    rgb[box(*QUAY)] = np.where((own & ~is_moss)[..., None], tall, here)


def raise_wall(rgb):
    left, top, right, bottom = COPING
    rgb[box(*COPING)] = rgb[box(left, WALL[1], right, WALL[1] + bottom - top)].copy()


def get_iron():
    """The boxes of the new rails."""
    bars = [(left, top, right, bottom) for left, right, _ in RAILS for top, bottom, _ in BARS]
    return bars + [(x, POST_TOP, x + 3, POST_FOOT) for *_, posts in RAILS for x in posts]


def go_on_with_rail(rgb, left, right, posts):
    for top, bottom, color in BARS:
        rgb[box(left, top, right, bottom)] = color
    for x in posts:
        rgb[box(x, POST_TOP, x + 3, POST_FOOT)] = IRON
        rgb[box(x, POST_TOP, x + 1, POST_FOOT)] = IRON_LIGHT
