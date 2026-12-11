"""Fits the snow day stand-in of era5_months.py (SNOW_MM_PER_DAY) to the snow days saved for the
places of the climate study (study-places.json), and prints the result (see tools/climate/README.md).

ERA5's monthly means have the snowfall of a month, not its days. The stand-in is the snowfall in mm of
water over a fixed number of mm a snow day. It prints the number with the smallest error against the
daily ERA5 snow days the page got from Open-Meteo (days with 0.2 cm or more), for each place with saved
snow days. Then it prints the snow days of every place with SNOW_MM_PER_DAY, and checks them against
the study's days with 1 cm or more, which the snow days must reach.

Run: python tools/climate/fit-snow-days.py
"""

import json
from pathlib import Path

import numpy as np
from era5_months import (
    SNOW_MM_PER_DAY,
    get_days_in_month,
    get_point,
    get_snow_days,
    read_fields,
)

STUDY = json.loads((Path(__file__).resolve().parent / 'study-places.json').read_text('utf-8'))
CANDIDATES = np.arange(0.5, 6.01, 0.05)


def read_snowfall_at_places():
    """The snowfall of each year and month at each place, in mm of water: (snow_mm, days) lists."""
    points = {name: get_point(*place) for name, place in STUDY['places'].items()}
    fields = {name: [[] for _ in range(12)] for name in points}
    for year, month, values in read_fields('snowfall'):
        days = get_days_in_month(year, month)
        for name, (row, column) in points.items():
            fields[name][month - 1].append((values[row, column] * 1000 * days, days))
    return fields


def get_mean_snow_days(fields, snow_mm_per_day):
    """The mean snow days of each month for one place."""
    return [
        float(np.mean([get_snow_days(snow_mm, days, snow_mm_per_day) for snow_mm, days in month]))
        for month in fields
    ]


def get_error(snowfall, targets, snow_mm_per_day):
    """The root mean square error over the months of targets: {place: {month: days}}."""
    errors = []
    for name, months in targets.items():
        snow_days = get_mean_snow_days(snowfall[name], snow_mm_per_day)
        errors += [snow_days[int(month) - 1] - days for month, days in months.items()]
    return float(np.sqrt(np.mean(np.square(errors))))


def main():
    snowfall = read_snowfall_at_places()
    print('Best mm a snow day, against the daily ERA5 snow days of 0.2 cm or more:')
    for name in ['Istanbul', 'Vancouver']:
        snow_days = STUDY['savedClimates'][name]['snowDays']
        targets = {name: {str(month + 1): days for month, days in enumerate(snow_days)}}
        errors = [get_error(snowfall, targets, candidate) for candidate in CANDIDATES]
        best = CANDIDATES[int(np.argmin(errors))]
        print(f'  {name}: {best:.2f} mm, error {min(errors):.2f} days')
    print()
    print(f'Snow days with {SNOW_MM_PER_DAY} mm a snow day, January to December:')
    for name in STUDY['places']:
        snow_days = get_mean_snow_days(snowfall[name], SNOW_MM_PER_DAY)
        print(f'  {name:12} ' + ' '.join(f'{days:4.1f}' for days in snow_days))
    print()
    print("The study's days of 1 cm or more, a lower limit for the snow days:")
    for name, months in STUDY['snowDaysFrom1Cm'].items():
        if name == 'about':
            continue
        snow_days = get_mean_snow_days(snowfall[name], SNOW_MM_PER_DAY)
        for month, days in months.items():
            verdict = 'ok' if snow_days[int(month) - 1] >= days else 'TOO FEW'
            print(f'  {name} month {month}: {snow_days[int(month) - 1]:.1f} >= {days}: {verdict}')


if __name__ == '__main__':
    main()
