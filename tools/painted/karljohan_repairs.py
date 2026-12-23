"""What the painter of Karl Johans gate got wrong, put right before the masks are made (see karljohan_painting.py). One lamp stood
on the roadway, one before the clock tower, the far ones had no head, and the tower of the Grand Hotel was a plain wall. Code
takes the lamps out, and sets the one good lamp again where they stand in life: on both pavements, a step behind the kerb. Places
are pixels of the sheet."""

import numpy as np
from PIL import Image

from city_masks import is_sky
from paint_over import box, copy_over, go_on, knit
from painted_pieces import GREY, grow
from street_lamps import cut_lamp, set_lamp, throw_shadow
from whole_painting import SHEET_TOP, clean

# The good lamp of the painting: the box of its arm, the column of its post, and the row of its foot.
GOOD_ARM, GOOD_POST, GOOD_FOOT = (655, 314, 709, 390), 663.5, 740
# Its post, from where leaves stand beside it, and its foot.
GOOD_STEM = [(660, 556, 667, 704), (659, 704, 670, 724), (657, 724, 671, 727), (656, 727, 673, 740)]
# The lamp that stands before the clock tower: the column of its post, and what of it stood before the houses.
OLD_POST, OLD_STEM, OLD_ARM = 967, (961, 394, 974, 704), (903, 326, 974, 394)
OLD_FOOT, OLD_SHADOW = (954, 704, 981, 749), (979, 732, 1018, 749)
# The plain stone of the hotel, and the row where its roof begins beside the tower.
HOTEL_STONE, HOTEL_TOP = 988, 456
# The green cap of the small tower, and where the one of the clock tower stands: its middle, its foot and how much bigger it is.
SMALL_CAP = (995, 358, 1017, 406)
CLOCK_CAP = 937, 394, 1.4

# What stands behind the old lamps: (left, top, right, bottom, from_left, from_top). Sky first, then the crowns of the limes.
BEHIND = [
    *(
        (655, 312, 710, 390, 715, 312),
        (655, 390, 674, 577, 700, 390),
        (673, 544, 699, 574, 703, 544),
    ),
    *(
        (673, 574, 685, 616, 700, 520),
        (664, 577, 674, 616, 710, 520),
        (664, 584, 688, 616, 636, 560),
    ),
    (655, 577, 667, 600, 642, 566),
    # The windows of the house with the dome, and of the one beside it, from the floor above.
    *((861, 597, 883, 625, 861, 561), (882, 597, 891, 614, 882, 558)),
]
CROWNS = [(674, 612, 683, 668), (655, 598, 672, 676)]
# Where walls and floors go on: (left, top, right, bottom, how), see go_on.
ACROSS = [
    (658, 693, 671, 722, 'mix'),
    *((877, 625, 884, 688, 882), (873, 686, 887, 697, 882), (873, 697, 887, 723, 'mix')),
    *((850, 645, 859, 694, 850), (849, 694, 860, 704, 'mix')),
    *((832, 664, 838, 688, 833), (832, 688, 838, 699, 'mix')),
    *((813, 645, 818, 681, 818), (812, 681, 818, 691, 'mix')),
    *((799, 662, 803, 678, 803), (799, 678, 803, 686, 'mix')),
]
# The hedge behind the old left lamp: its columns, the good ones between the first 2 limes, the rows there, and how much higher a
# column farther away lies.
HEDGE, GOOD_HEDGE, HEDGE_ROWS, HEDGE_RISE = (656, 673), (637, 644), (674, 701), 0.17
# The kerb goes on behind the foot of the left lamp, and the shadows of the old lamps go.
FLOOR = [
    (656, 722, 677, 742, 632, 735),
    (672, 727, 720, 740, 672, 741),
    *((873, 714, 922, 719, 926, 714), (886, 719, 922, 722, 926, 719)),
]

# The windows of the tower, copied from the hotel beside it: the box, the middle and the foot on the tower, and the size.
TOWER_WINDOWS = [
    ((1028, 500, 1056, 548), 942, 554, 0.76),
    ((1028, 555, 1056, 605), 942, 597, 0.76),
    ((1022, 621, 1056, 703), 942, 703, 1),
]
TOWER_STONE, STONE = (922, 520, 962, 590), (1019, 505, 1027, 550)


def repair(rgb, lamps):
    """lamps: where they stand (lights/karljohan.json). Gives the painting, and each
    lamp with its pixels and its glass."""
    own, glass = find_good_lamp(rgb)
    lamp = cut_lamp(rgb, own, glass, GOOD_POST, GOOD_FOOT)
    rgb = free_clock_tower(rgb)
    copy_over(rgb, BEHIND)
    knit(rgb, CROWNS)
    go_on(rgb, ACROSS)
    grow_hedge(rgb)
    copy_over(rgb, FLOOR)
    dress_tower(rgb)
    for place in lamps:
        throw_shadow(rgb, place['x'], place['foot'], place['size'])
    # A near lamp stands before a far one.
    from_far = sorted(lamps, key=lambda place: place['size'])
    return rgb, [
        (place, *set_lamp(rgb, lamp, place['x'], place['foot'], place['size'], place['side']))
        for place in from_far
    ]


def find_good_lamp(rgb):
    left, top, right, bottom = GOOD_ARM
    columns, rows = np.arange(rgb.shape[1]), np.arange(rgb.shape[0])[:, None] + SHEET_TOP
    light = rgb @ GREY / 255
    arm = (columns >= left) & (columns < right) & (rows < bottom) & ~is_sky(rgb, 40)
    beside = columns - GOOD_POST
    own = arm | (np.abs(beside) < 7) & (rows >= bottom) & ~is_sky(rgb, 40)
    own &= (rows >= top) & (rows < GOOD_STEM[0][1])
    for place in GOOD_STEM:
        own[box(*place)] = True
    glass = own & (light > 0.6) & (rows > 350) & (rows < 380)
    return own, glass


def grow_hedge(rgb):
    first, last = GOOD_HEDGE
    good, top, bottom = rgb.copy(), *HEDGE_ROWS
    there_and_back = [*range(first, last), *range(last, first, -1)]
    for column in range(*HEDGE):
        source = there_and_back[(column - HEDGE[0]) % len(there_and_back)]
        up = round((column - source) * HEDGE_RISE)
        here, there = (
            box(column, top - up, column + 1, bottom - up),
            box(source, top, source + 1, bottom),
        )
        rgb[here] = good[there]


def free_clock_tower(rgb):
    """Takes the lamp away from the clock tower, and gives the tower its green cap again."""
    clear = rgb.copy()
    # The tower and the hotel go on behind the post with the stones beside it.
    left, top, right, bottom = OLD_STEM
    clear[box(left, top, OLD_POST, bottom)] = rgb[box(left - 7, top, OLD_POST - 7, bottom)]
    clear[box(OLD_POST, top, right, bottom)] = rgb[box(HOTEL_STONE, top, HOTEL_STONE + 7, bottom)]
    sky = rgb[box(976, 340, 977, 341)]
    clear[box(OLD_POST, top, right, HOTEL_TOP)] = sky
    left, top, right, bottom = OLD_FOOT
    clear[box(*OLD_FOOT)] = rgb[box(1040, top, 1040 + right - left, bottom)]
    left, top, right, bottom = OLD_SHADOW
    clear[box(*OLD_SHADOW)] = rgb[box(1040, top, 1040 + right - left, bottom)]
    middle, foot, bigger = CLOCK_CAP
    # The eaves of the tower are the same on both sides.
    eaves = rgb[box(middle - 40, foot, middle, foot + 14)][:, ::-1]
    clear[box(middle, foot, middle + 40, foot + 14)] = np.where(
        is_sky(eaves, 40)[..., None], sky, eaves
    )
    clear[box(*OLD_ARM)] = sky
    half = rgb[box(*SMALL_CAP)]
    cap = np.concatenate([half, 0.92 * half[:, ::-1]], 1)
    is_cap = clean(~is_sky(half, 40), 3)
    is_cap = np.concatenate([is_cap, is_cap[:, ::-1]], 1)
    size = round(cap.shape[1] * bigger), round(cap.shape[0] * bigger)
    colors = grow(cap, is_cap, 4).astype(np.uint8)
    big = np.asarray(Image.fromarray(colors).resize(size, Image.LANCZOS), float)
    solid = np.asarray(Image.fromarray(is_cap).resize(size, Image.BICUBIC))
    start = middle - size[0] // 2
    place = box(start, foot - size[1], start + size[0], foot)
    clear[place] = np.where(solid[..., None], big, clear[place])
    return clear


def dress_tower(rgb):
    """The tower stands on the front of the hotel, so it has the same floors: a window with a balcony on each one, and a door
    under an awning. Its stone is a bit darker, so what is stone in the copy gets darker too."""
    darker = rgb[box(*TOWER_STONE)].mean((0, 1)) / rgb[box(*STONE)].mean((0, 1))
    parts = []
    for source, middle, foot, size in TOWER_WINDOWS:
        part = rgb[box(*source)]
        new = round(part.shape[1] * size), round(part.shape[0] * size)
        image = Image.fromarray(part.astype(np.uint8)).resize(new, Image.LANCZOS)
        colors = np.asarray(image, float)
        is_stone = (colors.min(-1) > 135)[..., None]
        colors = np.where(is_stone, colors * darker, colors)
        left = round(middle - new[0] / 2)
        parts.append((box(left, foot - new[1], left + new[0], foot), colors))
    for place, colors in parts:
        rgb[place] = colors
