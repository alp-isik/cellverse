"""Builds the world map of the Globe view (src/background/globe/) from the land files in public/land/.

The map is one greyscale PNG of 1440 x 720 cells of 0.25 degrees, row 0 at the north pole, column 0
at 180 degrees west. Each cell is one byte:
  0       sea
  1       a big lake
  2..255  land, 2 plus the mean height in steps of HEIGHT_STEP_M

Run it again after a new build of public/land/:
  python tools/globe/build-world-map.py
"""

from pathlib import Path

import numpy as np
from PIL import Image

ROOT = Path(__file__).resolve().parents[2]
LAND = ROOT / 'public' / 'land'
OUT = ROOT / 'public' / 'globe' / 'world-map.png'

# The land files: blocks of 10 x 10 degrees, 200 x 200 cells of 0.05 degrees, 5 layers stacked from the
# top (see src/place/land.js).
BLOCK_DEGREES = 10
CELLS_PER_BLOCK = 200
LAYERS = ['sea', 'lake', 'river', 'relief', 'height']
LAND_HEIGHT_STEP_M = 20

# 5 x 5 land cells make one map cell of 0.25 degrees.
GROUP = 5
MAP_CELLS_PER_BLOCK = CELLS_PER_BLOCK // GROUP
MAP_WIDTH = 360 * MAP_CELLS_PER_BLOCK // BLOCK_DEGREES
MAP_HEIGHT = 180 * MAP_CELLS_PER_BLOCK // BLOCK_DEGREES

# The sea and lake layers hold the smallest distance in each land cell, so a cell on the coast reads 0
# even when most of it is land. A map cell is land when this many of its 25 land cells lie fully on
# land, so a coast keeps its shape and small islands stay.
LAND_CELLS_FOR_LAND = 5
# A map cell is a lake only when this many of its land cells touch a lake: only big lakes show, else
# Scandinavia and Canada get speckled.
LAKE_CELLS_FOR_LAKE = 23

HEIGHT_STEP_M = 25
SEA = 0
LAKE = 1
FIRST_LAND = 2


def get_block_name(south, west):
    north_south = 'N' if south >= 0 else 'S'
    east_west = 'E' if west >= 0 else 'W'
    return f'{north_south}{abs(south):02d}{east_west}{abs(west):03d}'


def read_layer(pixels, name):
    index = LAYERS.index(name)
    return pixels[index * CELLS_PER_BLOCK : (index + 1) * CELLS_PER_BLOCK]


def group_cells(layer):
    """The land cells of a block, grouped per map cell: shape (40, 40, 25)."""
    grouped = layer.reshape(MAP_CELLS_PER_BLOCK, GROUP, MAP_CELLS_PER_BLOCK, GROUP)
    return grouped.transpose(0, 2, 1, 3).reshape(
        MAP_CELLS_PER_BLOCK, MAP_CELLS_PER_BLOCK, GROUP * GROUP
    )


def build_block(path):
    """The map cells of one land file."""
    pixels = np.asarray(Image.open(path), dtype=np.uint8)
    sea = group_cells(read_layer(pixels, 'sea'))
    lake = group_cells(read_layer(pixels, 'lake'))
    height = group_cells(read_layer(pixels, 'height')).astype(np.float64)

    land_count = (sea > 0).sum(axis=2)
    lake_count = (lake == 0).sum(axis=2)
    height_m = height.mean(axis=2) * LAND_HEIGHT_STEP_M

    cells = np.full((MAP_CELLS_PER_BLOCK, MAP_CELLS_PER_BLOCK), SEA, dtype=np.uint8)
    is_land = land_count >= LAND_CELLS_FOR_LAND
    land_values = FIRST_LAND + np.minimum(np.round(height_m / HEIGHT_STEP_M), 255 - FIRST_LAND)
    cells[is_land] = land_values[is_land].astype(np.uint8)
    cells[is_land & (lake_count >= LAKE_CELLS_FOR_LAKE)] = LAKE
    return cells


def main():
    world = np.full((MAP_HEIGHT, MAP_WIDTH), SEA, dtype=np.uint8)
    for south in range(-90, 90, BLOCK_DEGREES):
        for west in range(-180, 180, BLOCK_DEGREES):
            path = LAND / (get_block_name(south, west) + '.png')
            # No file means only sea.
            if not path.exists():
                continue
            row = (90 - south - BLOCK_DEGREES) * MAP_CELLS_PER_BLOCK // BLOCK_DEGREES
            column = (west + 180) * MAP_CELLS_PER_BLOCK // BLOCK_DEGREES
            world[row : row + MAP_CELLS_PER_BLOCK, column : column + MAP_CELLS_PER_BLOCK] = (
                build_block(path)
            )
    OUT.parent.mkdir(parents=True, exist_ok=True)
    Image.fromarray(world, mode='L').save(OUT, optimize=True)
    land_share = (world >= FIRST_LAND).mean()
    print(f'Wrote {OUT.relative_to(ROOT)}: {OUT.stat().st_size // 1024} KB, land {land_share:.0%}')


if __name__ == '__main__':
    main()
