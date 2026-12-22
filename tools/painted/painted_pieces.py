"""Cuts painted sheets into pieces on the pixel grid of the painted views. A sheet is a big picture with several things
on one flat green. A piece is one of them, in the size it has in the view. Its picture holds no colors but color numbers:
0 is empty, the others point into the palette of its group (see src/painted/engine/numbers.js). cut-view.py uses it."""

import json

import numpy as np
from PIL import Image

# The grid has 640 pixels across in "pixel" and 1280 in "fine".
UNITS = {'pixel': 1, 'fine': 2}
# A layer of the engine has 64 colors, and 0 is empty.
COLORS = 63
# The new columns past the edge of a wide strip start as a mirror of it, so nothing jumps there. Within this many
# columns the picture changes over to another part of the strip, so nobody sees the mirror.
SEAM = 12
# The color of the walk path in the drawn scenes.
PATH_COLOR = np.array([200, 172, 124])
GREY = np.array([0.3, 0.59, 0.11])


def to_lab(rgb):
    """Colors in Lab, where the same distance looks like the same step to the eye."""
    c = np.asarray(rgb, float) / 255
    c = np.where(c > 0.04045, ((c + 0.055) / 1.055) ** 2.4, c / 12.92)
    m = np.array([[0.4124, 0.3576, 0.1805], [0.2126, 0.7152, 0.0722], [0.0193, 0.1192, 0.9505]])
    xyz = c @ m.T / np.array([0.9505, 1, 1.089])
    f = np.where(xyz > 0.008856, np.cbrt(xyz), 7.787 * xyz + 16 / 116)
    lab = [116 * f[..., 1] - 16, 500 * (f[..., 0] - f[..., 1]), 200 * (f[..., 1] - f[..., 2])]
    return np.stack(lab, -1)


def shrink(mask):
    out = mask.copy()
    out[1:-1, 1:-1] &= mask[:-2, 1:-1] & mask[2:, 1:-1] & mask[1:-1, :-2] & mask[1:-1, 2:]
    return out


def grow(rgb, known, times):
    """The paint takes over the pixels around it, with the mean color of its nearest neighbors."""
    colors, known = rgb * known[..., None], known.copy()
    for _ in range(times):
        total, count = np.zeros_like(colors), np.zeros(known.shape)
        for axis, way in ((0, 1), (0, -1), (1, 1), (1, -1)):
            total += np.roll(colors, way, axis)
            count += np.roll(known, way, axis)
        new = ~known & (count > 0)
        colors[new] = total[new] / count[new][:, None]
        known |= new
    return np.where(known[..., None], colors, rgb)


class Sheet:
    """A painted sheet: its colors, and which pixels are paint. has_green: some things on it are green too, so only
    the pure green of the background counts as empty."""

    def __init__(self, path, has_green):
        self.rgb = np.array(Image.open(path).convert('RGB')).astype(float)
        r, g, b = (self.rgb[..., i] for i in range(3))
        most, least = (118, 185) if has_green else (60, 130)
        self.paint = ~((g - np.maximum(r, b) > most) & (g > least))
        # The outer pixels of the paint have some green in them: they count as paint, but give no color.
        self.clean = shrink(shrink(self.paint)) if has_green else shrink(self.paint)
        self.rgb = grow(self.rgb, self.clean, 5)


def resize(values, box, size):
    image = Image.fromarray(values.astype(np.float32))
    return np.array(image.resize(size, Image.BOX, box=box))


def cut(sheet, box, cell, share=0.5, size=None):
    """The mean of the clean paint under each pixel, and where enough paint is. cell: how many sheet pixels one pixel
    of the grid covers."""
    size = size or (round((box[2] - box[0]) / cell), round((box[3] - box[1]) / cell))
    solid = resize(sheet.paint * 1.0, box, size) >= share
    out, weight = np.zeros((size[1], size[0], 3)), np.zeros((size[1], size[0]))
    for mask, factor in ((sheet.clean, 1), (sheet.paint, 0.01)):
        weight += resize(mask * factor, box, size)
        for i in range(3):
            out[..., i] += resize(sheet.rgb[..., i] * mask * factor, box, size)
    out /= np.maximum(weight, 1e-9)[..., None]
    return np.clip(out.round(), 0, 255).astype(int), solid


def calm_greens(rgb):
    """Painted grass is more neon than the meadow of the drawn scenes, so its greens lose a bit of color."""
    r, g, b = rgb[..., 0], rgb[..., 1], rgb[..., 2]
    green = np.clip((g - np.maximum(r, b)) / 90, 0, 1)[..., None] * 0.2
    grey = (0.3 * r + 0.59 * g + 0.11 * b)[..., None]
    return np.round(rgb + (grey - rgb) * green).astype(int)


def take_out_green(rgb):
    """Dry wood and straw have no green: what the background left on thin twigs becomes brown."""
    r, g = rgb[..., 0], rgb[..., 1]
    light = rgb @ GREY
    wrong = (g > r + 3) | (r > g * 1.8)
    rgb[wrong] = np.round(light[wrong][:, None] * [1.25, 0.95, 0.68]).clip(0, 255).astype(int)
    return rgb


def dress_path(rgb, unit):
    """The sand of a path in the lower half goes most of the way to the path color of the drawn scenes, and grass hangs
    over its top edge, so it does not look drawn with a ruler."""
    red, green, blue = rgb[..., 0], rgb[..., 1], rgb[..., 2]
    sand = (red > 170) & (red > green * 1.15) & (green > blue * 1.1)
    sand[: rgb.shape[0] // 2] = False
    middle = np.median(rgb[sand], axis=0)
    rgb[sand] = np.clip(np.round(PATH_COLOR + (rgb[sand] - middle) * 1.5), 0, 255).astype(int)
    top = next(y for y in range(40 * unit, rgb.shape[0]) if sand[y].mean() > 0.8)
    hang = np.random.default_rng(5)
    for x in range(0, rgb.shape[1], 2):
        depth = hang.choice([0, 0, 1, 1, 2, 3]) * unit
        rgb[top : top + depth, x : x + 2] = rgb[top - 2 - depth : top - 2, x : x + 2]
    return rgb


def make_palette(colors, count):
    """k-means in Lab, so the steps look even to the eye. A fixed seed gives the same palette each time. Every color of
    it is one that was painted. From dark to light."""
    lab, rng = to_lab(colors), np.random.default_rng(7)
    weights = np.ones(len(colors))
    centers = [lab[rng.choice(len(lab), p=weights / weights.sum())]]
    for _ in range(count - 1):
        near = np.min([((lab - c) ** 2).sum(1) for c in centers], 0)
        centers.append(lab[rng.choice(len(lab), p=near / near.sum())])
    centers = np.array(centers)
    for _ in range(40):
        owner = ((lab[:, None] - centers[None]) ** 2).sum(2).argmin(1)
        for k in range(count):
            mine = owner == k
            if mine.any():
                centers[k] = np.average(lab[mine], 0, weights[mine])
    palette = [colors[((lab - center) ** 2).sum(1).argmin()] for center in centers]
    palette = np.unique(np.array(palette), axis=0)
    return palette[to_lab(palette)[:, 0].argsort()]


def make_group_palette(cuts):
    """The palette of the pieces of one group."""
    colors = np.concatenate([rgb[solid] for rgb, solid in cuts])
    few = np.random.default_rng(3).choice(len(colors), min(len(colors), 14000), replace=False)
    return make_palette(colors[few], min(COLORS, len(colors)))


def to_numbers(rgb, solid, palette):
    lab = to_lab(palette)
    near = [((to_lab(row)[:, None] - lab[None]) ** 2).sum(2).argmin(1) for row in rgb]
    return np.where(solid, np.stack(near) + 1, 0).astype(np.uint8)


def add_right(image, tones, spare, seam_width):
    """New columns after the right edge: a few mirrored ones, then a part of the strip that fits them. The change from
    one to the other goes along the pixels that differ least, from the top row to the bottom."""
    height, width = image.shape
    mirrored = image[:, ::-1][:, :spare]
    if spare <= seam_width * 2:
        return mirrored
    edge = tones[:, ::-1][:, :seam_width]
    starts = range(seam_width, width - spare - seam_width)
    costs = [((tones[:, s : s + seam_width] - edge) ** 2).sum() for s in starts]
    start = starts[int(np.argmin(costs))]
    part = image[:, start : start + spare]
    step = ((tones[:, start : start + seam_width] - edge) ** 2).sum(2)
    for y in range(1, height):
        above = np.pad(step[y - 1], 1, constant_values=np.inf)
        step[y] += np.minimum(np.minimum(above[:-2], above[1:-1]), above[2:])
    seam = np.zeros(height, int)
    seam[-1] = step[-1].argmin()
    for y in range(height - 2, -1, -1):
        low = max(0, seam[y + 1] - 1)
        seam[y] = low + step[y, low : seam[y + 1] + 2].argmin()
    return np.where(np.arange(spare) < seam[:, None], mirrored, part)


def widen(image, looks, spare, unit):
    """A strip with spare columns on both sides, for the camera that looks sideways. looks: the color of each number,
    to compare them."""
    tones = looks[image].astype(float)
    right = add_right(image, tones, spare, SEAM * unit)
    left = add_right(image[:, ::-1], tones[:, ::-1], spare, SEAM * unit)[:, ::-1]
    return np.hstack([left, image, right])


def cut_ripples(sheet, box, cell, spare, unit):
    """Painted water as 6 tones: the ripples against the water around them. The slow change from far to near, and the
    color, are the job of the engine."""
    rgb, _ = cut(sheet, box, cell / unit)
    light = to_lab(rgb)[..., 0]
    tones = np.digitize(light - np.median(light, axis=1, keepdims=True), [-3.5, -1.2, 2.5, 7, 14])
    looks = np.arange(7)[:, None] * 10
    return widen((tones + 1).astype(np.uint8), looks, spare * unit, unit)


def to_hex(color):
    return '#' + ''.join(f'{int(value):02x}' for value in color)


def write_pieces(folder, name, images, groups, palettes, spare):
    """All pieces packed into one picture, the highest first, and the list of their places and palettes."""
    width = max(1024, max(image.shape[1] for image in images.values()))
    canvas, places = np.zeros((4000, width), np.uint8), {}
    x = y = row = 0
    for piece, image in sorted(images.items(), key=lambda item: (-item[1].shape[0], item[0])):
        h, w = image.shape
        if x + w > width:
            x, y, row = 0, y + row, 0
        canvas[y : y + h, x : x + w] = image
        group = groups.get(piece, '')
        places[piece] = {'x': x, 'y': y, 'width': w, 'height': h, 'group': group}
        if piece in spare:
            places[piece]['spare'] = spare[piece]
        x, row = x + w, max(row, h)
    folder.mkdir(parents=True, exist_ok=True)
    picture = Image.fromarray(canvas[: y + row]).convert('RGB')
    # Without loss: each grey value is a color number.
    picture.save(folder / f'{name}.webp', lossless=True, quality=100, method=6)
    data = {'palettes': palettes, 'pieces': places}
    (folder / f'{name}.json').write_text(json.dumps(data), encoding='utf-8')
    print(folder.name, name, (folder / f'{name}.webp').stat().st_size // 1024, 'KB')
