"""Builds the towns that a click on the globe can find (public/globe/towns.json) from Natural Earth.

The source is Natural Earth "populated places", 10m, the full version, because only that one has the
time zones (public domain). Download it once and unzip it into tools/globe/data/ (see
tools/globe/README.md). The page never reads it.

The file holds { countries: {code: name}, zones: [name], towns: [[name, country code, latitude,
longitude, place of the zone in zones, people]] }, the biggest town first.

1 of 6 towns has no time zone in the source, and some have one of another country. Those get the zone
of the nearest town of their country that has a right one, else the zone of the country.

Run it again after a new download:
  python -I tools/globe/build-towns.py
"""

import json
import math
import re
from pathlib import Path

import shapefile

ROOT = Path(__file__).resolve().parents[2]
SOURCE = (
    ROOT / 'tools' / 'globe' / 'data' / 'ne_10m_populated_places' / 'ne_10m_populated_places.dbf'
)
ZONE_COUNTRIES = ROOT / 'src' / 'ui' / 'zone-countries.js'
OUT = ROOT / 'public' / 'globe' / 'towns.json'

# About 1 km, like the places that the page asks the weather for.
DEGREES_DECIMALS = 2

# The names and the countries are the ones of the city search (GeoNames).
COUNTRY_NAMES = {
    'AX': 'Åland',
    'BS': 'Bahamas',
    'CD': 'DR Congo',
    'CG': 'Republic of the Congo',
    'CW': 'Curaçao',
    'FM': 'Micronesia',
    'GF': 'French Guiana',
    'GM': 'Gambia',
    'GP': 'Guadeloupe',
    'GS': 'South Georgia',
    'GW': 'Guinea-Bissau',
    'HK': 'Hong Kong',
    'MO': 'Macao',
    'MQ': 'Martinique',
    'NU': 'Niue',
    'NZ': 'New Zealand',
    'RE': 'Réunion',
    'SJ': 'Svalbard and Jan Mayen',
    'ST': 'São Tomé and Príncipe',
    'SZ': 'Eswatini',
    'TK': 'Tokelau',
    'TL': 'Timor-Leste',
    'US': 'United States',
    'VI': 'U.S. Virgin Islands',
    'XK': 'Kosovo',
    'YT': 'Mayotte',
}
CODES_BY_SOURCE_COUNTRY = {
    'Kosovo': 'XK',
    'Niue': 'NU',
    'Northern Cyprus': 'CY',
    'Somaliland': 'SO',
    'Tokelau': 'TK',
}
CODES_BY_ZONE = {'Europe/Simferopol': 'UA'}
# A few countries share a zone with a neighbour, and have none of their own in the source.
SHARED_ZONES = {'AX': 'Europe/Helsinki', 'IM': 'Europe/London', 'XK': 'Europe/Belgrade'}
# The stations of Antarctica that have a zone of their own. The others get the one of the nearest.
STATION_ZONES = {
    'Casey Station': 'Antarctica/Casey',
    'Davis Station': 'Antarctica/Davis',
    "Dumont d'Urville Station": 'Antarctica/DumontDUrville',
    'Mawson Station': 'Antarctica/Mawson',
    'McMurdo Station': 'Antarctica/McMurdo',
    'Palmer Station': 'Antarctica/Palmer',
    'Rothera Station': 'Antarctica/Rothera',
    'Showa Station': 'Antarctica/Syowa',
    'Troll Station': 'Antarctica/Troll',
    'Vostok Station': 'Antarctica/Vostok',
}
TOWN_NAMES = {'Londonderry/Derry': 'Derry', 'Washington,  D.C.': 'Washington'}


def read_zone_countries():
    """The country code of each time zone, as the page knows it."""
    text = ZONE_COUNTRIES.read_text(encoding='utf-8')
    return dict(re.findall(r'"([^"]+)":"([A-Z]{2})"', text))


def get_code(values):
    name = values['ADM0NAME']
    if values['TIMEZONE'] in CODES_BY_ZONE:
        return CODES_BY_ZONE[values['TIMEZONE']]
    return CODES_BY_SOURCE_COUNTRY.get(name, values['ISO_A2'])


def read_towns(path):
    """The towns of the source as dicts, and the name of each country."""
    reader = shapefile.Reader(str(path), encoding='utf-8')
    towns, countries = [], {}
    for record in reader.iterRecords():
        values = record.as_dict()
        code = get_code(values)
        countries.setdefault(code, COUNTRY_NAMES.get(code, values['ADM0NAME']))
        towns.append(
            {
                'name': TOWN_NAMES.get(values['NAME'], values['NAME']),
                'code': code,
                'latitude': round(values['LATITUDE'], DEGREES_DECIMALS),
                'longitude': round(values['LONGITUDE'], DEGREES_DECIMALS),
                'zone': STATION_ZONES.get(values['NAME'], values['TIMEZONE']),
                'people': max(0, values['POP_MAX']),
            }
        )
    return towns, countries


def get_distance(first, second):
    """How far apart 2 towns are, in degrees, near enough to find the nearest one."""
    turn = abs(first['longitude'] - second['longitude'])
    east = min(turn, 360 - turn) * math.cos(math.radians(first['latitude']))
    return math.hypot(first['latitude'] - second['latitude'], east)


def repair_zones(towns, zone_countries):
    """Gives each town a zone of its own country."""

    def is_right(town):
        if town['zone'] == '':
            return False
        own = zone_countries.get(town['zone']) == town['code']
        return own or town['zone'] == SHARED_ZONES.get(town['code'])

    right = [town for town in towns if is_right(town)]
    repaired = 0
    for town in towns:
        if is_right(town):
            continue
        repaired += 1
        neighbours = [other for other in right if other['code'] == town['code']]
        if neighbours:
            town['zone'] = min(neighbours, key=lambda other: get_distance(town, other))['zone']
        else:
            zones = [zone for zone, code in zone_countries.items() if code == town['code']]
            town['zone'] = SHARED_ZONES.get(town['code']) or zones[0]
            print(f'{town["name"]}: {town["zone"]}, one of {len(zones)} of {town["code"]}')
    print(f'{repaired} of {len(towns)} towns got the zone of a neighbour or of their country')


def main():
    towns, countries = read_towns(SOURCE)
    repair_zones(towns, read_zone_countries())
    towns.sort(key=lambda town: (-town['people'], town['name'], town['latitude']))
    zones = sorted({town['zone'] for town in towns})
    rows = [
        [
            town['name'],
            town['code'],
            town['latitude'],
            town['longitude'],
            zones.index(town['zone']),
            town['people'],
        ]
        for town in towns
    ]
    content = {'countries': dict(sorted(countries.items())), 'zones': zones, 'towns': rows}
    text = json.dumps(content, ensure_ascii=False, separators=(',', ':'))
    OUT.write_text(text + '\n', encoding='utf-8', newline='\n')
    print(f'Wrote {OUT.relative_to(ROOT)}: {len(rows)} towns, {OUT.stat().st_size // 1024} KB')


if __name__ == '__main__':
    main()
