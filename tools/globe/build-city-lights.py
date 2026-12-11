"""Builds the city lights of the Globe view (src/background/globe/city-lights.js) from Natural Earth.

The source is Natural Earth "populated places", 10m, the simple version (public domain). Download it
once and unzip it into tools/globe/data/ (see tools/globe/README.md). The page never reads it.

Each light is [latitude, longitude, thousands of people]. The people are POP_MAX: the city with its
suburbs where Natural Earth has that number, else the city alone.

Run it again after a new download:
  python -I tools/globe/build-city-lights.py
"""

from pathlib import Path

import shapefile

ROOT = Path(__file__).resolve().parents[2]
SOURCE = (
    ROOT
    / 'tools'
    / 'globe'
    / 'data'
    / 'ne_10m_populated_places_simple'
    / 'ne_10m_populated_places_simple.dbf'
)
OUT = ROOT / 'src' / 'background' / 'globe' / 'city-lights.js'

# Smaller places are left out: they make the file big, and Natural Earth lists them in some countries
# much more than in others.
MIN_PEOPLE = 50_000
# The world map has cells of 0.25 degrees, and the still globe about 0.6 degrees per pixel. 0.1 degree
# keeps a light in its place also in the zoom into a city.
DEGREES_DECIMALS = 1
LIGHTS_PER_LINE = 6

HEADER = """// The city lights on the night side of the Globe view: [latitude, longitude, thousands of people],
// the biggest first. The people are the city with its suburbs where the source has that number.
// Source: Natural Earth populated places (public domain, naturalearthdata.com).
// Made by tools/globe/build-city-lights.py: do not edit, change the tool and run it again.

// prettier-ignore
export const CITY_LIGHTS = [
"""


def read_places(path):
    """The places of the source: (latitude, longitude, people), rounded."""
    reader = shapefile.Reader(str(path), encodingErrors='replace')
    places = []
    for record in reader.iterRecords(fields=['latitude', 'longitude', 'pop_max']):
        values = record.as_dict()
        if values['pop_max'] < MIN_PEOPLE:
            continue
        latitude = round(values['latitude'], DEGREES_DECIMALS)
        longitude = round(values['longitude'], DEGREES_DECIMALS)
        places.append((latitude, longitude, round(values['pop_max'] / 1000)))
    print(
        f'{reader.numRecords} places in the source, {len(places)} with {MIN_PEOPLE} people or more'
    )
    return places


def merge_same_spot(places):
    """One light per spot. Two places on one spot are mostly a city and a town in its suburbs (Athens
    and Piraeus), and the people of the city count the town already, so the biggest one stays."""
    biggest = {}
    for latitude, longitude, thousands in places:
        spot = (latitude, longitude)
        biggest[spot] = max(thousands, biggest.get(spot, 0))
    merged = [
        (latitude, longitude, thousands) for (latitude, longitude), thousands in biggest.items()
    ]
    merged.sort(key=lambda light: (-light[2], light[0], light[1]))
    return merged


def format_number(number):
    """A number as JavaScript writes it: no .0 and no -0."""
    if number == int(number):
        return str(int(number))
    return str(number)


def main():
    lights = merge_same_spot(read_places(SOURCE))
    lines = []
    for start in range(0, len(lights), LIGHTS_PER_LINE):
        row = lights[start : start + LIGHTS_PER_LINE]
        cells = [
            f'[{format_number(latitude)},{format_number(longitude)},{thousands}]'
            for latitude, longitude, thousands in row
        ]
        lines.append('  ' + ','.join(cells) + ',\n')
    OUT.write_text(HEADER + ''.join(lines) + '];\n', encoding='utf-8', newline='\n')
    print(f'Wrote {OUT.relative_to(ROOT)}: {len(lights)} lights, {OUT.stat().st_size // 1024} KB')


if __name__ == '__main__':
    main()
