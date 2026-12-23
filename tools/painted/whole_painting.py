"""Turns one big painting into what the engine of the whole paintings reads (src/painted/whole/): the picture, and its
masks. A mask says for each pixel what it is, how far away it lies, when snow covers it, and how the wind moves it.
make-whole.py uses it, with a list for each view (fjord_painting.py and the others). Places are in units: the picture
is always 640 x 360 units."""

import json

import numpy as np
from PIL import Image, ImageDraw, ImageFilter

from painted_pieces import GREY, grow

WIDTH, HEIGHT = 640, 360
# The same numbers as in src/painted/whole/kinds.js.
KINDS = [
    'sky',
    'water',
    'rock',
    'grass',
    'leaf',
    'needle',
    'built',
    'flower',
    'window',
    'sand',
    'wet_sand',
    'stream',
    'path',
    'bark',
    'cobbles',
    'crown',
    'twig',
    'near_leaf',
    'lit_leaf',
]
KIND = {name: number for number, name in enumerate(KINDS)}
# The same numbers as in src/painted/whole/floor.js.
NEAREST, FARTHEST = 0.15, 60
# The mask of the shore counts up to this many units.
SHORE_UNITS = 42
# The mask of a mirror counts up to this many units.
MIRROR_UNITS = 150
# The mask of a beach counts up to this many bottoms (see src/painted/whole/shaders/surf.js).
BEACH_REACH = 12
QUALITIES = {'fine': 2.4, 'pixel': 1}


def get_depth(away):
    return np.clip(np.log(np.asarray(away, float) / NEAREST) / np.log(FARTHEST / NEAREST), 0, 1)


def get_floor_away(row, horizon):
    """How far the level floor is at a row, the same as in src/painted/whole/floor.js."""
    return np.minimum(FARTHEST, (HEIGHT - horizon) / np.maximum(0.01, row - horizon))


def make_noise(shape, size_x, size_y, seed=1):
    """Soft random hills from 0 to 1. size: how many pixels lie between two of them."""
    rows, columns = shape
    random = np.random.default_rng(seed)
    points = random.random((int(rows / size_y) + 3, int(columns / size_x) + 3))
    y, x = np.arange(rows) / size_y, np.arange(columns) / size_x
    top, left = y.astype(int), x.astype(int)
    fy, fx = (y - top)[:, None], (x - left)[None]
    fy, fx = fy * fy * (3 - 2 * fy), fx * fx * (3 - 2 * fx)
    a, b = points[top][:, left], points[top][:, left + 1]
    c, d = points[top + 1][:, left], points[top + 1][:, left + 1]
    return (a * (1 - fx) + b * fx) * (1 - fy) + (c * (1 - fx) + d * fx) * fy


def blur(values, radius):
    """A soft mean around each pixel."""
    low, high = values.min(), max(values.max(), values.min() + 1e-6)
    image = Image.fromarray(((values - low) / (high - low) * 65535).astype(np.int32), 'I')
    # Pillow blurs only bytes, so the picture goes in 2 parts: a coarse one is enough for a mean.
    small = Image.fromarray((np.asarray(image) / 257).astype(np.uint8))
    return np.asarray(small.filter(ImageFilter.GaussianBlur(radius))) / 255 * (high - low) + low


def blur_inside(values, mask, radius):
    """A soft mean of the pixels in a mask, that does not see the others."""
    weight = blur(mask * 1.0, radius)
    return np.where(mask, blur(np.where(mask, values, 0), radius) / np.maximum(weight, 0.02), 0)


def widen(mask, pixels):
    image = Image.fromarray((mask * 255).astype(np.uint8))
    for _ in range(pixels):
        image = image.filter(ImageFilter.MaxFilter(3))
    return np.asarray(image) > 127


def narrow(mask, pixels):
    return ~widen(~mask, pixels)


def clean(mask, size):
    """Fills small holes and takes out small spots."""
    image = Image.fromarray((mask * 255).astype(np.uint8))
    return np.asarray(image.filter(ImageFilter.MedianFilter(size))) > 127


def get_distance_to(goal, most):
    """How many pixels it is from each pixel to the nearest one of the goal, up to most."""
    reached = goal.copy()
    total = np.zeros(goal.shape)
    for step in range(most):
        total += ~reached
        if step % 5 in (1, 3):
            reached = widen(reached, 1)
        else:
            out = reached.copy()
            for axis, way in ((0, 1), (0, -1), (1, 1), (1, -1)):
                out |= np.roll(reached, way, axis)
            reached = out
    return total


# The painting on its sheet of 1536 x 1024 has a black bar over it and under it. Its first and its last rows are dark
# from the bars.
SHEET_TOP = 78


def cut_frame(sheet):
    rgb = sheet[SHEET_TOP : SHEET_TOP + 864].copy()
    go_on_to_the_edge(rgb[::-1], 3)
    go_on_to_the_edge(rgb, 4)
    return rgb


def go_on_to_the_edge(rgb, first):
    """Paints the rows over the first good one: each line of a roof, a wall or a floor goes on in its own direction. A mirror
    would bend it into a zigzag."""
    reach, step = 8, 4
    row, below = (rgb[i].astype(float) for i in (first, first + step))
    columns = np.arange(len(row))
    shifts = np.arange(-reach, reach + 1)
    wrong = []
    for shift in shifts:
        off = np.abs(row - below[np.clip(columns + shift, 0, len(row) - 1)]).sum(-1)
        wrong.append(np.convolve(off, np.ones(25), 'same') + 60 * abs(shift))
    slant = shifts[np.argmin(wrong, 0)] / step
    for out in range(1, first + 1):
        rgb[first - out] = rgb[
            first, np.clip(np.round(columns + out * slant), 0, len(row) - 1).astype(int)
        ]


def unmix_edges(rgb, behind):
    """At its edge to the sky, the land has pixels with sky in them. The sky goes out of them, or a blue line would
    stand there in the evening. What has no sky in it stays: a white rim of a roof, or a thin dark one."""
    land = ~behind
    solid = narrow(land, 2)
    edge = land & ~solid
    inner, sky = grow(rgb, solid, 4)[edge], grow(rgb, ~widen(land, 2), 6)[edge]
    own = rgb[edge]
    # The sky is bluer than the land, so the blue tells how much of it a pixel has.
    blue, inner_blue, sky_blue = (color[:, 2] - color[:, 0] for color in (own, inner, sky))
    differs = sky_blue - inner_blue
    share = np.where(differs > 20, (blue - inner_blue) / np.maximum(differs, 20), 1)
    share = np.clip(share, 0, 1)[:, None]
    without = own - share * (sky - inner)
    mostly_sky = np.clip((share - 0.25) / 0.25, 0, 1)
    fixed = rgb.copy()
    fixed[edge] = np.clip(without + (inner - without) * mostly_sky, 0, 255)
    return fixed


# When snow covers each kind of thing, before its light and its place count: 0 is the first, and over 1.2 is never.
SNOW_START = {
    'rock': 0.86,
    'grass': 0.12,
    'leaf': 0.3,
    'crown': 0.3,
    'near_leaf': 0.3,
    'twig': 0.4,
    'needle': 0.42,
    'built': 0.6,
    'flower': 0.2,
    'path': 0.45,
    'cobbles': 0.45,
    'bark': 0.75,
    'sand': 0.05,
    'wet_sand': 2,
    'water': 3,
    'stream': 3,
    'window': 3,
    'lit_leaf': 3,
}


class Painting:
    """One painting of 1536 x 864 pixels, and what its list says about it."""

    def __init__(self, rgb):
        self.rgb = rgb.astype(float)
        self.shape = rgb.shape[:2]
        self.unit = self.shape[1] / WIDTH
        self.light = self.rgb @ GREY / 255
        rows, columns = np.mgrid[: self.shape[0], : self.shape[1]]
        self.x, self.y = (columns + 0.5) / self.unit, (rows + 0.5) / self.unit
        self.kind = np.full(self.shape, KIND['rock'], np.uint8)
        self.away = np.ones(self.shape)
        self.sway = np.zeros(self.shape)
        self.turn = np.zeros(self.shape)
        self.snow_late = np.zeros(self.shape)
        # How much a wall looks to the left, from 0 to 1, where plants before it hide that. Under 0: the painted light tells it.
        self.face = np.full(self.shape, -1.0)
        self.air = None
        # The boughs of bare trees that code drew before far land.
        self.boughs = np.zeros(self.shape, bool)
        # The color and the strength of the light in a window (see city_windows.py), under 0 for all else.
        self.glow = np.full(self.shape, -1.0)

    def area(self, *points):
        """The pixels inside a shape: a list of (x, y) in units."""
        image = Image.new('L', self.shape[::-1])
        ImageDraw.Draw(image).polygon([(x * self.unit, y * self.unit) for x, y in points], fill=255)
        return np.asarray(image) > 127

    def on_sheet(self, *points):
        """The same, in pixels of the sheet, as a picture viewer shows them."""
        return self.area(*[(x / self.unit, (y - SHEET_TOP) / self.unit) for x, y in points])

    def flood(self, *starts, step=26, inside=None):
        """The pixels of about the same color, from some places on: each step to a neighbor is small."""
        image = Image.fromarray(self.rgb.astype(np.uint8))
        if inside is not None:
            image = Image.fromarray(
                np.where(inside[..., None], self.rgb, [255, 0, 255]).astype(np.uint8)
            )
        found = np.zeros(self.shape, bool)
        for x, y in starts:
            copy = image.copy()
            ImageDraw.floodfill(
                copy, (int(x * self.unit), int(y * self.unit)), (255, 0, 254), thresh=step
            )
            found |= (np.asarray(copy) == [255, 0, 254]).all(-1)
        return found

    @property
    def greens(self):
        r, g, b = (self.rgb[..., i] for i in range(3))
        return (g > r * 0.98) & (g > b * 1.14)

    def set(self, mask, kind):
        self.kind[mask] = KIND[kind]

    def has(self, *kinds):
        return np.isin(self.kind, [KIND[kind] for kind in kinds])

    def fill_from_around(self, mask, softness=6):
        """Paints over a part with the colors around it: foam on water, a bird, a line of the sky at an edge."""
        known = ~mask
        filled = grow(self.rgb, known, 160)
        soft = np.stack([blur(filled[..., i], softness) for i in range(3)], -1)
        self.rgb = np.where(mask[..., None], soft, self.rgb)
        self.light = self.rgb @ GREY / 255

    def take_out_dots(self, mask):
        """Single bright pixels, that would look like holes: each one takes the middle color of its neighbors."""
        image = Image.fromarray(self.rgb.astype(np.uint8)).filter(ImageFilter.MedianFilter(5))
        self.rgb = np.where((mask & (self.light > 0.88))[..., None], np.asarray(image), self.rgb)
        self.light = self.rgb @ GREY / 255

    def fix_edges(self, behind):
        self.rgb = unmix_edges(self.rgb, behind)
        self.light = self.rgb @ GREY / 255

    def stand_on_floor(self, mask, horizon):
        """Things that rise from the floor are as far away as their foot: the lowest pixel of each column."""
        columns = np.where(mask.any(0))[0]
        feet = self.shape[0] - 1 - mask[::-1].argmax(0)[columns]
        rows = np.maximum((feet + 0.5) / self.unit, horizon + 0.5)
        # A bush or a hole must not make one column jump to another depth.
        size = max(3, round(5 * self.unit)) | 1
        padded = np.pad(rows, size // 2, mode='edge')
        rows = np.median(np.lib.stride_tricks.sliding_window_view(padded, size), -1)
        away = np.zeros(self.shape[1])
        away[columns] = get_floor_away(rows, horizon)
        self.away = np.where(mask, away[None], self.away)

    def lay_floor(self, mask, horizon):
        self.away = np.where(mask, get_floor_away(self.y, horizon), self.away)

    def fill_distances(self, mask):
        """What has no distance yet (0) gets the one next to it."""
        known = mask & (self.away > 0)
        filled = grow(np.repeat(self.away[..., None], 3, -1), known, 300)[..., 0]
        self.away = np.where(mask, np.where(filled > 0, filled, 1), self.away)

    def soften_distances(self, mask, units):
        """Lets the distances of a part run into each other over some units."""
        soft = np.exp(blur_inside(np.log(np.maximum(self.away, 0.01)), mask, units * self.unit))
        self.away = np.where(mask, soft, self.away)

    def measure_beach(self, floor, sea, horizon):
        """How far each pixel of the floor is from the water line, seen from above: out at sea or up the sand. The
        engine reads it from 2 bytes (see src/painted/whole/shaders/surf.js)."""
        away = get_floor_away(self.y, horizon)
        across = (self.x - WIDTH / 2) / (HEIGHT - horizon) * away
        # The sea lies left of the sand, so each row has one place where the water ends.
        rows = np.where((floor & sea).any(1) & (self.y[:, 0] > horizon + 1))[0]
        ends = self.shape[1] - 1 - (floor & sea)[rows, ::-1].argmax(1)
        steps = np.log(away[rows, 0])[::-1]
        # Small bays would give the waves sharp corners, so the line is drawn softer.
        far = np.linspace(steps[0], steps[-1], 400)
        line = np.interp(far, steps, across[rows, ends][::-1])
        weight = np.exp(-(((far[:, None] - far[None]) / 0.14) ** 2) / 2)
        line = (weight @ line) / weight.sum(1)
        # Under the lower edge of the picture it goes on toward us. If it ended there, the waves would turn around its end.
        near = np.linspace(1, -5, 80)[1:]
        points = np.concatenate(
            [
                np.stack([line, np.exp(far)], -1),
                np.stack([line[0] + 1.1 * (near - 1), near], -1),
            ]
        )
        sea = across < np.interp(np.log(away), far, line)
        # Every 3rd pixel is enough: the distance changes evenly between them.
        small = [a[::3, ::3] for a in (across, away)]
        near = np.full(small[0].shape, 99.0)
        for x, z in points:
            near = np.minimum(near, np.hypot(small[0] - x, small[1] - z))
        image = Image.fromarray(near.astype(np.float32), 'F').resize(
            self.shape[::-1], Image.BICUBIC
        )
        shore = np.clip(
            np.where(sea, 1, -1) * np.asarray(image) / (2 * BEACH_REACH) + 0.5, 0, 0.9999
        )
        whole = np.floor(shore * 256)
        self.sway = np.where(floor, whole / 255, self.sway)
        self.turn = np.where(floor, np.floor((shore * 256 - whole) * 256) / 255, self.turn)

    def measure_mirror(self, floor, water, ignored, horizon, soft=0):
        """How far each pixel of calm water and of wet stones is under the foot of what mirrors in it: the lowest thing
        over it. The shader (src/painted/whole/shaders/harbour.js) looks up from there. ignored: ropes and posts before
        the water. Stones with water behind them mirror what is far away, so there the horizon is the foot. soft: over so many
        pixels the feet beside each other run together, or the mirror has a seam where the shore makes a step."""
        rows = np.arange(self.shape[0])[:, None]
        foot = np.zeros(self.shape)
        for own, others in ((water, water | ignored), (floor, floor)):
            # The last row over each pixel that is not part of the same surface.
            last = np.maximum.accumulate(np.where(others, -1, rows), 0)
            foot = np.where(own, last + 1, foot)
        behind = np.take_along_axis(water, np.clip(foot.astype(int) - 1, 0, None), 0)
        foot = np.where(floor & behind, horizon * self.unit, foot)
        if soft:
            foot = np.where(water, np.minimum(blur_inside(foot, water, soft), rows), foot)
        under = np.clip((rows - foot) / self.unit / MIRROR_UNITS, 0, 1)
        self.sway = np.where(floor | water, under, self.sway)

    def add_air(self, color, bare_color, share):
        """Lays air of one color over the picture, and later of another one over the bare picture. share: how much of
        it, from 0 to 1."""
        self.air = bare_color, share[..., None]
        self.rgb = self.rgb + (color - self.rgb) * share[..., None]
        self.light = self.rgb @ GREY / 255

    def get_snow_times(self):
        """When snow covers each pixel: from 0 (the first flakes) to 1, and over 1 for never. It lies on what looks up:
        painted light comes from above too."""
        mean = blur(self.light, 16 * self.unit)
        light = np.clip(0.5 + (self.light - mean) * 2.2, 0, 1)
        # A ledge is light, and what is right under it is dark: 2 and 5 units below, a bit to both sides.
        soft = blur(light, 0.5 * self.unit)
        below = np.minimum(
            np.roll(soft, -round(2 * self.unit), 0), np.roll(soft, -round(5 * self.unit), 0)
        )
        ledge = np.clip((soft - below) * 2.6, 0, 1)
        above = np.roll(self.away, round(self.unit), 0)
        above[: round(self.unit)] = self.away[: round(self.unit)]
        is_top = above > self.away * 1.06
        start = np.zeros(self.shape)
        for kind, value in SNOW_START.items():
            start[self.has(kind)] = value
        patches = 0.7 * make_noise(self.shape, 21 * self.unit, 9 * self.unit, 5)
        patches += 0.3 * make_noise(self.shape, 5 * self.unit, 3 * self.unit, 6)
        score = 0.4 * light + 0.6 * ledge + 0.4 * is_top
        times = start + 0.75 - score + 0.4 * (patches - 0.5) + self.snow_late
        # None lies in the sky, and one number for all of it makes a small file.
        times[self.has('sky')] = 1.2
        # Few steps and no loose pixels make a small file. The shader spreads the steps over single pixels again.
        steps = np.round(np.clip(times, 0.04, 1.2) * 25).astype(np.uint8)
        return np.asarray(Image.fromarray(steps).filter(ImageFilter.MedianFilter(3))) / 25

    def get_faces(self):
        """How much each pixel looks to the left, where the light of the painter comes from: 1, or to the right: 0. Big
        shapes count, not each leaf."""
        faces = np.full(self.shape, 0.5)
        for kinds in (
            ['rock', 'path', 'built', 'bark', 'sand'],
            ['grass', 'flower', 'leaf', 'near_leaf', 'crown', 'twig', 'needle'],
        ):
            mask = self.has(*kinds)
            if not mask.any():
                continue
            mean = blur_inside(self.light, mask, 3.2 * self.unit)
            wide = blur_inside(self.light, mask, 60 * self.unit)
            faces = np.where(mask, np.clip(0.5 + (mean - wide) * 2.6, 0, 1), faces)
        faces = np.where(self.face >= 0, self.face, faces)
        return np.round(faces * 14) / 14

    def write(self, folder, bare=None):
        """bare: the colors of the same picture with no leaves. Snow lies on that one."""
        if bare is not None:
            if self.air is not None:
                color, share = self.air
                bare = bare + (color - bare) * share
            self.light = bare @ GREY / 255
        snow = self.get_snow_times()
        self.light = self.rgb @ GREY / 255
        is_water = self.has('water', 'stream')
        faces = self.get_faces()
        masks = {
            'mask': [self.kind / 255, get_depth(self.away), snow / 1.2],
            'more': [
                self.sway,
                self.turn,
                np.where(self.glow >= 0, self.glow, np.where(is_water, 0, faces)),
            ],
        }
        for quality, unit in QUALITIES.items():
            size = round(WIDTH * unit), round(HEIGHT * unit)
            target = folder / quality
            target.mkdir(parents=True, exist_ok=True)
            save_painting(self.rgb, size, target / 'painting.webp')
            if bare is not None:
                save_painting(bare, size, target / 'bare.webp')
            for name, layers in masks.items():
                image = Image.fromarray(
                    np.stack([np.round(np.clip(a, 0, 1) * 255) for a in layers], -1).astype(
                        np.uint8
                    )
                )
                image.resize(size, Image.NEAREST).save(
                    target / f'{name}.webp', lossless=True, method=6, exact=True
                )


def set_across(p, stream):
    """How far a pixel of the stream is from its left bank to its right one, and how white the painter made it."""
    for row in range(p.shape[0]):
        columns = np.where(stream[row])[0]
        if len(columns) == 0:
            continue
        for part in np.split(columns, np.where(np.diff(columns) > 30)[0] + 1):
            p.sway[row, part] = (part - part[0] + 1) / (len(part) + 1)
    p.turn[stream] = np.clip((p.light - 0.5) / 0.38, 0, 1)[stream]


def save_painting(rgb, size, path):
    image = Image.fromarray(np.clip(rgb, 0, 255).astype(np.uint8))
    if image.size != size:
        # The coarse picture: the mean of each block, with its light and shade a bit stronger again.
        image = image.resize(size, Image.BOX).filter(ImageFilter.UnsharpMask(1, 90, 0))
    image.save(path, quality=90, method=6)


def cut_sprite(rgb, box, unit, has_green=False, middle=None):
    """One thing on flat green, as colors with a clear edge. A sheet of green plants has a pink background instead.
    unit: how many pixels of the sheet make one unit. has_green: the thing has green parts of its own. middle: the column of the sheet where it stands, when that is not
    the middle of its box, like for an arm that points. Gives the picture, its middle from 0 (left) to 1, and where it
    lies on its sheet: its middle and its foot, in units of a painting, for a piece that was painted at its place."""
    fine = QUALITIES['fine']
    left, top, right, bottom = box
    part = rgb[top:bottom, left:right].astype(float)
    r, g, b = (part[..., i] for i in range(3))
    most = np.maximum(r, b)
    if rgb[0, 0, 0] > 128:
        pink = np.minimum(r, b) - g
        solid = pink < 62
        # The edge of a leaf has some of the background in it: that pink goes.
        part -= np.clip(np.minimum(r, b) - g * 1.04 - 4, 0, None)[..., None] * [1, 0, 1]
    elif has_green:
        solid = ~widen((g > 185) & (g - most > 118), 1)
        # Next to the background, some of its green is in the colors.
        edge = widen(~solid, 5)
        part[..., 1] = np.where(edge, np.minimum(g, most * 1.04 + 4), g)
    else:
        solid = ~((g > 96) & (g - most > 62))
        # A thin rope has some of the background in it: that green goes.
        part[..., 1] = np.minimum(g, most * 1.04 + 4)
    rows, columns = np.where(solid.any(1))[0], np.where(solid.any(0))[0]
    if len(rows) == 0:
        raise ValueError(f'There is nothing in the box {box}')
    window = slice(rows[0], rows[-1] + 1), slice(columns[0], columns[-1] + 1)
    solid = solid[window]
    colors = grow(part[window], solid, 8)
    size = max(1, round(solid.shape[1] * fine / unit)), max(1, round(solid.shape[0] * fine / unit))
    image = Image.fromarray(np.clip(colors, 0, 255).astype(np.uint8)).resize(size, Image.LANCZOS)
    alpha = Image.fromarray((solid * 255).astype(np.uint8)).resize(size, Image.LANCZOS)
    image.putalpha(alpha)
    first, last = left + columns[0], left + columns[-1] + 1
    place = (first + last) / 2 / fine, (top + rows[-1] + 1 - SHEET_TOP) / fine
    return image, 0.5 if middle is None else (middle - first) / (last - first), place


def pack_sprites(sprites, folder):
    """Lays all sprites in one sheet, with room between them, and writes the list of their places. sprites: a picture,
    how many times more pixels it has than it needs at its size 1, for one that can come close, its middle and its place."""
    images = {name: image for name, (image, *_) in sprites.items()}
    units = {name: QUALITIES['fine'] * more for name, (_, more, *_) in sprites.items()}
    order = sorted(images, key=lambda name: -images[name].height)
    width = max(1024, max((image.width for image in images.values()), default=0) + 4)
    x, y, row, places = 2, 2, 0, {}
    for name in order:
        image = images[name]
        if x + image.width + 4 > width:
            x, y, row = 2, y + row + 4, 0
        places[name] = (x, y)
        x, row = x + image.width + 4, max(row, image.height)
    sheet = Image.new('RGBA', (width, y + row + 2))
    for name, place in places.items():
        sheet.paste(images[name], place)
    pieces = {
        name: {
            'x': places[name][0],
            'y': places[name][1],
            'width': images[name].width,
            'height': images[name].height,
            'unit': units[name],
            'middle': round(sprites[name][2], 3),
            'place': [round(value, 2) for value in sprites[name][3]],
            # How tall it is in the picture, as painted.
            'units': round(images[name].height / units[name], 2),
        }
        for name in images
    }
    for quality in QUALITIES:
        # The graphics card makes the sprites smaller for the coarse picture.
        sheet.save(folder / quality / 'sprites.webp', quality=92, method=6, exact=True)
        text = json.dumps({'pieces': pieces}, indent=2) + '\n'
        (folder / quality / 'sprites.json').write_text(text, encoding='utf-8', newline='\n')
