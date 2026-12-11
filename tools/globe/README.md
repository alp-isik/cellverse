# Globe tools

The tools here build the data of the Globe view (`src/background/globe/`) once, offline. The page never reads the source data.

- `build-world-map.py` writes `public/globe/world-map.png` from the land files in `public/land/` (see `tools/land/README.md`). Run it again after a new build of `public/land/`. Needs numpy and Pillow.
- `build-city-lights.py` writes `src/background/globe/city-lights.js`, the city lights on the night side, from Natural Earth populated places. Needs pyshp (`python -m pip install pyshp`, MIT), like the land tool.

## The city lights, once

1. Download Natural Earth populated places, 10m, the simple version (public domain, about 650 KB): `https://naciscdn.org/naturalearth/10m/cultural/ne_10m_populated_places_simple.zip`.
2. Unzip it into `tools/globe/data/ne_10m_populated_places_simple/` (git ignores `tools/globe/data/`).
3. Run `python -I tools/globe/build-city-lights.py`.

Each light is `[latitude, longitude, thousands of people]`, rounded to 0.1 degree. The people are `POP_MAX`: the city with its suburbs where Natural Earth has that number. Places under 50,000 people are left out (`MIN_PEOPLE`).

## Credits

The page must show: Natural Earth (public domain).
