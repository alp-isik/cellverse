"""Makes the map that gives Sentinel-2 the tone of NASA (public/globe/tone.webp), once.

Both maps show the same land, but one is greener here and darker there. This map holds the difference for each place, soft, so the
shader can add it, and the finest land has the same tone as the coarser land around it. It is 0.5 + the difference of land * 1.5.

It asks tiles.maps.eox.at for 16 pictures of the whole world (Sentinel-2 cloudless of 2016, CC BY 4.0), and keeps them in
tools/data/, so a second run asks for nothing. The colors are worked out as in likeNasa in earth-shader.js: change both together.

Run it from the project folder, after build-earth.py. It needs numpy and Pillow:
  python tools/build-tone.py
"""

import math
import urllib.request
from pathlib import Path

import numpy as np
from PIL import Image

ROOT = Path(__file__).resolve().parents[1]
DATA = ROOT / 'tools' / 'data' / 'deep'
MAP = ROOT / 'public' / 'globe' / 'earth.webp'
OUT = ROOT / 'public' / 'globe' / 'tone.webp'

SERVICE = 'https://tiles.maps.eox.at/wms?service=WMS&version=1.1.1&request=GetMap&layers=s2cloudless_3857&styles='
HALF_WORLD = 20037508.342789
PARTS, PART = 4, 1024
SIZE = (2048, 1024)
# In pixels of the result, which has 6 for each degree.
SOFT = 1.2
STRENGTH = 1.5


def load_part(row, column):
    path = DATA / f'{row}-{column}.jpg'
    if not path.exists():
        path.parent.mkdir(parents=True, exist_ok=True)
        side = 2 * HALF_WORLD / PARTS
        west, north = column * side - HALF_WORLD, HALF_WORLD - row * side
        box = f'{west},{north - side},{west + side},{north}'
        url = f'{SERVICE}&srs=EPSG:900913&bbox={box}&width={PART}&height={PART}&format=image/jpeg'
        with urllib.request.urlopen(url, timeout=60) as answer:
            path.write_bytes(answer.read())
    return Image.open(path).convert('RGB')


def load_deep(rows, columns):
    """The world of Sentinel-2 with the same number of degrees in each row."""
    world = Image.new('RGB', (PARTS * PART, PARTS * PART))
    for row in range(PARTS):
        for column in range(PARTS):
            world.paste(load_part(row, column), (column * PART, row * PART))
    world = np.asarray(world.resize((columns, PARTS * PART), Image.Resampling.BOX), dtype=np.float32) / 255
    latitude = np.radians(90 - (np.arange(rows) + 0.5) * 180 / rows)
    down = (0.5 - np.arcsinh(np.tan(latitude)) / (2 * np.pi)) * world.shape[0] - 0.5
    is_inside = (down > 0) & (down < world.shape[0] - 1)
    down = np.clip(down, 0, world.shape[0] - 2)
    first = down.astype(int)
    share = (down - first)[:, None, None]
    return world[first] * (1 - share) + world[first + 1] * share, is_inside


def smoothstep(low, high, x):
    t = np.clip((x - low) / (high - low), 0, 1)
    return t * t * (3 - 2 * t)


def like_nasa(c):
    """The land of likeNasa in earth-shader.js."""
    land = c @ np.array([[0.525, 0.026, 0.122], [-0.262, 0.206, -0.429], [0.302, 0.28, 1.066]], dtype=np.float32)
    white = c.min(axis=2, keepdims=True)
    land += white * white * np.array([0.315, 0.347, 0.235]) + np.array([0.083, 0.096, -0.044])
    red, blue = c[..., :1], c[..., 2:]
    sand = smoothstep(0.02, 0.1, red - blue)
    land *= 1 + sand * np.array([0.04, -0.05, -0.07])
    share = np.maximum(0.3, smoothstep(0.3, 0.6, red))
    return c * (1 - share) + land * share


def soften(values):
    """A soft blur. It goes around at longitude 180."""
    reach = math.ceil(3 * SOFT)
    steps = range(-reach, reach + 1)
    curve = np.exp([-(step**2) / (2 * SOFT**2) for step in steps])
    curve /= curve.sum()
    across = sum(share * np.roll(values, step, axis=1) for share, step in zip(curve, steps, strict=True))
    wide = np.pad(across, ((reach, reach), (0, 0)), mode='edge')
    rows = len(values)
    return sum(share * wide[reach + step : reach + step + rows] for share, step in zip(curve, steps, strict=True))


def main():
    with Image.open(MAP) as earth:
        rows, columns = 2 * SIZE[1], 2 * SIZE[0]
        nasa = np.asarray(earth.convert('RGB').resize((columns, rows), Image.Resampling.BOX), dtype=np.float32) / 255
    deep, is_inside = load_deep(rows, columns)
    red, green, blue = (deep[..., i] for i in range(3))
    sea = smoothstep(0.35, 0.6, (nasa[..., 2] - nasa[..., 0]) / np.maximum(0.05, nasa[..., 2]))
    lake = smoothstep(0.02, 0.055, blue - green) * smoothstep(0.55, 0.7, (blue - red) / np.maximum(0.05, blue))
    water = np.maximum(lake, smoothstep(-0.01, 0.05, blue - green) * sea) * smoothstep(0.35, 0.2, green)
    land = (1 - water) * (1 - sea) * is_inside[:, None]

    def shrink(values):
        return np.asarray(Image.fromarray(values.astype(np.float32)).resize(SIZE, Image.Resampling.BOX))

    # A little weight everywhere, so the difference ends softly at sea.
    weight = soften(shrink(land)) + 0.01
    difference = nasa - like_nasa(deep)
    print('Mean difference on land:', np.abs(difference)[land > 0.9].mean(axis=0).round(3))
    layers = [soften(shrink(difference[..., i] * land)) / weight for i in range(3)]
    tone = np.clip(0.5 + np.stack(layers, axis=2) * STRENGTH, 0, 1)
    Image.fromarray((tone * 255 + 0.5).astype(np.uint8)).save(OUT, quality=88, method=6)
    print(f'{OUT.name}: {OUT.stat().st_size / 1000:.0f} KB')


main()
