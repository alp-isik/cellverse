# Climate grid

The tools here build the climate of the whole world once, offline, from ERA5. The page reads it from `public/climate/` (see `src/place/climate-grid.js`). Where a block has no file, the page asks Open-Meteo for the place, as before.

For each ERA5 point (0.25 degrees, about 28 km) there are the 12 month means of 2010-2019: the temperature, the snow days and the rain, and the height of the point. The page takes the nearest point and corrects it to the height of the place from the land grid: the temperature by 0.65 °C for each 100 m, and the snow days by the share of freezing days (see Snow days).

## Why ERA5, and how the seasons follow from it

ERA5 is weather rebuilt from real measurements. Of 4 sources checked against the station normals of 22 cities (1991-2020; the tools call this "the study"), it was the closest: a mean error of 0.9 °C, against 1.1 for Open-Meteo's best match, 1.2 for ERA5-Land and 1.3 for a climate model. The others are too cold in mountain cities.

- **A place needs 2 decimals.** With 1 decimal, Tromsø lay on a mountain of 699 m, and was 4 °C too cold.
- **Snow makes winter:** a month with 1 snow day or more on average is winter. Snow adds winter months and never takes one away: Ankara is cold enough in December, but has snow days only in January. A stricter rule ("snow in most years") gave Vancouver no winter.
- **No fixed limits for summer and winter:** with "over 18 °C is summer", Oslo, Bergen and London had none. The rule takes the warmest and the coldest months of each place (`src/place/climate-rules.js`).
- **The summer of the calendar counts whole** when the 3 warmest months touch it. By the sea they come up to 2 months late: Melbourne had spring in December, Lisbon and Seattle in June.
- **Open-Meteo is only the backup:** the 10 years of one place count as about 261 calls, and a visitor has 5,000 an hour.
- **Accepted:** Vancouver gets winter from November to March, not from December to February. Its ERA5 point is a snowy slope at 224 m.

## Setup, once

1. Install the Python packages (all free: cdsapi Apache 2.0, numpy and rasterio BSD):
   ```
   python -m pip install cdsapi numpy rasterio
   ```
   rasterio must read GRIB. The usual wheels from pip do.
2. Make a free account at the Copernicus Climate Data Store (CDS), accept the licence of ERA5 on the page of the dataset, and put the key in `.env` (git ignores it, see `.env.example`):
   ```
   CDSAPI_URL=https://cds.climate.copernicus.eu/api
   CDSAPI_KEY=<your key>
   ```
3. Download the data into `tools/climate/data/` (git ignores the folder, about 750 MB):
   ```
   python tools/climate/download-era5.py test   a tiny piece of each file, to check the names
   python tools/climate/download-era5.py        the 4 files
   ```
   It skips a file that is there already.

## The data

The dataset `reanalysis-era5-single-levels-monthly-means`, product `monthly_averaged_reanalysis`, the whole world at 0.25 degrees, the years 2010-2019 at 00:00, as GRIB. 4 requests:

| File                            | Variable                  | Fields | Unit in the file             |
| ------------------------------- | ------------------------- | ------ | ---------------------------- |
| `era5-2m_temperature.grib`      | 2 m temperature           | 120    | K                            |
| `era5-total_precipitation.grib` | total precipitation       | 120    | m a day                      |
| `era5-snowfall.grib`            | snowfall (water)          | 120    | m of water a day             |
| `era5-geopotential.grib`        | geopotential (the ground) | 1      | m²/s² (height = z / 9.80665) |

The CDS gives the points from 180 west to 179.75 east. `era5_months.py` checks the grid before it reads.

## Build

```
python tools/climate/fit-snow-days.py           the snow day fit (see below)
python tools/climate/build-climate.py           all tiles, about 20 s
python tools/climate/build-climate.py N50E010   only some tiles, for a test
node tools/climate/check-climate.js             the gate (see below)
```

`build-climate.py` writes a file for each block of 10 x 10 degrees that has a land file (`public/land/NAME.png`), with the same name. 460 files, 8.5 MB.

## Snow days

ERA5's monthly means have the snowfall of a month, not the days it fell on. The page counts a snow day from 0.2 cm of snow (`SNOW_DAY_FROM_CM` in `climate.js`), and Open-Meteo counts 1 mm of water as 0.7 cm of snow. So the stand-in, for each year and month with the snowfall S in mm of water: no snow day when S is under 0.29 mm, else S / 4 days, at least 1 and at most the days of the month. Then the mean of the 10 years. The 4 mm (`SNOW_MM_PER_DAY` in `era5_months.py`) fits Istanbul's daily ERA5 snow days best (`fit-snow-days.py`).

The tiles hold the snow days of the ERA5 point. The page moves them to the height of the place (`correctSnowDaysForHeight` in `climate-grid.js`): snow falls on the days below 0 °C, and the daily means of a month spread around its mean (logistic, scale 2 °C). So the share of freezing days in a month with a mean of T °C is 1 / (1 + e^(T / 2)), and a place lower and warmer than its point gets the point's snow days times its share over the point's share. A place higher than its point keeps the point's snow days. Why: an ERA5 point on a slope above a coastal city gets snow that falls as rain in the city (Vancouver).

## The byte layout

Each file is a greyscale PNG, 8 bits a pixel, 41 pixels wide and 2009 high: 49 layers of 41 x 41 points on top of each other. The points are 0.25 degrees apart, both edges included, so the edge points are in 2 files. Row 0 of a layer is the north edge, column 0 the west edge. Each row is stored as its difference to the row above (PNG filter 2), which makes the files smaller. A browser reads any PNG filter.

| Layers | Value                                           | Byte                                                                               |
| ------ | ----------------------------------------------- | ---------------------------------------------------------------------------------- |
| 0-11   | the temperature of each month, high byte        | the temperature in tenths of a degree C, plus 100 °C, in 2 bytes: high × 256 + low |
| 12-23  | the temperature of each month, low byte         | (see above)                                                                        |
| 24-35  | the snow days of each month                     | tenths of a day, at most 25.5                                                      |
| 36-47  | the rain of each month (rain and snow as water) | steps of 4 mm, at most 1020 mm                                                     |
| 48     | the height of the ERA5 point                    | steps of 25 m, the sea 0 m                                                         |

Example: a high byte of 4 and a low byte of 41 are 4 × 256 + 41 = 1065 tenths, so 106.5 - 100 = 6.5 °C.

## The gate

`check-climate.js` reads the tiles the way the page does, for 22 places with known station normals (`study-places.json`), and prints their months next to the saved numbers. A new build must pass it: for each place with a saved Open-Meteo climate, the same seasons, weather kinds, mild winter and rainforest as the page's rules give with the saved numbers, and the temperatures within 0.5 °C. A winter month may flip only when its snow days are within 0.5 of the 1 day limit, or when the place is in `acceptedSeasonDifferences` with a reason (Vancouver). The tool prints each such month. Also, every month the study counts as snowy has 1 snow day or more, and the places with no snow get no snow weather.

## License

ERA5: Hersbach, H. et al. (2023): ERA5 monthly averaged data on single levels from 1940 to present. Copernicus Climate Change Service (C3S) Climate Data Store (CDS), [doi.org/10.24381/cds.f17050d7](https://doi.org/10.24381/cds.f17050d7). The licence is CC BY 4.0. The page shows "Contains modified Copernicus Climate Change Service information" in its credits (`index.html`).
