# Globe tools

The tools here build the data of the Globe view (`src/world/globe/`) once, offline. The page never reads the source data.

- `build-earth.py` paints the Earth: `earth.webp` (the colors at noon, 4096 x 2048), `relief.webp` (4 grey maps, one under the other: how steep the land is to the east and to the north, the clouds, the city lights) and `seasons.webp` (snow and sea ice in the 12 months). About 1.2 MB in all. It reads the raw data of `tools/land/` and `tools/climate/` (see their README). The colors follow the warmth and the rain of the year, a sea has its real depth, and the clouds are noise that was pulled around storms. Needs numpy, Pillow and rasterio. About 2 minutes. The same data always gives the same files.
- `make-first-maps.py` makes a small copy of them, `public/globe/first/` (73 KB), which shows while the big ones are on the way. Run it after `build-earth.py`. Needs Pillow.
- `build-world-map.py` writes the map of the coarse globe, `public/globe/world-map.png` from the land files in `public/land/` (see `tools/land/README.md`). Run it again after a new build of `public/land/`. Needs numpy and Pillow.
- `build-towns.py` writes `public/globe/towns.json` (300 KB, 137 KB on the way): the towns that a press on the globe finds, with their country, time zone and people, from the full version of Natural Earth populated places. Needs pyshp.
- `build-city-lights.py` writes `src/world/globe/city-lights.js`, the city lights on the night side, from Natural Earth populated places. Needs pyshp (`python -m pip install pyshp`, MIT), like the land tool.

## The city lights, once

1. Download Natural Earth populated places, 10m, the simple version (public domain, about 650 KB): `https://naciscdn.org/naturalearth/10m/cultural/ne_10m_populated_places_simple.zip`.
2. Unzip it into `tools/globe/data/ne_10m_populated_places_simple/` (git ignores `tools/globe/data/`).
3. Run `python -I tools/globe/build-city-lights.py`.

Each light is `[latitude, longitude, thousands of people]`, rounded to 0.1 degree. The people are `POP_MAX`: the city with its suburbs where Natural Earth has that number. Places under 50,000 people are left out (`MIN_PEOPLE`).

## The towns, once

1. Download the full version of the same places, the only one with the time zones (public domain, about 2.8 MB): `https://naciscdn.org/naturalearth/10m/cultural/ne_10m_populated_places.zip`.
2. Unzip it into `tools/globe/data/ne_10m_populated_places/`.
3. Run `python -I tools/globe/build-towns.py`.

1 of 6 towns has no time zone there, or one of another country. It gets the zone of the nearest town of its country. For about 4 of 100 that is wrong, so the page takes the zone that comes with the weather.

## Credits

The page must show: Natural Earth (public domain), NOAA ETOPO 2022 (public domain) and ERA5 (CC BY 4.0).
