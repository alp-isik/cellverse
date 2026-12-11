"""Downloads the ERA5 monthly means the climate tool builds from, once (see tools/climate/README.md).

It asks the Copernicus Climate Data Store (CDS) for 4 files: the 2 m temperature, the total
precipitation and the snowfall of each month of 2010-2019, and the height of the ground (the
geopotential). It skips a file that is there already. The CDS key comes from .env (CDSAPI_URL and
CDSAPI_KEY). The tool never prints it.

Run: python tools/climate/download-era5.py          (the 4 files, about 750 MB)
     python tools/climate/download-era5.py test     (a tiny piece of each, to check the names)
"""

import sys
import time
from pathlib import Path

import cdsapi

ROOT = Path(__file__).resolve().parents[2]
DATA = ROOT / 'tools' / 'climate' / 'data'
DATASET = 'reanalysis-era5-single-levels-monthly-means'
YEARS = [str(year) for year in range(2010, 2020)]
MONTHS = [f'{month:02d}' for month in range(1, 13)]
# The file name of each variable, and its years. The ground height does not change, so one month is
# enough.
FILES = {
    '2m_temperature': YEARS,
    'total_precipitation': YEARS,
    'snowfall': YEARS,
    'geopotential': ['2019'],
}
# A box of 1 x 1 degree around Oslo (north, west, south, east), for the test.
TEST_AREA = [60, 10, 59, 11]


def read_env():
    """The values of .env in the project folder, by name."""
    values = {}
    for line in (ROOT / '.env').read_text(encoding='utf-8').splitlines():
        line = line.strip()
        if line == '' or line.startswith('#') or '=' not in line:
            continue
        name, value = line.split('=', 1)
        values[name.strip()] = value.strip().strip('"').strip("'")
    return values


def make_request(variable, years, is_test):
    request = {
        'product_type': ['monthly_averaged_reanalysis'],
        'variable': [variable],
        'year': years,
        'month': MONTHS,
        'time': ['00:00'],
        'data_format': 'grib',
        'download_format': 'unarchived',
    }
    if variable == 'geopotential':
        request['month'] = ['01']
    if is_test:
        request['year'] = ['2019']
        request['month'] = ['01']
        request['area'] = TEST_AREA
    return request


def main():
    is_test = sys.argv[1:] == ['test']
    env = read_env()
    client = cdsapi.Client(url=env['CDSAPI_URL'], key=env['CDSAPI_KEY'], quiet=True, progress=False)
    DATA.mkdir(parents=True, exist_ok=True)
    for variable, years in FILES.items():
        name = f'test-{variable}.grib' if is_test else f'era5-{variable}.grib'
        path = DATA / name
        if path.exists():
            print(f'{name}: there already, {path.stat().st_size / 1e6:.1f} MB')
            continue
        print(f'{name}: asking the CDS...', flush=True)
        start = time.time()
        # The download goes to a part file first, so a broken download is never taken for a whole one.
        part = path.with_suffix('.part')
        client.retrieve(DATASET, make_request(variable, years, is_test), str(part))
        part.rename(path)
        minutes = (time.time() - start) / 60
        print(f'{name}: {path.stat().st_size / 1e6:.1f} MB in {minutes:.0f} min', flush=True)


if __name__ == '__main__':
    main()
