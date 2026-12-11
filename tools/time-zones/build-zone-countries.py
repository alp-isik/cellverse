"""Builds the table from time zone to country (src/ui/zone-countries.js) from the IANA time zone
database (public domain).

The page reads the visitor's time zone, like "Europe/Oslo", and writes the time and the units in the
style of its country (see src/ui/visitor-format.js). The source is zone.tab, with one line for each
zone of each country, and the old names that browsers still give, like "Asia/Calcutta", from the
file backward. The tool downloads both into tools/time-zones/data/ (git ignores it).

Run it again for a new release of the database:
  python -I tools/time-zones/build-zone-countries.py
"""

import urllib.request
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
DATA_DIR = ROOT / 'tools' / 'time-zones' / 'data'
OUT = ROOT / 'src' / 'ui' / 'zone-countries.js'
SOURCE_URL = 'https://data.iana.org/time-zones/data/'
SOURCE_FILES = ['zone.tab', 'backward', 'version']

# Old names of a time of day, not of a place, like "CET". They have no country.
GENERIC_ZONES = {'CET', 'EET', 'MET', 'WET', 'EST', 'MST', 'HST'}
# Old names that backward links to a zone with the same clock in another country, with no "#=" to
# the right one. The country is from the comments of zone.tab, like "Chuuk/Truk, Yap" for FM.
OLD_NAME_COUNTRIES = {
    'Africa/Timbuktu': 'ML',
    'America/Coral_Harbour': 'CA',
    'Atlantic/Jan_Mayen': 'SJ',
    'Pacific/Yap': 'FM',
}
ZONES_PER_LINE = 4


def download_sources():
    """Downloads the source files into DATA_DIR, each time, so the table follows the newest
    release."""
    DATA_DIR.mkdir(parents=True, exist_ok=True)
    for name in SOURCE_FILES:
        with urllib.request.urlopen(SOURCE_URL + name, timeout=30) as response:
            (DATA_DIR / name).write_bytes(response.read())


def read_data_lines(name):
    """The lines of a source file with data, without the comment lines and the empty lines."""
    text = (DATA_DIR / name).read_text(encoding='utf-8')
    return [line for line in text.splitlines() if line.strip() != '' and not line.startswith('#')]


def read_zone_tab():
    """Each zone of zone.tab and its country, like {'Europe/Oslo': 'NO'}. A line is: country code,
    place, zone name, comment, split by tabs."""
    countries = {}
    for line in read_data_lines('zone.tab'):
        country, _place, zone = line.split('\t')[:3]
        # A zone with more than one line keeps its first country.
        countries.setdefault(zone, country)
    return countries


def read_old_names(countries):
    """The old names of the file backward that have a country, like {'Asia/Calcutta': 'IN'}.

    A line is "Link TARGET OLD-NAME", sometimes with "#= TARGET1" at the end: TARGET1 is the zone the
    old name belongs to, when TARGET is a zone of another country (Africa/Asmera, Eritrea, links to
    Africa/Nairobi, Kenya, with "#= Africa/Asmara"). An old name with no country in zone.tab, like
    "Etc/UCT", is left out."""
    old_names = {}
    for line in read_data_lines('backward'):
        fields = line.split()
        if fields[0] != 'Link':
            continue
        target, old_name = fields[1], fields[2]
        if old_name in countries or old_name in GENERIC_ZONES:
            continue
        if fields[3:4] == ['#='] and fields[4] in countries:
            target = fields[4]
        if old_name in OLD_NAME_COUNTRIES:
            old_names[old_name] = OLD_NAME_COUNTRIES[old_name]
        elif target in countries:
            old_names[old_name] = countries[target]
    return old_names


def main():
    download_sources()
    version = (DATA_DIR / 'version').read_text(encoding='utf-8').strip()
    countries = read_zone_tab()
    old_names = read_old_names(countries)
    table = {**countries, **old_names}
    entries = [f'"{zone}":"{table[zone]}"' for zone in sorted(table)]
    lines = []
    for start in range(0, len(entries), ZONES_PER_LINE):
        lines.append('  ' + ','.join(entries[start : start + ZONES_PER_LINE]) + ',\n')
    header = (
        '// The country of each time zone, like "Europe/Oslo": "NO", also for the old names that\n'
        '// browsers still give, like "Asia/Calcutta". A zone with no country, like "UTC", is not in\n'
        '// it.\n'
        f'// Source: the IANA time zone database {version}, zone.tab and backward (public domain).\n'
        '// Made by tools/time-zones/build-zone-countries.py: do not edit, change the tool and run\n'
        '// it again.\n\n'
        '// prettier-ignore\n'
        'export const ZONE_COUNTRIES = {\n'
    )
    OUT.write_text(header + ''.join(lines) + '};\n', encoding='utf-8', newline='\n')
    print(
        f'Wrote {OUT.relative_to(ROOT)}: {len(countries)} zones and {len(old_names)} old names, '
        f'{OUT.stat().st_size // 1024} KB'
    )


if __name__ == '__main__':
    main()
