"""Makes the sharp land of the globe (public/globe/land/) from the maps of NASA, once. The app shows it from near.

It reads the tiles of NASA GIBS (https://nasa-gibs.github.io/gibs-api-docs/), about 4,000, only where there is land, and keeps them
in tools/data/, so a second run asks for nothing. It writes:
  <level>/<row>-<column>.webp   one part of the Earth: 512 rows of land, a gap of 16 rows, and 256 rows with the lights of its cities.
                                It has fewer columns of pixels toward the poles, where a degree is shorter.
  tiles.json                    for each level its rows, with "1" for each part that is there. The rest is open sea.

A level has parts of 288 / 2^level degrees, from the north and from longitude -180, as NASA counts them.

Run it from the project folder, after build-earth.py. It needs numpy and Pillow:
  python tools/build-land.py
"""

import io
import json
import math
import time
import urllib.request
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path

import numpy as np
from PIL import Image, ImageFilter

ROOT = Path(__file__).resolve().parents[1]
DATA = ROOT / 'tools' / 'data' / 'nasa-near'
MAP = ROOT / 'public' / 'globe' / 'earth.webp'
OUT = ROOT / 'public' / 'globe' / 'land'

TILES = 'https://gibs.earthdata.nasa.gov/wmts/epsg4326/best'
LAND = ('BlueMarble_NextGeneration/default/500m', 'jpeg')
SEABED = ('BlueMarble_ShadedRelief_Bathymetry/default/500m', 'jpeg')
NIGHT = ('VIIRS_Black_Marble/default/2016-01-01/500m', 'png')
FINEST, COARSEST = 6, 4
TILE, GAP, LIGHTS = 512, 16, 256
# As in build-earth.py, so the land has the same colors from near as from far.
SEABED_SHARE = 0.4
QUALITY = 78
AT_ONCE = 6
TRIES = 4


def get_degrees(level):
    return 288 / 2**level


def get_size(level):
    """The rows and the columns that lie on the Earth."""
    return math.ceil(180 / get_degrees(level)), math.ceil(360 / get_degrees(level))


def load_tile(layer, kind, level, row, column):
    path = DATA / layer.split('/')[0] / str(level) / f'{row}-{column}.{kind}'
    if not path.exists():
        path.parent.mkdir(parents=True, exist_ok=True)
        url = f'{TILES}/{layer}/{level}/{row}/{column}.{kind}'
        for attempt in range(TRIES):
            try:
                with urllib.request.urlopen(url, timeout=60) as answer:
                    path.write_bytes(answer.read())
                break
            except OSError:
                if attempt == TRIES - 1:
                    raise
                time.sleep(5 * (attempt + 1))
    return path


def read_tile(*tile):
    return Image.open(io.BytesIO(load_tile(*tile).read_bytes())).convert('RGB')


def find_land():
    """The parts of the finest level with land in them or close to them. The open sea is the same from near as from far."""
    earth = np.asarray(Image.open(MAP).convert('RGB'), dtype=np.float32)
    red, blue = earth[..., 0], earth[..., 2]
    is_land = ((blue - red) / np.maximum(12, blue) < 0.45) & (earth.sum(axis=2) > 24)
    near = Image.fromarray(is_land.astype(np.uint8) * 255).filter(ImageFilter.MaxFilter(13))
    near = np.asarray(near) > 0
    rows, columns = get_size(FINEST)
    step = get_degrees(FINEST) * earth.shape[1] / 360
    parts = []
    for row in range(rows):
        for column in range(columns):
            part = near[
                int(row * step) : math.ceil((row + 1) * step),
                int(column * step) : math.ceil((column + 1) * step),
            ]
            if part.any():
                parts.append((row, column))
    return parts


def get_lights(picture):
    """As in build-earth.py: the lamps are warm and the land is purple, so a light has more red than blue."""
    night = np.asarray(picture, dtype=np.float32)
    lights = np.clip((night[..., 0] - 0.6 * night[..., 2] - 8) * 1.6, 0, 255)
    return Image.fromarray(lights.astype(np.uint8))


def build_finest(part):
    row, column = part
    land = read_tile(*LAND, FINEST, row, column)
    day = Image.blend(land, read_tile(*SEABED, FINEST, row, column), SEABED_SHARE)
    # The lights have half of the pixels: they are soft lamps, not points.
    night = read_tile(*NIGHT, FINEST - 1, row // 2, column // 2)
    left, top = column % 2 * LIGHTS, row % 2 * LIGHTS
    return day, get_lights(night.crop((left, top, left + LIGHTS, top + LIGHTS)))


def get_width(level, row):
    """How many columns of pixels a part needs, so a pixel is about as wide as it is high."""
    degrees = get_degrees(level)
    north, south = 90 - row * degrees, 90 - (row + 1) * degrees
    widest = 0 if north * south < 0 else min(abs(north), abs(south))
    return max(64, math.ceil(TILE * math.cos(math.radians(widest)) / 16) * 16)


def save_part(level, row, column, day, lights):
    width = get_width(level, row)
    small = day.resize((width, TILE), Image.Resampling.LANCZOS)
    picture = Image.new('RGB', (width, TILE + GAP + LIGHTS))
    picture.paste(small, (0, 0))
    lamps = lights.resize((width, LIGHTS), Image.Resampling.BOX).convert('RGB')
    picture.paste(lamps, (0, TILE + GAP))
    # The rows of both sides again, so the land and the lights do not run into each other.
    middle = TILE + GAP // 2
    picture.paste(small.crop((0, TILE - 1, width, TILE)).resize((width, GAP // 2)), (0, TILE))
    picture.paste(lamps.crop((0, 0, width, 1)).resize((width, GAP // 2)), (0, middle))
    path = OUT / str(level) / f'{row}-{column}.webp'
    path.parent.mkdir(parents=True, exist_ok=True)
    picture.save(path, quality=QUALITY, method=5)
    return path.stat().st_size


def join_four(level, row, column, finer):
    """The same place from the four parts of the next level. Where one is missing, the sea of the world map."""
    degrees = get_degrees(level)
    with Image.open(MAP) as earth:
        scale = earth.width / 360
        box = tuple(
            value * degrees * scale for value in (column, row, column + 1, row + 1)
        )
        day = Image.new('RGB', (2 * TILE, 2 * TILE))
        inside = (box[0], box[1], min(box[2], earth.width), min(box[3], earth.height))
        size = [round((inside[i + 2] - inside[i]) / (degrees * scale) * 2 * TILE) for i in (0, 1)]
        day.paste(earth.convert('RGB').resize(size, Image.Resampling.BICUBIC, inside), (0, 0))
    lights = Image.new('L', (2 * LIGHTS, 2 * LIGHTS))
    for down in (0, 1):
        for right in (0, 1):
            part = finer.get((2 * row + down, 2 * column + right))
            if part is not None:
                day.paste(part[0], (right * TILE, down * TILE))
                lights.paste(part[1], (right * LIGHTS, down * LIGHTS))
    return (
        day.resize((TILE, TILE), Image.Resampling.BOX),
        lights.resize((LIGHTS, LIGHTS), Image.Resampling.BOX),
    )


def main():
    parts = find_land()
    print(f'{len(parts)} parts with land')
    tiles = [(*layer, FINEST, *part) for part in parts for layer in (LAND, SEABED)]
    tiles += sorted({(*NIGHT, FINEST - 1, row // 2, column // 2) for row, column in parts})
    with ThreadPoolExecutor(AT_ONCE) as pool:
        for done, _ in enumerate(pool.map(lambda tile: load_tile(*tile), tiles), 1):
            if done % 200 == 0:
                print(f'{done} of {len(tiles)} tiles', flush=True)

    with ThreadPoolExecutor() as pool:
        built = dict(zip(parts, pool.map(build_finest, parts), strict=True))
        listed = {}
        for level in range(FINEST, COARSEST - 1, -1):
            sizes = list(pool.map(lambda at: save_part(level, *at, *built[at]), built))
            rows, columns = get_size(level)
            listed[level] = [
                ''.join('1' if (row, column) in built else '0' for column in range(columns))
                for row in range(rows)
            ]
            print(f'Level {level}: {len(built)} parts, {sum(sizes) / 1e6:.1f} MB', flush=True)
            above = sorted({(row // 2, column // 2) for row, column in built})
            built = dict(zip(above, pool.map(lambda at: join_four(level - 1, *at, built), above), strict=True))
    (OUT / 'tiles.json').write_text(json.dumps(listed))


main()
