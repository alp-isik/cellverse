"""Builds how open the sea is at every coast of the world, once, offline (see tools/land/README.md).

A big wave needs wind over a long way of open water. For each piece of coast in the map of Natural Earth, this looks out
over the sea in 64 directions and measures how far the water goes before it meets land. A fjord, a bay, a strait and an
inner sea end soon, an ocean does not. A place counts as open as the most open coast within 15 km of it, because a city
goes to its best beach: Lisbon has the one of Caparica, and Bergen none.

It writes one greyscale PNG for each block of 10 x 10 degrees with a coast into public/waves/: 200 x 200 cells, one byte
each, from 0 (no waves, or no coast near) to 255 (the open ocean). The page reads the block of its place (see
src/place/waves.js).

Run: python tools/land/build-waves.py    (all blocks, about 5 minutes)
"""

import importlib.util
import math
from pathlib import Path

import numpy as np
import rasterio.features
from rasterio.transform import from_origin

HERE = Path(__file__).parent
spec = importlib.util.spec_from_file_location('build_land', HERE / 'build-land.py')
land = importlib.util.module_from_spec(spec)
spec.loader.exec_module(land)

OUT = land.ROOT / 'public' / 'waves'
CELL = land.CELL
SIZE = land.CELLS_PER_BLOCK
ROWS, COLUMNS = round(180 / CELL), round(360 / CELL)
KM_PER_CELL = CELL * land.KM_PER_DEGREE
# The map is drawn finer, so that the islands before a coast stop the waves, as at Bergen.
FINE = land.FINE
FINE_ROWS, FINE_COLUMNS = round(180 / FINE), round(360 / FINE)
KM_PER_FINE = FINE * land.KM_PER_DEGREE
# How far out it looks with which step, in km: near the coast at every cell, farther out at one of 3.
STEPS_KM = [(300, KM_PER_FINE), (3000, KM_PER_CELL)]
DIRECTIONS = 64
# Farther than this, more water makes the waves no higher.
FAR_KM = 3000
# Waves reach the coast from a quarter of all directions at once: the most open quarter counts.
SECTOR = DIRECTIONS // 4
# This near, a coast belongs to a place.
NEAR_KM = 15
# So many levels are enough, and they keep the files small.
LEVEL = 8


def read_sea():
    """True where the sea is, for the whole world, in cells of FINE degrees. Row 0 is the north edge, column 0 is 180 degrees
    west."""
    ground = rasterio.features.rasterize(
        land.read_geojson_shapes('ne_10m_land.geojson'),
        out_shape=(FINE_ROWS, FINE_COLUMNS),
        transform=from_origin(-180, 90, FINE, FINE),
        dtype=np.uint8,
    )
    return ground == 0


def get_coast(sea):
    """The sea cells that touch land: one for each cell of the page, as rows and columns in the fine grid."""
    around = np.ones_like(sea)
    for rows, columns in ((0, 1), (0, -1), (1, 0), (-1, 0)):
        around &= np.roll(sea, (rows, columns), (0, 1))
    coast = np.argwhere(sea & ~around)
    ratio = round(CELL / FINE)
    # The middle one of each page cell, so a cell in the mouth of a bay does not always win.
    page_cell = coast[:, 0] // ratio * COLUMNS + coast[:, 1] // ratio
    count = np.unique(page_cell, return_counts=True)[1]
    order = np.argsort(page_cell, kind='stable')
    starts = np.cumsum(count) - count
    return coast[order[starts + count // 2]]


def measure_open_water(sea, coast):
    """How far the water goes from each coast cell in each direction, in km, along a great circle."""
    latitude = np.radians(90 - (coast[:, 0] + 0.5) * FINE)
    longitude = np.radians((coast[:, 1] + 0.5) * FINE - 180)
    reach = np.zeros((len(coast), DIRECTIONS), np.float32)
    steps, km = [], 0
    for end, step in STEPS_KM:
        while km < end:
            km += step
            steps.append(km)
    for number in range(DIRECTIONS):
        bearing = 2 * math.pi * number / DIRECTIONS
        going = np.arange(len(coast))
        for km in steps:
            way = km / 6371
            here = latitude[going]
            there = np.arcsin(
                np.sin(here) * math.cos(way) + np.cos(here) * math.sin(way) * math.cos(bearing)
            )
            across = longitude[going] + np.arctan2(
                math.sin(bearing) * math.sin(way) * np.cos(here),
                math.cos(way) - np.sin(here) * np.sin(there),
            )
            row = np.clip(((90 - np.degrees(there)) / FINE).astype(int), 0, FINE_ROWS - 1)
            column = np.floor((np.degrees(across) + 180) / FINE).astype(int) % FINE_COLUMNS
            going = going[sea[row, column]]
            if len(going) == 0:
                break
            reach[going, number] = min(km, FAR_KM)
    return reach


def get_openness(reach):
    """From 0 to 1. The height of a wave grows with the root of the way that the wind has over the water."""
    height = np.sqrt(reach / FAR_KM)
    ring = np.concatenate([height, height[:, : SECTOR - 1]], 1)
    total = np.cumsum(np.pad(ring, ((0, 0), (1, 0))), 1)
    return ((total[:, SECTOR:] - total[:, :-SECTOR]) / SECTOR).max(1)


def spread(coast, openness):
    """The most open coast within NEAR_KM of each cell."""
    near = np.zeros((ROWS, COLUMNS), np.float32)
    down = math.ceil(NEAR_KM / KM_PER_CELL)
    latitude = np.radians(90 - (coast[:, 0] + 0.5) * CELL)
    wide = KM_PER_CELL * np.maximum(0.05, np.cos(latitude))
    for rows in range(-down, down + 1):
        for columns in range(-20 * down, 20 * down + 1):
            is_near = np.hypot(rows * KM_PER_CELL, columns * wide) <= NEAR_KM
            if not is_near.any():
                continue
            row = np.clip(coast[is_near, 0] + rows, 0, ROWS - 1)
            column = (coast[is_near, 1] + columns) % COLUMNS
            np.maximum.at(near, (row, column), openness[is_near].astype(np.float32))
    return near


def main():
    sea = read_sea()
    coast = get_coast(sea)
    print(f'{len(coast)} coast cells')
    openness = get_openness(measure_open_water(sea, coast))
    near = spread(coast // round(CELL / FINE), openness)
    levels = np.minimum(255, np.round(near * 255 / LEVEL) * LEVEL).astype(np.uint8)
    OUT.mkdir(parents=True, exist_ok=True)
    total = 0
    for south in range(-90, 90, land.BLOCK):
        for west in range(-180, 180, land.BLOCK):
            row = round((90 - south - land.BLOCK) / CELL)
            column = round((west + 180) / CELL)
            block = levels[row : row + SIZE, column : column + SIZE]
            if not block.any():
                continue
            path = OUT / f'{land.get_block_name(south, west)}.png'
            land.write_grey_png(path, block)
            total += path.stat().st_size
    print(f'Done. {total / 1e6:.2f} MB in {OUT}.')


if __name__ == '__main__':
    main()
