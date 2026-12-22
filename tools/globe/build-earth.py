"""Paints the Earth of the Globe view (public/globe/) from public maps, once, offline.

It reads what the land and the climate tools use already: the heights and the depths of the sea from
NOAA ETOPO 2022, the coasts, lakes and rivers from Natural Earth, and the months of ERA5. It writes:
  earth.webp    the colors at noon with no snow of a season: 4096 x 2048
  relief.webp   grey, 2048 x 1024 each, one under the other: how steep the land is to the east, to the
                north, the clouds, and the lights of the cities
  seasons.webp  grey, 720 x 360 each: how much snow and sea ice there is in the 12 months

Run it from the project folder:
  python tools/globe/build-earth.py [the folder with land/data and climate/data, else tools/]
"""

import json
import re
import sys
from pathlib import Path

import numpy as np
import rasterio
from PIL import Image, ImageDraw
from world_grid import (
    blur,
    make_clumps,
    make_noise,
    mix,
    read_at,
    resize,
    smoothstep,
)

ROOT = Path(__file__).resolve().parents[2]
TOOLS = Path(sys.argv[1]) if len(sys.argv) > 1 else ROOT / 'tools'
OUT = ROOT / 'public' / 'globe'

sys.path.insert(0, str(ROOT / 'tools' / 'climate'))
import era5_months

era5_months.DATA = TOOLS / 'climate' / 'data'

WIDTH, HEIGHT = 4096, 2048
SMALL_WIDTH, SMALL_HEIGHT = 2048, 1024
SEASON_WIDTH, SEASON_HEIGHT = 720, 360
COOLING_PER_M = 0.0065
EARTH_RADIUS_M = 6371000

# The colors of the land at noon, in the greens and golds of the painted views: a row for each mean
# temperature of the year, a column for how wet it is (see get_wetness).
WARMTHS = [-15, -5, 3, 10, 18, 26]
WETNESSES = [0.1, 0.4, 0.8, 1.3, 2.2, 4.0]
# fmt: off
LAND_COLORS = [
    [(168, 158, 142), (160, 152, 132), (146, 142, 118), (130, 134, 106), (120, 128, 100), (114, 124, 98)],
    [(186, 164, 130), (172, 156, 114), (146, 142, 96), (96, 118, 80), (64, 96, 70), (54, 88, 68)],
    [(208, 172, 122), (192, 164, 102), (160, 148, 82), (92, 122, 66), (56, 98, 60), (42, 86, 58)],
    [(224, 182, 124), (208, 172, 98), (172, 156, 76), (102, 134, 60), (62, 112, 52), (44, 98, 50)],
    [(238, 190, 122), (222, 176, 96), (186, 158, 70), (122, 142, 56), (70, 122, 46), (40, 102, 44)],
    [(244, 192, 118), (228, 172, 90), (192, 156, 64), (120, 144, 48), (54, 118, 42), (22, 88, 38)],
]
# fmt: on
ROCK = np.array([148, 128, 112])
DARK_ROCK = np.array([104, 92, 90])
ICE = np.array([238, 245, 252])
ICE_SHADE = np.array([186, 210, 236])
RED_EARTH = np.array([206, 112, 62])
# The sea from the shore down: a depth in m, and the color of a warm and of a cold sea.
SEA_COLORS = [
    (0, (126, 214, 200), (112, 176, 184)),
    (40, (74, 184, 190), (74, 144, 166)),
    (160, (36, 134, 172), (44, 112, 150)),
    (1200, (24, 92, 148), (30, 82, 128)),
    (3200, (18, 68, 124), (22, 62, 108)),
    (4600, (14, 54, 106), (18, 50, 92)),
    (6500, (10, 40, 86), (12, 38, 74)),
    (11000, (6, 26, 62), (8, 26, 54)),
]
RIVER = np.array([72, 138, 176])
OASIS = np.array([96, 132, 58])


def read_heights():
    """The height of the ground, and under 0 the depth of the sea, in m. A float for each pixel."""
    path = TOOLS / 'land' / 'data' / 'etopo_60s_surface.tif'
    with rasterio.open(path) as file:
        return file.read(1, out_shape=(HEIGHT, WIDTH), resampling=rasterio.enums.Resampling.average)


def read_shapes(name):
    path = TOOLS / 'land' / 'data' / f'{name}.geojson'
    return json.loads(path.read_text(encoding='utf-8'))['features']


def to_pixels(line, scale):
    return [
        ((lon + 180) / 360 * WIDTH * scale, (90 - lat) / 180 * HEIGHT * scale)
        for lon, lat, *_ in line
    ]


def draw_areas(names, scale=3):
    """How much of each pixel these areas cover, from 0 to 1."""
    picture = Image.new('L', (WIDTH * scale, HEIGHT * scale), 0)
    draw = ImageDraw.Draw(picture)
    for name in names:
        for feature in read_shapes(name):
            shape = feature['geometry']
            if shape is None:
                continue
            many = (
                shape['coordinates'] if shape['type'] == 'MultiPolygon' else [shape['coordinates']]
            )
            for rings in many:
                draw.polygon(to_pixels(rings[0], scale), fill=255)
                for hole in rings[1:]:
                    draw.polygon(to_pixels(hole, scale), fill=0)
    small = picture.resize((WIDTH, HEIGHT), Image.Resampling.BOX)
    return np.asarray(small, dtype=np.float32) / 255


def draw_rivers(most_rank, thickness, scale=3):
    picture = Image.new('L', (WIDTH * scale, HEIGHT * scale), 0)
    draw = ImageDraw.Draw(picture)
    for feature in read_shapes('ne_10m_rivers'):
        shape = feature['geometry']
        rank = feature['properties'].get('scalerank')
        if shape is None or rank is None or rank > most_rank:
            continue
        many = (
            shape['coordinates'] if shape['type'] == 'MultiLineString' else [shape['coordinates']]
        )
        for line in many:
            draw.line(to_pixels(line, scale), fill=255, width=round(thickness * scale))
    small = picture.resize((WIDTH, HEIGHT), Image.Resampling.BOX)
    return np.asarray(small, dtype=np.float32) / 255


def from_era(grid, width=WIDTH, height=HEIGHT):
    """A field of ERA5 at the middle of each pixel. Its first point stands at 180 west, 90 north."""
    columns = (np.arange(width) + 0.5) / width * era5_months.COLUMNS
    rows = (np.arange(height) + 0.5) / height * (era5_months.ROWS - 1)
    return read_at(
        grid.astype(np.float32),
        np.broadcast_to(columns, (height, width)),
        np.broadcast_to(rows[:, None], (height, width)),
    )


def get_wetness(rain, warmth):
    """The rain of the year next to what plants need for this warmth: under 1 it is dry (Koppen)."""
    return rain / (20 * np.maximum(warmth, -2) + 140)


def get_land_colors(warmth, wetness):
    """The color of the table between its rows and columns."""
    table = np.array(LAND_COLORS, dtype=np.float32)
    row = np.interp(warmth, WARMTHS, np.arange(len(WARMTHS)))
    column = np.interp(np.log(np.maximum(wetness, 0.02)), np.log(WETNESSES), np.arange(6))
    top = np.minimum(row.astype(int), len(WARMTHS) - 2)
    left = np.minimum(column.astype(int), 4)
    down = (row - top)[..., None]
    right = (column - left)[..., None]
    upper = table[top, left] * (1 - right) + table[top, left + 1] * right
    lower = table[top + 1, left] * (1 - right) + table[top + 1, left + 1] * right
    return (upper * (1 - down) + lower * down).astype(np.float32)


def to_steps(value, steps, dither):
    """Clear steps of light with a broken edge, like in the painted views."""
    return np.floor(value * steps + dither) / steps


def paint_land(heights, climate, random):
    """The land with no snow of a season, and where ice lies all year."""
    fine_noise = make_clumps(random, WIDTH, HEIGHT, 420, 3)
    big_noise = make_clumps(random, WIDTH, HEIGHT, 60, 4)
    dither = random.random((HEIGHT, WIDTH), dtype=np.float32) * 0.9
    lapse = COOLING_PER_M * (from_era(climate['heights']) - np.maximum(heights, 0))
    warmth = from_era(climate['temperatures'].mean(axis=0)) + lapse
    warmest = from_era(climate['temperatures'].max(axis=0)) + lapse
    wetness = get_wetness(from_era(climate['rain'].sum(axis=0)), warmth)
    # Borders between 2 kinds of land are never a clean line.
    wetness *= np.exp(0.7 * (big_noise - 0.5) + 0.5 * (fine_noise - 0.5))
    color = get_land_colors(warmth + 5 * (fine_noise - 0.5), wetness)

    latitude = 90 - (np.arange(HEIGHT) + 0.5) / HEIGHT * 180
    longitude = (np.arange(WIDTH) + 0.5) / WIDTH * 360 - 180
    in_box = lambda west, east, south, north: (
        (smoothstep(longitude, west, west + 5) * (1 - smoothstep(longitude, east - 5, east)))[
            None, :
        ]
        * (smoothstep(latitude, south, south + 5) * (1 - smoothstep(latitude, north - 5, north)))[
            :, None
        ]
    )
    dry = 1 - smoothstep(wetness, 0.35, 0.9)
    red = np.maximum(in_box(112, 152, -36, -14), 0.55 * in_box(11, 28, -32, -14))
    red = np.maximum(red, 0.4 * smoothstep(big_noise, 0.5, 0.66))
    color = mix(color, RED_EARTH * (0.8 + 0.4 * fine_noise[..., None]), 0.62 * red * dry)

    # High and steep ground is rock. Ridges catch the light, and valleys lie in the shade.
    local = np.maximum(heights, 0)
    ridge = local - blur(local, 5)
    broad = local - blur(local, 22)
    steep = smoothstep(np.abs(ridge), 120, 520)
    tree_line = 1 - smoothstep(warmest, 6, 11)
    rock = np.clip(0.75 * steep + tree_line * 0.7 * smoothstep(local, 500, 2400), 0, 1)
    color = mix(color, mix(DARK_ROCK, ROCK, fine_noise), rock * (0.35 + 0.65 * (1 - 0.6 * dry)))
    shape = np.tanh(ridge / 260) * 0.2 + np.tanh(broad / 900) * 0.13
    # Forests are dark clumps, sand lies in long soft waves.
    texture = (make_noise(random, WIDTH, HEIGHT, 900) - 0.5) * (0.26 - 0.14 * dry)
    texture += (fine_noise - 0.5) * 0.3
    light = to_steps(1 + shape + texture, 18, dither)
    color = color * light[..., None]

    ice = 1 - smoothstep(warmest + 3 * (fine_noise - 0.5), -1.5, 2)
    ice_light = np.clip(0.62 + np.tanh(ridge / 160) * 0.42 + 0.5 * (big_noise - 0.5), 0, 1)
    ice_color = mix(ICE_SHADE, ICE, to_steps(ice_light, 9, dither))
    return mix(color, ice_color, ice), ice


def paint_sea(heights, climate, random):
    depth = np.maximum(-blur(heights, 1), 0)
    depth *= np.exp(0.5 * (make_clumps(random, WIDTH, HEIGHT, 160, 3) - 0.5))
    at = np.interp(depth, [row[0] for row in SEA_COLORS], np.arange(len(SEA_COLORS)))
    at += 0.35 * (random.random(at.shape, dtype=np.float32) - 0.5)
    first = np.clip(at.astype(int), 0, len(SEA_COLORS) - 2)
    share = np.clip(at - first, 0, 1)
    warm = np.array([row[1] for row in SEA_COLORS], dtype=np.float32)
    cold = np.array([row[2] for row in SEA_COLORS], dtype=np.float32)
    warmth = smoothstep(from_era(climate['temperatures'].mean(axis=0)), 4, 24)
    colors = mix(
        mix(cold[first], cold[first + 1], share), mix(warm[first], warm[first + 1], share), warmth
    )
    # The ridges on the ground of the sea are only a hint. Currents paint long light bands on it.
    ridge = np.tanh((heights - blur(heights, 7)) / 700) * 0.09
    flow = make_clumps(random, WIDTH, HEIGHT, 34, 4)
    bands = 0.07 * np.sin(flow * 46) * smoothstep(depth, 100, 1500)
    return colors * (1 + ridge + bands)[..., None]


def get_snow_months(climate):
    """How much snow lies in each month, and how much ice on the sea, from 0 to 1. Snow falls, stays
    while it is cold, and melts by the warmth of the month."""
    temperatures = climate['temperatures'].astype(np.float32)
    snow_mm = climate['snow_days'].astype(np.float32) * era5_months.SNOW_MM_PER_DAY
    lying = np.zeros_like(temperatures[0])
    months = np.zeros((12, *lying.shape), dtype=np.float32)
    for turn in range(36):
        month = turn % 12
        melt = 30 * 2.6 * np.log1p(np.exp((temperatures[month] + 0.5) / 1.6)) * 1.6
        lying = np.minimum(np.maximum(lying + snow_mm[month] - melt, 0), 400)
        months[month] = smoothstep(lying, 4, 40)
    # The sea freezes the slower the thicker its ice is, and melts from above. In cm.
    thick = np.zeros_like(lying)
    ice = np.zeros_like(months)
    for turn in range(48):
        month = turn % 12
        cold_days = 30 * np.maximum(-1.8 - temperatures[month], 0)
        melt = 30 * 1.5 * np.log1p(np.exp((temperatures[month] - 0.2) / 0.5)) * 0.5
        thick = np.maximum(np.sqrt(thick**2 + 11 * cold_days) - melt, 0)
        ice[month] = smoothstep(thick, 12, 60)
    return months, ice


def make_clouds(climate, random):
    """The clouds of one day: noise that turned around storms, thick at the equator and in the west
    winds, thin over the deserts."""
    latitude = np.pi / 2 - (np.arange(SMALL_HEIGHT) + 0.5) / SMALL_HEIGHT * np.pi
    degrees = np.degrees(latitude)
    stretch = np.maximum(np.cos(latitude), 0.12)[:, None]
    # The wind follows the lines of this field: soft hills everywhere, and round storms.
    field = 60 * (make_clumps(random, SMALL_WIDTH, SMALL_HEIGHT, 9, 4) - 0.5)
    rows, columns = np.mgrid[0:SMALL_HEIGHT, 0:SMALL_WIDTH].astype(np.float32)
    for _ in range(46):
        side = random.choice([-1, 1])
        lat = side * random.uniform(34, 64)
        row = (90 - lat) / 180 * SMALL_HEIGHT
        column = random.uniform(0, SMALL_WIDTH)
        size = random.uniform(12, 44)
        away = (columns - column + SMALL_WIDTH / 2) % SMALL_WIDTH - SMALL_WIDTH / 2
        near = np.hypot(away * np.cos(np.radians(lat)), rows - row) / size
        # They turn to the left in the north and to the right in the south.
        field -= side * 0.42 * size * np.exp(-(near**2))
    jet = 0.9 * np.exp(-(((np.abs(degrees) - 45) / 13) ** 2)) - 0.45 * np.exp(
        -((degrees / 13) ** 2)
    )
    east = np.gradient(field, axis=0) + jet[:, None]
    south = -(np.roll(field, -1, axis=1) - np.roll(field, 1, axis=1)) / 2
    grain = make_clumps(random, SMALL_WIDTH, SMALL_HEIGHT, 30, 6)
    at_columns, at_rows = columns.copy(), rows.copy()
    # Each step looks back along the wind, so the noise is pulled into long curved bands.
    for _ in range(100):
        wind_east = read_at(east, at_columns, at_rows)
        wind_south = read_at(south, at_columns, at_rows)
        at_columns -= wind_east / stretch * 3
        at_rows -= wind_south * 3
    pulled = read_at(grain, at_columns, at_rows)
    rain = resize(from_era(climate['rain'].sum(axis=0), 1024, 512), SMALL_WIDTH, SMALL_HEIGHT)
    belt = (
        0.62 * np.exp(-(((degrees - 6) / 8) ** 2))
        + 0.66 * np.exp(-(((np.abs(degrees) - 52) / 17) ** 2))
        - 0.4 * np.exp(-(((np.abs(degrees) - 23) / 9) ** 2))
    )[:, None]
    wet = smoothstep(rain, 100, 1800)
    lumps = make_clumps(random, SMALL_WIDTH, SMALL_HEIGHT, 210, 3)
    amount = pulled * 1.5 + 0.17 * belt + 0.1 * wet + 0.5 * (lumps - 0.5)
    amount += 0.22 * (make_clumps(random, SMALL_WIDTH, SMALL_HEIGHT, 7, 2) - 0.5)
    low = np.quantile(amount, 0.55)
    high = np.quantile(amount, 0.995)
    return np.clip((amount - low) / (high - low), 0, 1) ** 1.15


def read_city_lights():
    """The list of the page: [latitude, longitude, thousands of people]."""
    text = (ROOT / 'src' / 'world' / 'globe' / 'city-lights.js').read_text(encoding='utf-8')
    return [
        tuple(map(float, light)) for light in re.findall(r'\[(-?[\d.]+),(-?[\d.]+),(\d+)\]', text)
    ]


def make_city_lights(land, random):
    """Each city is a heap of small lights, as wide as it has people, with towns around it and roads to
    its neighbors."""
    lights = np.zeros((SMALL_HEIGHT, SMALL_WIDTH), dtype=np.float32)
    cities = read_city_lights()

    def add(latitude, longitude, strength):
        column = int((longitude + 180) / 360 * SMALL_WIDTH) % SMALL_WIDTH
        row = min(SMALL_HEIGHT - 1, max(0, int((90 - latitude) / 180 * SMALL_HEIGHT)))
        lights[row, column] += strength

    for latitude, longitude, thousands in cities:
        size = np.log10(thousands / 30)
        flat = max(0.2, np.cos(np.radians(latitude)))
        add(latitude, longitude, 0.3 + 0.34 * size)
        for _ in range(int(4 + 13 * size**1.7)):
            away = abs(random.normal(0, 0.1 + 0.2 * size))
            turn = random.uniform(0, 2 * np.pi)
            add(
                latitude + away * np.sin(turn),
                longitude + away * np.cos(turn) / flat,
                random.uniform(0.08, 0.32),
            )
    # Roads: thin rows of light between cities that lie close together.
    places = np.array([(lat, lon, size) for lat, lon, size in cities if size >= 120])
    for i, (latitude, longitude, thousands) in enumerate(places):
        flat = max(0.2, np.cos(np.radians(latitude)))
        away = np.hypot(places[:, 0] - latitude, (places[:, 1] - longitude) * flat)
        for other in np.argsort(away)[1:4]:
            if other < i or away[other] > 3.2:
                continue
            steps = int(away[other] * 9)
            for step in range(1, steps):
                share = step / steps
                add(
                    latitude + (places[other, 0] - latitude) * share + random.normal(0, 0.05),
                    longitude + (places[other, 1] - longitude) * share + random.normal(0, 0.05),
                    random.uniform(0.02, 0.13) * min(1, np.log10(thousands / 60)),
                )
    glow = blur(np.minimum(lights, 1.6), 1) * 0.9 + blur(np.minimum(lights, 1.6), 5) * 1.1
    return np.clip((lights * 0.72 + glow) * smoothstep(land, 0.05, 0.4), 0, 1)


def get_slopes(heights, land):
    """How steep the land is to the east and to the north, from 0 to 1. 0.5 is flat."""
    small = resize(np.maximum(heights, 0), SMALL_WIDTH, SMALL_HEIGHT, Image.Resampling.BOX)
    latitude = np.pi / 2 - (np.arange(SMALL_HEIGHT) + 0.5) / SMALL_HEIGHT * np.pi
    meters = np.pi * EARTH_RADIUS_M / SMALL_HEIGHT
    flat = np.maximum(np.cos(latitude), 0.08)[:, None]
    east = (np.roll(small, -1, axis=1) - np.roll(small, 1, axis=1)) / (2 * meters * flat)
    north = -np.gradient(small, axis=0) / meters
    return [0.5 + 0.5 * np.tanh(slope * 34) * land for slope in (east, north)]


def save(picture, name, quality):
    path = OUT / name
    values = np.clip(np.round(picture), 0, 255).astype(np.uint8)
    Image.fromarray(values).save(path, quality=quality, method=6)
    print(f'Wrote {name}: {values.shape[1]} x {values.shape[0]}, {path.stat().st_size // 1024} KB')


def main():
    random = np.random.default_rng(1961)
    climate = era5_months.read_climate()
    heights = read_heights()
    land = draw_areas(['ne_10m_land'])
    # Around Antarctica the ice goes on over the sea, as thick as a hill.
    south = np.arange(HEIGHT)[:, None] > HEIGHT * (90 + 62) / 180
    land = np.maximum(land, (heights > 8) & south)
    lakes = draw_areas(['ne_10m_lakes', 'ne_10m_lakes_europe', 'ne_10m_lakes_north_america'])

    print('Painting the land and the sea...', flush=True)
    ground, ice = paint_land(heights, climate, random)
    dry = 1 - smoothstep(from_era(climate['rain'].sum(axis=0)), 150, 400)
    valley = np.clip(blur(draw_rivers(3, 1.6), 1) * 1.6, 0, 1)
    ground = mix(ground, OASIS * 1.0, 0.8 * valley * dry * (1 - ice))
    ground = mix(ground, RIVER, 0.55 * draw_rivers(4, 0.6) * (1 - ice) * (1 - 0.5 * dry))
    sea = paint_sea(np.where(land > 0.5, -30, np.minimum(heights, -4)), climate, random)
    lake = paint_sea(np.full_like(heights, -90), climate, random)
    earth = mix(sea, ground, smoothstep(land, 0.3, 0.7))
    earth = mix(earth, lake, smoothstep(lakes, 0.35, 0.75))
    save(earth, 'earth.webp', 82)

    print('Building the slopes, the clouds and the lights...', flush=True)
    dry_land = np.clip(land - lakes, 0, 1)
    small_land = resize(dry_land, SMALL_WIDTH, SMALL_HEIGHT, Image.Resampling.BOX)
    layers = [
        *get_slopes(heights, small_land),
        make_clouds(climate, random),
        make_city_lights(small_land, random),
    ]
    save(np.vstack(layers) * 255, 'relief.webp', 80)

    snow, sea_ice = get_snow_months(climate)
    big_land = resize(land, SEASON_WIDTH, SEASON_HEIGHT, Image.Resampling.BOX)
    months = [
        mix(
            from_era(ice_, SEASON_WIDTH, SEASON_HEIGHT),
            from_era(snow_, SEASON_WIDTH, SEASON_HEIGHT),
            big_land,
        )
        for snow_, ice_ in zip(snow, sea_ice, strict=True)
    ]
    save(np.vstack(months) * 255, 'seasons.webp', 80)


if __name__ == '__main__':
    main()
