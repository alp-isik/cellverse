"""Builds the climate tiles of the page from ERA5, once, offline (see tools/climate/README.md).

For each block of 10 x 10 degrees that has a land file (public/land/NAME.png), it writes one
greyscale PNG into public/climate/ with the 41 x 41 ERA5 points of the block (0.25 degrees apart,
both edges included). The PNG is 41 pixels wide, with 49 layers of 41 rows on top of each other, in
this order (each value is one byte, row 0 of a layer is the north edge):

  layers  0-11  the mean temperature of each month, high byte   } tenths of a degree C, plus
  layers 12-23  the mean temperature of each month, low byte    } TEMPERATURE_OFFSET, in 2 bytes
  layers 24-35  the snow days of each month, in tenths of a day (at most 25.5)
  layers 36-47  the rain of each month, in steps of RAIN_STEP_MM (at most 255 steps)
  layer  48     the height of the ERA5 point, in steps of HEIGHT_STEP_M (the sea is 0)

The page reads it in src/place/climate-grid.js.

Run: python tools/climate/build-climate.py             (all blocks, a few minutes)
     python tools/climate/build-climate.py N50E010     (only some blocks, for a test)
"""

import struct
import sys
import zlib
from pathlib import Path

import numpy as np
from era5_months import STEP, get_point, read_climate

ROOT = Path(__file__).resolve().parents[2]
LAND = ROOT / 'public' / 'land'
OUT = ROOT / 'public' / 'climate'
BLOCK = 10
POINTS = round(BLOCK / STEP) + 1
TEMPERATURE_OFFSET = 100
SNOW_DAY_STEP = 0.1
RAIN_STEP_MM = 4
HEIGHT_STEP_M = 25


def to_bytes(values, step):
    """Values as bytes in steps of step, from 0 to 255."""
    return np.clip(np.round(values / step), 0, 255).astype(np.uint8)


def get_block_points(grid, south, west):
    """The values of the 41 x 41 points of a block from a world grid, row 0 at the north edge. The
    last axes of grid are the rows and columns of the ERA5 grid."""
    north_row, west_column = get_point(south + BLOCK, west)
    rows = north_row + np.arange(POINTS)
    columns = (west_column + np.arange(POINTS)) % grid.shape[-1]
    return grid[..., rows[:, None], columns[None, :]]


def make_block_layers(climate, south, west):
    """The 49 layers of one block, as described at the top of this file."""
    temperatures = get_block_points(climate['temperatures'], south, west)
    tenths = np.round((temperatures + TEMPERATURE_OFFSET) * 10).astype(np.int64)
    layers = [
        (tenths >> 8).astype(np.uint8),
        (tenths & 255).astype(np.uint8),
        to_bytes(get_block_points(climate['snow_days'], south, west), SNOW_DAY_STEP),
        to_bytes(get_block_points(climate['rain'], south, west), RAIN_STEP_MM),
        to_bytes(get_block_points(climate['heights'], south, west), HEIGHT_STEP_M)[None],
    ]
    return np.concatenate(layers).reshape(-1, POINTS)


def write_grey_png(path, pixels):
    """A greyscale PNG with 8 bits per pixel, written with zlib, so the same data gives the same
    bytes. Each row is stored as its difference to the row above (PNG filter 2, "Up"): the climate
    changes slowly, so the file gets smaller."""
    height, width = pixels.shape
    above = np.vstack([np.zeros((1, width), np.uint8), pixels[:-1]])
    differences = pixels - above
    rows = b''.join(b'\x02' + differences[row].tobytes() for row in range(height))

    def chunk(kind, data):
        return (
            struct.pack('>I', len(data))
            + kind
            + data
            + struct.pack('>I', zlib.crc32(kind + data) & 0xFFFFFFFF)
        )

    header = struct.pack('>IIBBBBB', width, height, 8, 0, 0, 0, 0)
    png = (
        b'\x89PNG\r\n\x1a\n'
        + chunk(b'IHDR', header)
        + chunk(b'IDAT', zlib.compress(rows, 9))
        + chunk(b'IEND', b'')
    )
    path.write_bytes(png)


def get_block_corner(name):
    """The south west corner of a block from its name, like N50E010 or S10W080."""
    south = int(name[1:3]) * (1 if name[0] == 'N' else -1)
    west = int(name[4:7]) * (1 if name[3] == 'E' else -1)
    return south, west


def main():
    wanted = set(sys.argv[1:])
    names = sorted(path.stem for path in LAND.glob('*.png'))
    if wanted:
        names = [name for name in names if name in wanted]
    climate = read_climate()
    OUT.mkdir(parents=True, exist_ok=True)
    total_bytes = 0
    for name in names:
        path = OUT / f'{name}.png'
        write_grey_png(path, make_block_layers(climate, *get_block_corner(name)))
        total_bytes += path.stat().st_size
    print(f'Done. {len(names)} tiles, {total_bytes / 1e6:.1f} MB in {OUT}.')


if __name__ == '__main__':
    main()
