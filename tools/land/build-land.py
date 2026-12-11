"""Builds the land facts of the whole world for the page, once, offline (see tools/land/README.md).

For each cell of 0.05 degrees (about 5.5 km), it works out 5 facts:
the distance to the sea, to a lake and to a big river, the relief (the highest minus the lowest point
around the cell), and the mean height. It writes one greyscale PNG for each block of 10 x 10 degrees
into public/land/, with the 5 facts as 5 layers on top of each other. A block that
is only sea gets no file. The page reads the block of its place (see src/place/land.js).

Run: python tools/land/build-land.py               (all blocks, about 1-2 hours)
     python tools/land/build-land.py N50E010       (only some blocks, for a quick test)
"""

import json
import math
import struct
import sys
import zlib
from pathlib import Path

import numpy as np
import rasterio
import rasterio.features
import rasterio.windows
import shapefile
from rasterio.transform import from_origin

ROOT = Path(__file__).resolve().parents[2]
DATA = ROOT / 'tools' / 'land' / 'data'
OUT = ROOT / 'public' / 'land'

# The cells of the page: 0.05 degrees, 200 x 200 cells in a block of 10 x 10 degrees.
CELL = 0.05
BLOCK = 10
CELLS_PER_BLOCK = round(BLOCK / CELL)
# The distances are worked out on a finer grid of 1/60 degree (3 per cell, so a cell has a middle
# one), around the block with a margin, so a coast just outside the block still counts.
FINE = 1 / 60
MARGIN = 1.0
# Distances are kept up to this many km, in steps of a quarter km. 255 means "farther than that".
MAX_KM = 50
KM_STEP = 0.25
FAR = 255
KM_PER_DEGREE = 111.32
# A lake from HydroLAKES counts when it is at least this big, in km2. Smaller ones are ponds.
SMALLEST_LAKE_KM2 = 1.0
# The relief is the highest minus the lowest point within this many ETOPO pixels (1 arc minute, about
# 1.85 km each) of the cell, so about 9 km around it. It is kept in steps of 10 m, the height in steps
# of 20 m.
RELIEF_RADIUS = 5
RELIEF_STEP = 10
HEIGHT_STEP = 20
# The order of the layers in each PNG, from the top.
LAYERS = ['sea', 'lake', 'river', 'relief', 'height']


def read_geojson_shapes(name):
    """The geometries of a GeoJSON file in DATA."""
    with open(DATA / name, encoding='utf-8') as file:
        features = json.load(file)['features']
    return [feature['geometry'] for feature in features if feature['geometry'] is not None]


def read_hydrolakes():
    """The lakes of SMALLEST_LAKE_KM2 or more: (longitude, latitude, radius in degrees of latitude).
    The point is where the water flows out, on the shore. The lake is drawn as a disk of its own area
    around it, which is close enough at 0.05 degrees."""
    reader = shapefile.Reader(
        str(DATA / 'HydroLAKES_points_v10_shp' / 'HydroLAKES_points_v10'), encoding='latin-1'
    )
    names = [field[0] for field in reader.fields[1:]]
    area_index = names.index('Lake_area')
    lakes = []
    for shape_record in reader.iterShapeRecords():
        area = shape_record.record[area_index]
        if area < SMALLEST_LAKE_KM2:
            continue
        longitude, latitude = shape_record.shape.points[0]
        radius_km = math.sqrt(area / math.pi)
        lakes.append((longitude, latitude, radius_km / KM_PER_DEGREE))
    return np.array(lakes)


def get_block_name(south, west):
    """The file name of a block by its south west corner, like N50E010 or S10W080."""
    north_south = 'N' if south >= 0 else 'S'
    east_west = 'E' if west >= 0 else 'W'
    return f'{north_south}{abs(south):02d}{east_west}{abs(west):03d}'


def shift(array, row_step, column_step, fill):
    """The array moved by whole cells, with fill where nothing moves in."""
    moved = np.full_like(array, fill)
    rows, columns = array.shape
    moved[
        max(row_step, 0) : rows + min(row_step, 0),
        max(column_step, 0) : columns + min(column_step, 0),
    ] = array[
        max(-row_step, 0) : rows + min(-row_step, 0),
        max(-column_step, 0) : columns + min(-column_step, 0),
    ]
    return moved


def get_distance_km(seeds, row_latitudes):
    """The distance in km from each cell to the nearest seed cell, up to MAX_KM. It grows out from the
    seeds one cell at a time in 8 directions (a chamfer distance), with the real size of a cell at its
    latitude, so a degree of longitude is shorter in the north."""
    distance = np.where(seeds, 0.0, np.inf)
    step_y = FINE * KM_PER_DEGREE
    step_x = (FINE * KM_PER_DEGREE * np.cos(np.radians(row_latitudes)))[:, None]
    step_diagonal = np.hypot(step_x, step_y)
    rounds = math.ceil(MAX_KM / max(float(step_x.min()), 0.2))
    for _ in range(min(rounds, 250)):
        before = distance
        for row_step, column_step, step in [
            (1, 0, step_y),
            (-1, 0, step_y),
            (0, 1, step_x),
            (0, -1, step_x),
            (1, 1, step_diagonal),
            (1, -1, step_diagonal),
            (-1, 1, step_diagonal),
            (-1, -1, step_diagonal),
        ]:
            distance = np.minimum(distance, shift(distance, row_step, column_step, np.inf) + step)
        # Past MAX_KM the distance is not kept, so it stops growing there, and the loop ends sooner.
        distance[distance > MAX_KM + KM_STEP] = np.inf
        if np.array_equal(before, distance):
            break
    return distance


def to_km_values(distance):
    """Distances in km as bytes: quarter km steps, FAR past MAX_KM."""
    values = np.round(distance / KM_STEP)
    values[~np.isfinite(distance) | (distance > MAX_KM)] = FAR
    return values.astype(np.uint8)


def sample_block(fine, margin_rows, margin_columns):
    """The smallest value of a fine grid within each page cell of the block: the nearest the sea (or a
    lake or a river) comes anywhere in the cell. Then a city on the coast counts as on the coast, also
    when the middle of its cell is inland."""
    ratio = round(CELL / FINE)
    size = CELLS_PER_BLOCK * ratio
    core = fine[margin_rows : margin_rows + size, margin_columns : margin_columns + size]
    return core.reshape(CELLS_PER_BLOCK, ratio, CELLS_PER_BLOCK, ratio).min(axis=(1, 3))


def grow_max(array, radius):
    """The highest value within radius cells of each cell (a square around it)."""
    result = array.copy()
    for _ in range(radius):
        for row_step, column_step in [(1, 0), (-1, 0), (0, 1), (0, -1)]:
            result = np.maximum(result, shift(result, row_step, column_step, -np.inf))
    return result


def get_height_and_relief(etopo, south, west):
    """The mean height and the relief of each page cell of the block, from ETOPO (1 arc minute). The sea
    counts as 0 m, so a coast gets the height of its land."""
    pixels_per_degree = 60
    pad = RELIEF_RADIUS
    window = rasterio.windows.from_bounds(
        west - pad / pixels_per_degree,
        south - pad / pixels_per_degree,
        west + BLOCK + pad / pixels_per_degree,
        south + BLOCK + pad / pixels_per_degree,
        transform=etopo.transform,
    )
    heights = etopo.read(1, window=window, boundless=True, fill_value=0).astype(np.float64)
    heights = np.maximum(heights, 0)
    highest = grow_max(heights, RELIEF_RADIUS)
    lowest = -grow_max(-heights, RELIEF_RADIUS)
    ratio = round(CELL * pixels_per_degree)
    middle = ratio // 2
    rows = pad + middle + ratio * np.arange(CELLS_PER_BLOCK)
    columns = pad + middle + ratio * np.arange(CELLS_PER_BLOCK)
    cell_relief = (highest - lowest)[np.ix_(rows, columns)]
    # The mean of the 3 x 3 pixels of each cell.
    inner = heights[pad : pad + CELLS_PER_BLOCK * ratio, pad : pad + CELLS_PER_BLOCK * ratio]
    cell_height = inner.reshape(CELLS_PER_BLOCK, ratio, CELLS_PER_BLOCK, ratio).mean(axis=(1, 3))
    relief_values = np.minimum(np.round(cell_relief / RELIEF_STEP), 254).astype(np.uint8)
    height_values = np.minimum(np.round(cell_height / HEIGHT_STEP), 254).astype(np.uint8)
    return relief_values, height_values


def write_grey_png(path, pixels):
    """A greyscale PNG with 8 bits per pixel, written with zlib, so the same data gives the same bytes."""
    height, width = pixels.shape
    rows = b''.join(b'\x00' + pixels[row].tobytes() for row in range(height))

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


def build_block(south, west, shapes, lakes, etopo):
    """Works out the 5 layers of one block, or None when the block is only sea."""
    # The margin in longitude is wider in the north, where a degree is shorter, up to 5 degrees.
    widest_latitude = min(max(abs(south), abs(south + BLOCK)), 85)
    margin_x = min(MARGIN / math.cos(math.radians(widest_latitude)), 5)
    margin_rows = round(MARGIN / FINE)
    margin_columns = round(margin_x / FINE)
    north = south + BLOCK + margin_rows * FINE
    left = west - margin_columns * FINE
    rows = round(BLOCK / FINE) + 2 * margin_rows
    columns = round(BLOCK / FINE) + 2 * margin_columns
    transform = from_origin(left, north, FINE, FINE)
    row_latitudes = north - FINE * (np.arange(rows) + 0.5)

    def rasterize(geometries, all_touched=False):
        if len(geometries) == 0:
            return np.zeros((rows, columns), dtype=bool)
        mask = rasterio.features.rasterize(
            ((geometry, 1) for geometry in geometries),
            out_shape=(rows, columns),
            transform=transform,
            fill=0,
            all_touched=all_touched,
            dtype='uint8',
        )
        return mask.astype(bool)

    land = rasterize(shapes['land'])
    core = land[margin_rows:-margin_rows, margin_columns:-margin_columns]
    if not core.any():
        return None

    # The HydroLAKES lakes in and near the window, as disks.
    near = (
        (lakes[:, 0] > left - 1)
        & (lakes[:, 0] < left + columns * FINE + 1)
        & (lakes[:, 1] > north - rows * FINE - 1)
        & (lakes[:, 1] < north + 1)
    )
    disks = []
    for longitude, latitude, radius in lakes[near]:
        scale_x = 1 / max(math.cos(math.radians(latitude)), 0.05)
        points = [
            (longitude + radius * scale_x * math.cos(angle), latitude + radius * math.sin(angle))
            for angle in np.linspace(0, 2 * math.pi, 12, endpoint=False)
        ]
        disks.append({'type': 'Polygon', 'coordinates': [points + [points[0]]]})

    # Natural Earth leaves the big lakes out of the land, like Mälaren and Vänern. They are lakes, not sea.
    big_lakes = rasterize(shapes['lakes'])
    sea = ~land & ~big_lakes
    lake = big_lakes | rasterize(disks, all_touched=True)
    river = rasterize(shapes['rivers'], all_touched=True)

    layers = {}
    for name, seeds in [('sea', sea), ('lake', lake), ('river', river)]:
        distance = get_distance_km(seeds, row_latitudes)
        layers[name] = sample_block(to_km_values(distance), margin_rows, margin_columns)
    layers['relief'], layers['height'] = get_height_and_relief(etopo, south, west)
    return np.vstack([layers[name] for name in LAYERS])


def main():
    wanted = set(sys.argv[1:])
    print('Reading the data...')
    shapes = {
        'land': read_geojson_shapes('ne_10m_land.geojson'),
        'lakes': read_geojson_shapes('ne_10m_lakes.geojson')
        + read_geojson_shapes('ne_10m_lakes_europe.geojson')
        + read_geojson_shapes('ne_10m_lakes_north_america.geojson'),
        'rivers': read_geojson_shapes('ne_10m_rivers.geojson'),
    }
    lakes = read_hydrolakes()
    OUT.mkdir(parents=True, exist_ok=True)
    total_bytes = 0
    with rasterio.open(DATA / 'etopo_60s_surface.tif') as etopo:
        for south in range(-90, 90, BLOCK):
            for west in range(-180, 180, BLOCK):
                name = get_block_name(south, west)
                if wanted and name not in wanted:
                    continue
                pixels = build_block(south, west, shapes, lakes, etopo)
                if pixels is None:
                    continue
                path = OUT / f'{name}.png'
                write_grey_png(path, pixels)
                total_bytes += path.stat().st_size
                print(f'{name}: {path.stat().st_size // 1024} KB')
    print(f'Done. {total_bytes / 1e6:.1f} MB in {OUT}.')


if __name__ == '__main__':
    main()
