"""Makes the Earth of the Globe view (public/globe/) from 3 maps of NASA, once.

It reads the tiles of NASA GIBS (https://nasa-gibs.github.io/gibs-api-docs/), 50 for each map, and keeps them in
tools/data/, so a second run asks for nothing. It writes:
  earth.webp    the Earth by day with no clouds (Blue Marble), 4096 x 2048
  lights.webp   grey: only the lights of the cities out of the Earth at night (Black Marble), 4096 x 2048

Run it from the project folder. It needs numpy and Pillow:
  python tools/build-earth.py
"""

import io
import urllib.request
from pathlib import Path

import numpy as np
from PIL import Image

ROOT = Path(__file__).resolve().parents[1]
DATA = ROOT / 'tools' / 'data' / 'nasa'
OUT = ROOT / 'public' / 'globe'

TILES = 'https://gibs.earthdata.nasa.gov/wmts/epsg4326/best'
LAND = ('BlueMarble_NextGeneration/default/500m', 'jpeg')
SEABED = ('BlueMarble_ShadedRelief_Bathymetry/default/500m', 'jpeg')
NIGHT = ('VIIRS_Black_Marble/default/2016-01-01/500m', 'png')
LEVEL, COLUMNS, ROWS, TILE = 3, 10, 5, 512
SIZE = (4096, 2048)
# From space the sea is dark: only a hint of its ground shows.
SEABED_SHARE = 0.4


def read_tile(layer, kind, row, column):
    path = DATA / layer.split('/')[0] / f'{row}-{column}.{kind}'
    if not path.exists():
        path.parent.mkdir(parents=True, exist_ok=True)
        url = f'{TILES}/{layer}/{LEVEL}/{row}/{column}.{kind}'
        with urllib.request.urlopen(url, timeout=60) as answer:
            path.write_bytes(answer.read())
    return Image.open(io.BytesIO(path.read_bytes())).convert('RGB')


def read_map(layer, kind):
    """The whole Earth, from 0 to 255. The tiles go over the edge of the map to the south, that part is cut off."""
    picture = Image.new('RGB', (COLUMNS * TILE, ROWS * TILE))
    for row in range(ROWS):
        for column in range(COLUMNS):
            picture.paste(read_tile(layer, kind, row, column), (column * TILE, row * TILE))
    small = picture.resize(SIZE, Image.Resampling.LANCZOS)
    return np.asarray(small, dtype=np.float32)


def get_lights(night):
    """The land at night is purple and the lamps are warm, so a light has more red than blue."""
    return np.clip((night[..., 0] - 0.6 * night[..., 2] - 8) * 1.6, 0, 255)


def save(picture, name, quality):
    path = OUT / name
    Image.fromarray(np.round(picture).astype(np.uint8)).save(path, quality=quality, method=6)
    print(f'Wrote {name}: {path.stat().st_size // 1024} KB')


land = read_map(*LAND)
seabed = read_map(*SEABED)
save(land + (seabed - land) * SEABED_SHARE, 'earth.webp', 80)
save(get_lights(read_map(*NIGHT)), 'lights.webp', 70)
