"""Makes the face of the moon (public/globe/moon.webp) from 2 maps of NASA, once.

The maps are the CGI Moon Kit of NASA's Scientific Visualization Studio (https://svs.gsfc.nasa.gov/4720): the colors
that the Lunar Reconnaissance Orbiter saw, and the heights that it measured. They stay in tools/data/moon/, so a second
run loads nothing.

Only the side that looks at the Earth is in the file, as we see it, north up. It has 3 squares next to each other:
  1. the colors
  2. how steep the ground goes up to the east, grey is flat
  3. the same to the north

Run it from the project folder. It needs numpy and Pillow:
  python tools/build-moon.py
"""

import urllib.request
from pathlib import Path

import numpy as np
from PIL import Image

ROOT = Path(__file__).resolve().parents[1]
DATA = ROOT / 'tools' / 'data' / 'moon'
OUT = ROOT / 'public' / 'globe' / 'moon.webp'

SOURCE = 'https://assets.science.nasa.gov/content/dam/science/cds/svs/a000000/a004700/a004720'
COLORS, HEIGHTS = 'lroc_color_poles_4k.tif', 'ldem_16_uint.tif'
METERS_PER_STEP = 0.5
MOON_METERS = 1737400
SIZE = 768
# The moon fills so much of a square, the same number as in moon-shader.js.
FILL = 0.96
# A slope of 1 / STEEPEST is black or white.
STEEPEST = 2.5
QUALITY = 78


def read_map(name):
    path = DATA / name
    if not path.exists():
        path.parent.mkdir(parents=True, exist_ok=True)
        with urllib.request.urlopen(f'{SOURCE}/{name}', timeout=300) as answer:
            path.write_bytes(answer.read())
    return np.asarray(Image.open(path), dtype=np.float32)


def get_slopes(heights):
    """How much the ground goes up for each meter to the east, and to the north."""
    rows, columns = heights.shape
    meters = heights * METERS_PER_STEP
    north = np.pi / 2 - (np.arange(rows) + 0.5) * np.pi / rows
    step = np.pi / rows * MOON_METERS
    to_east = (np.roll(meters, -1, axis=1) - np.roll(meters, 1, axis=1)) / 2
    to_east /= step * np.maximum(0.05, np.cos(north))[:, None]
    to_north = -np.gradient(meters, axis=0) / step
    return to_east, to_north


def get_places():
    """The latitude and longitude of each point of the square. Beside the moon it is the nearest point of its edge."""
    across = ((np.arange(SIZE * 2) + 0.5) / SIZE - 1) / FILL
    x, y = np.meshgrid(across, -across)
    away = np.maximum(1, np.hypot(x, y) / 0.9995)
    x, y = x / away, y / away
    z = np.sqrt(1 - x * x - y * y)
    return np.arcsin(y), np.arctan2(x, z)


def look_up(picture, latitude, longitude):
    """The value of a map at each place, soft between its 4 nearest points."""
    rows, columns = picture.shape
    row = np.clip((0.5 - latitude / np.pi) * rows - 0.5, 0, rows - 1.001)
    column = (longitude / (2 * np.pi) + 0.5) * columns - 0.5
    r, c = np.floor(row).astype(int), np.floor(column).astype(int)
    down, right = row - r, column - c
    top = picture[r, c] * (1 - right) + picture[r, (c + 1) % columns] * right
    bottom = picture[r + 1, c] * (1 - right) + picture[r + 1, (c + 1) % columns] * right
    return top * (1 - down) + bottom * down


def draw(picture):
    """Each point of the file is the middle of 4 points, so nothing is jagged."""
    big = look_up(picture, *get_places())
    return big.reshape(SIZE, 2, SIZE, 2).mean(axis=(1, 3))


colors = read_map(COLORS)
face = np.stack([draw(colors[..., channel]) for channel in range(3)], axis=-1)
slopes = [128 + 127 * STEEPEST * draw(slope) for slope in get_slopes(read_map(HEIGHTS))]
squares = [face, *(np.repeat(slope[..., None], 3, axis=-1) for slope in slopes)]
picture = Image.fromarray(np.clip(np.round(np.hstack(squares)), 0, 255).astype(np.uint8))
picture.save(OUT, quality=QUALITY, method=6)
print(f'Wrote {OUT.name}: {picture.width} x {picture.height}, {OUT.stat().st_size // 1024} KB')
print('colors', face.min((0, 1)), face.max((0, 1)), 'slopes', [round(float(s.std()), 1) for s in slopes])
