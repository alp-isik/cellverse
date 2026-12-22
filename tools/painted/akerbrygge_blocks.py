"""The city blocks right of the City Hall, as they stand there: 4 plain blocks of red and brown brick with even windows and
flat roofs, 2 modern roofs behind them, and dark trees up to the rampart. The painting has a row of old town houses in
that place, so this paints over them, in the summer picture and in the bare one. Places are pixels of the sheet."""

from dataclasses import dataclass

import numpy as np
from PIL import Image, ImageDraw

from city_windows import OFFICE, Wall
from whole_painting import SHEET_TOP, make_noise

# The part that gets new: left, top, right, bottom. The clock tower ends at its left.
AREA = 681, 446, 1058, 512
GROUND = 511
FLOOR, STEP = 7.4, 6.4
# Each pixel of the drawing has this many smaller ones, so an edge can lie between 2 pixels.
FINER = 4


@dataclass
class Block:
    left: float
    top: float
    right: float
    brick: tuple
    # Its right side lies in the shade.
    side: float = 9

    def get_columns(self):
        count = int((self.right - self.side - self.left - 4) // STEP)
        start = self.left + (self.right - self.side - self.left - count * STEP) / 2 + 1.5
        return [(start + i * STEP, start + i * STEP + 3.4) for i in range(count)]

    def get_rows(self):
        count = int((GROUND - 8 - self.top) // FLOOR)
        return [(self.top + 4 + i * FLOOR, self.top + 8.2 + i * FLOOR) for i in range(count)]


BLOCKS = [
    Block(683, 456.5, 775, (134, 78, 62)),
    Block(781, 452.5, 868, (106, 70, 60)),
    Block(879, 460.5, 941, (140, 84, 66), 7),
    Block(947, 465.5, 1001, (114, 74, 62), 7),
]
# The modern roofs behind: left, top, right.
ROOFS = [(764, 448.5, 794), (858, 450.5, 892)]
# The dark trees come from the ones on the rampart: from which column to which one, and how far they move.
DARK_TREES = [(1070, 1204, -68, 23), (1070, 1204, -98, 34)]
STREET_TREES = [
    692,
    710,
    728,
    746,
    763,
    785,
    803,
    821,
    853,
    869,
    886,
    910,
    925,
    940,
    970,
    991,
    1050,
]
BIG_TREES = [1010, 1022, 1034, 1045]
# The masts of the boats stand before the houses: the column, its first row, and how wide.
MASTS = [
    *(
        (728, 491, 2),
        (765, 484, 1.6),
        (793, 490, 2),
        (804, 492, 1.4),
        (816, 480, 2),
        (831, 494, 1.4),
    ),
    *(
        (842, 480, 2),
        (860, 482, 2.4),
        (896, 494, 1.4),
        (901, 480, 2),
        (917, 482, 2.4),
        (933, 494, 1.4),
    ),
    *((950, 480, 2), (962, 492, 2), (981, 478, 1.8), (1024, 475, 2.2), (1042, 476, 2)),
]
WALLS = [Wall(OFFICE, block.get_columns(), block.get_rows(), far=0.35, snaps=0) for block in BLOCKS]


def get_block_area(s):
    """The pixels of the blocks and of the roofs behind them."""
    boxes = [(block.left, block.top - 3, block.right, GROUND) for block in BLOCKS]
    return s.boxes(*boxes, *[(left, top, right, top + 12) for left, top, right in ROOFS])


def draw_blocks():
    """The blocks on their own: colors and how much of each pixel they cover."""
    left, top, right, bottom = AREA
    size = (right - left) * FINER, (bottom - top) * FINER
    image, cover = Image.new('RGB', size), Image.new('L', size)
    draw, solid = ImageDraw.Draw(image), ImageDraw.Draw(cover)

    def fill(x0, y0, x1, y1, color):
        box = [
            (x0 - left) * FINER,
            (y0 - top) * FINER,
            (x1 - left) * FINER - 1,
            (y1 - top) * FINER - 1,
        ]
        draw.rectangle(box, fill=tuple(round(value) for value in color))
        solid.rectangle(box, fill=255)

    for x0, y0, x1 in ROOFS:
        fill(x0, y0, x1, y0 + 12, (120, 146, 166))
        fill(x0, y0, x1, y0 + 1.6, (176, 184, 190))
        for x in range(x0 + 5, x1, 6):
            fill(x, y0 + 1.6, x + 0.8, y0 + 12, (92, 108, 122))
    for block in BLOCKS:
        brick = np.array(block.brick)
        corner = block.right - block.side
        fill(block.left, block.top, corner, GROUND, brick)
        fill(corner, block.top, block.right, GROUND, brick * 0.66)
        # The house of the lift on the roof, and the edge of the flat roof.
        middle = block.left + (corner - block.left) * 0.58
        fill(middle, block.top - 3, middle + 13, block.top, brick * 0.8)
        fill(block.left - 0.5, block.top - 0.4, corner, block.top + 1, (172, 164, 154))
        fill(corner, block.top - 0.4, block.right, block.top + 1, (116, 112, 110))
        for y0, y1 in block.get_rows():
            for x0, x1 in block.get_columns():
                fill(x0 - 0.7, y0 - 0.7, x1 + 0.7, y1 + 1, np.minimum(255, brick * 0.6 + 88))
                fill(x0, y0, x1, y1, (44, 54, 66))
                fill(x0, y0, x0 + 1.2, y0 + 1.6, (92, 116, 134))
            x0 = corner + block.side / 2 - 1.2
            fill(x0, y0, x0 + 2.2, y1, (36, 42, 52))
        # The ground floor is of pale stone.
        fill(block.left, GROUND - 6, corner, GROUND, (150, 138, 126))
        fill(corner, GROUND - 6, block.right, GROUND, (104, 98, 94))
    small = right - left, bottom - top
    return [np.asarray(layer.resize(small, Image.BOX), float) for layer in (image, cover)]


def draw_bare_trees():
    """The street trees with no leaves, as shade: 1 is no twig."""
    left, top, right, bottom = AREA
    image = Image.new('L', ((right - left) * FINER, (bottom - top) * FINER), 255)
    draw = ImageDraw.Draw(image)
    random = np.random.default_rng(5)

    def grow_branch(x, y, angle, long, wide):
        to = x + np.sin(angle) * long, y - np.cos(angle) * long
        draw.line([(x, y), to], fill=round(max(0, 90 - 12 * wide)), width=max(1, round(wide)))
        if long < 5:
            return
        for lean in (-0.5, 0.08, 0.55):
            grow_branch(*to, angle + lean + random.normal(0, 0.14), long * 0.72, wide * 0.62)

    foot = (GROUND - top) * FINER
    for middle in STREET_TREES:
        grow_branch((middle - left) * FINER, foot, random.normal(0, 0.05), 34, 7)
    for middle in BIG_TREES:
        grow_branch((middle - left) * FINER, foot, random.normal(0, 0.05), 62, 13)
    return np.asarray(image.resize((right - left, bottom - top), Image.BOX), float) / 255


def paint_blocks(summer, bare):
    """Gives both paintings with the true blocks. They are cut out of their sheets: row 0 is SHEET_TOP."""
    left, top, right, bottom = AREA
    window = np.s_[top - SHEET_TOP : bottom - SHEET_TOP, left:right]
    y, x = np.mgrid[top:bottom, left:right]
    colors, cover = draw_blocks()
    grain = 1 + 0.16 * (make_noise(cover.shape, 2.2, 1.4, 21) - 0.5)
    colors, cover = colors * grain[..., None], cover[..., None] / 255
    twigs = draw_bare_trees()[..., None]
    out = []
    for painting, is_bare in ((summer, False), (bare, True)):
        whole = painting.astype(float)
        old = whole[window].copy()
        new = get_hill(whole, x, y)
        if not is_bare:
            add_dark_trees(new, whole)
        new = new * (1 - cover) + colors * cover
        if is_bare:
            new = new * twigs + np.array([80, 62, 52]) * (1 - twigs)
            stays = y >= GROUND
        else:
            r, g, b = (old[..., i] for i in range(3))
            stays = (g > r + 14) & (g > b + 34) & (y > 484) | (y > 504)
        # An uneven edge, so nothing ends on a straight line.
        stays |= x > right - 14 + 12 * make_noise(x.shape, 5, 4, 8)
        new[stays] = old[stays]
        for column, first, wide in MASTS:
            new[(np.abs(x + 0.5 - column) < wide / 2 + 0.3) & (y >= first)] = 214, 218, 222
        # The clock tower stands before them.
        tower = x < 685
        new[tower & (y > 473)] = old[tower & (y > 473)]
        whole[window] = new
        out.append(whole)
    return out


def get_hill(painting, x, y):
    """The wooded hill goes on behind the houses, from the part of it that has no sky and no roof."""
    row = 441 + (y - AREA[1]) % 7
    column = 868 + (x + 37 * ((y - AREA[1]) // 7)) % 185
    return painting[row - SHEET_TOP, column].copy()


def add_dark_trees(new, painting):
    """The dark trees between the last block and the rampart, from the light ones on the rampart."""
    left, top, right, bottom = AREA
    y, x = np.mgrid[top:bottom, left:right]
    new[(x > 1000) & (y > 482)] = 34, 62, 44
    for first, last, across, down in DARK_TREES:
        for row in range(top, min(bottom, 474 + down)):
            line = painting[row - down - SHEET_TOP, first:last]
            place = np.arange(first, last) + across - left
            own = (line[:, 1] > line[:, 2] + 34) & (place >= 0) & (place < right - left)
            new[row - top, place[own]] = line[own] * 0.58
