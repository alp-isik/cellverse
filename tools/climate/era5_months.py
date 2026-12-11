"""Reads the ERA5 files of tools/climate/data/ (see download-era5.py) into the climate of each
calendar month at each point of the ERA5 grid: the mean temperature, the rain and the snow days.
build-climate.py and fit-snow-days.py use it.
"""

import calendar
import datetime
from pathlib import Path

import numpy as np
import rasterio

DATA = Path(__file__).resolve().parent / 'data'
# The ERA5 grid of the CDS files: points every 0.25 degrees, 721 rows from 90 north (row 0) to 90
# south, and 1440 columns from 180 west to 179.75 east.
STEP = 0.25
ROWS = 721
COLUMNS = 1440
NORTH = 90
WEST = -180
YEARS = 10
GRAVITY = 9.80665
# A day with 0.2 cm of snow or more is a snow day (SNOW_DAY_FROM_CM in src/place/climate.js), and
# Open-Meteo counts 1 mm of water as 0.7 cm of snow. So a month with less snowfall than this, in mm of
# water, has no snow day.
SNOW_MONTH_FROM_MM = 0.29
# The stand-in for the snow days of a month: its snowfall in mm of water divided by this. ERA5's
# monthly means have no days, so this was fitted to Istanbul's daily ERA5 snow days that the page got
# from Open-Meteo (see fit-snow-days.py and docs/climate-study.md).
SNOW_MM_PER_DAY = 4.0


def read_fields(variable):
    """Each field of a variable's file, in the order of the file: (year, month, values), with the
    values in the file's own unit (no conversion by GDAL)."""
    with (
        rasterio.Env(GRIB_NORMALIZE_UNITS='NO'),
        rasterio.open(DATA / f'era5-{variable}.grib') as file,
    ):
        # The bounds of a pixel are half a step around its point.
        first_point = (file.bounds.top - STEP / 2, file.bounds.left + STEP / 2)
        if (file.height, file.width) != (ROWS, COLUMNS) or first_point != (NORTH, WEST):
            raise ValueError(f'{variable}: not the expected grid: {file.bounds}')
        for band in range(1, file.count + 1):
            stamp = int(file.tags(band)['GRIB_VALID_TIME'])
            # An accumulated field (rain, snow) is stamped 18:00 on the day before the month starts.
            # One day later is always in the month.
            day = datetime.datetime.fromtimestamp(stamp + 86400, datetime.UTC)
            yield day.year, day.month, file.read(band).astype(np.float64)


def get_days_in_month(year, month):
    return calendar.monthrange(year, month)[1]


def get_snow_days(snow_mm, days, snow_mm_per_day=SNOW_MM_PER_DAY):
    """The stand-in for the snow days of one month, from its snowfall in mm of water: none below
    SNOW_MONTH_FROM_MM, else the snowfall over snow_mm_per_day, at least 1 and at most the days of
    the month."""
    snow_days = np.clip(snow_mm / snow_mm_per_day, 1, days)
    return np.where(snow_mm < SNOW_MONTH_FROM_MM, 0.0, snow_days)


def get_month_means(variable, to_value):
    """The mean of each calendar month over the years: 12 grids. to_value(values, year, month) gives
    the value of one month from its field."""
    sums = np.zeros((12, ROWS, COLUMNS))
    counts = np.zeros(12)
    for year, month, values in read_fields(variable):
        sums[month - 1] += to_value(values, year, month)
        counts[month - 1] += 1
    if not np.all(counts == YEARS):
        raise ValueError(f'{variable}: not {YEARS} years of each month: {counts}')
    return sums / counts[:, None, None]


def to_celsius(values, year, month):
    return values - 273.15


def to_month_rain_mm(values, year, month):
    """The month mean of the total precipitation is in m a day."""
    return values * 1000 * get_days_in_month(year, month)


def to_snow_days(values, year, month):
    """The month mean of the snowfall is in m of water a day."""
    days = get_days_in_month(year, month)
    return get_snow_days(values * 1000 * days, days)


def read_climate():
    """The 12 month means of the temperature in C, the rain in mm and the snow days, and the height
    of the ground in m, for every point."""
    print('Reading the temperature...', flush=True)
    temperatures = get_month_means('2m_temperature', to_celsius)
    print('Reading the rain...', flush=True)
    rain = get_month_means('total_precipitation', to_month_rain_mm)
    print('Reading the snow...', flush=True)
    snow_days = get_month_means('snowfall', to_snow_days)
    _, _, geopotential = next(read_fields('geopotential'))
    return {
        'temperatures': temperatures,
        'rain': rain,
        'snow_days': snow_days,
        'heights': geopotential / GRAVITY,
    }


def get_point(latitude, longitude):
    """The row and column of the nearest grid point."""
    row = round((NORTH - latitude) / STEP)
    column = round((longitude - WEST) / STEP) % COLUMNS
    return row, column
