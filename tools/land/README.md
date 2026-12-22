# Land facts

`build-land.py` builds the land facts of the whole world once, offline. The page reads them from `public/land/` (see `src/place/land.js`).

For each cell of 0.05 degrees (about 5.5 km) there are 5 facts: the distance to the sea, to a lake (1 km² or more) and to a big river, the relief (highest minus lowest point within about 9 km), and the mean height. Each block of 10 x 10 degrees is one greyscale PNG with the 5 facts as layers. A block that is only sea has no file.

## Setup, once

1. Install the Python packages (all free, BSD or MIT):
   ```
   python -m pip install numpy rasterio pyshp
   ```
2. Download the data into `tools/land/data/` (git ignores the folder, about 1 GB):
   - Natural Earth 10m, public domain, from `https://raw.githubusercontent.com/nvkelso/natural-earth-vector/master/geojson/`: `ne_10m_land.geojson`, `ne_10m_lakes.geojson`, `ne_10m_lakes_europe.geojson`, `ne_10m_lakes_north_america.geojson`, and `ne_10m_rivers_lake_centerlines.geojson` saved as `ne_10m_rivers.geojson`.
   - HydroLAKES points, CC BY 4.0: `https://data.hydrosheds.org/file/hydrolakes/HydroLAKES_points_v10_shp.zip`, unzipped.
   - NOAA ETOPO 2022, 60 arc seconds, public domain: `https://www.ngdc.noaa.gov/mgg/global/relief/ETOPO2022/data/60s/60s_surface_elev_gtif/ETOPO_2022_v1_60s_N90W180_surface.tif`, saved as `etopo_60s_surface.tif`.

## Build

```
python tools/land/build-land.py           all blocks
python tools/land/build-land.py N50E010   only some blocks, for a test
```

## Waves

`python tools/land/build-waves.py` needs only `ne_10m_land.geojson`. It writes how open the sea is at every coast into `public/waves/`: over how much water the wind can blow. The beach has big waves only at an ocean (see `src/place/waves.js`).

## Land types

Desert, steppe, savanna and tundra come from the climate (the Köppen rules in `src/place/climate.js`), not from a land cover map. So the build needs no login anywhere.

## Credits

The page must show these: Natural Earth (public domain), HydroLAKES (Messager et al. 2016, CC BY 4.0), NOAA ETOPO 2022 (public domain).
