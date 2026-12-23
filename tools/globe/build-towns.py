"""Builds the towns that a click on the globe can find (public/globe/towns.json).

Natural Earth "populated places" (10m, public domain) says which towns are in the list. Where each one
is, its people and its time zone come from GeoNames (CC BY 4.0), like the answers of the city search:
so a town has the same scene and weather when it is searched and when it is pressed. Download both once
into tools/globe/data/ (see tools/globe/README.md). The page never reads them.

The file holds { countries: {code: name}, zones: [name], towns: [[name, country code, latitude,
longitude, place of the zone in zones, people, people with the suburbs]] }, the biggest town first. The
last number is the one of Natural Earth: a press between twin cities means the main one.

About 1 of 17 towns is not in GeoNames under its name or its id, and keeps what Natural Earth says. When its time
zone is missing there, or is one of another country, it gets the zone of the nearest town of its country
that has a right one, else the zone of the country.

Run it again after a new download:
  python -I tools/globe/build-towns.py
"""

import json
import math
import re
import unicodedata
from collections import defaultdict
from pathlib import Path

import shapefile

ROOT = Path(__file__).resolve().parents[2]
SOURCE = (
    ROOT / 'tools' / 'globe' / 'data' / 'ne_10m_populated_places' / 'ne_10m_populated_places.dbf'
)
GEONAMES = ROOT / 'tools' / 'globe' / 'data' / 'geonames' / 'cities500.txt'
ZONE_COUNTRIES = ROOT / 'src' / 'ui' / 'zone-countries.js'
OUT = ROOT / 'public' / 'globe' / 'towns.json'

# About 1 km, like the places that the page asks the weather for.
DEGREES_DECIMALS = 2
# The same town is at most this far apart in the two sources, in degrees.
SAME_TOWN_DEGREES = 0.3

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
    'TR': 'Türkiye',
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
                'people_with_suburbs': max(0, values['POP_MAX']),
                'geonames_id': values['GEONAMESID'],
            }
        )
    return towns, countries


def get_distance(first, second):
    """How far apart 2 towns are, in degrees, near enough to find the nearest one."""
    turn = abs(first['longitude'] - second['longitude'])
    east = min(turn, 360 - turn) * math.cos(math.radians(first['latitude']))
    return math.hypot(first['latitude'] - second['latitude'], east)


def to_plain(name):
    """A name to compare with another one: small letters, with no marks."""
    letters = unicodedata.normalize('NFD', name)
    return ''.join(letter for letter in letters if not unicodedata.combining(letter)).lower()


def read_geonames(path):
    """The places of GeoNames as dicts, in lists by their whole degrees, to find the near ones fast."""
    places = defaultdict(list)
    for line in path.read_text(encoding='utf-8').splitlines():
        # The columns: https://download.geonames.org/export/dump/readme.txt
        fields = line.split('\t')
        place = {
            'id': int(fields[0]),
            'name': fields[1],
            'names': {to_plain(fields[1]), to_plain(fields[2])},
            'other_names': {to_plain(name) for name in fields[3].split(',')},
            'latitude': float(fields[4]),
            'longitude': float(fields[5]),
            'code': fields[8],
            'people': int(fields[14]),
            'zone': fields[17],
        }
        places[math.floor(place['latitude']), math.floor(place['longitude'])].append(place)
    return places


def find_same_town(town, places):
    """The place of GeoNames that the search gives for a town, or None.

    The biggest one with that name comes first, like in the search. The id in Natural Earth alone comes
    last: it is sometimes the one of a suburb, or of a town on another continent.
    """
    north, east = math.floor(town['latitude']), math.floor(town['longitude'])
    near = [
        place
        for latitude in range(north - 1, north + 2)
        for longitude in range(east - 1, east + 2)
        for place in places.get((latitude, longitude), [])
        if place['code'] == town['code'] and get_distance(town, place) <= SAME_TOWN_DEGREES
    ]
    name = to_plain(town['name'])
    with_id = [place for place in near if place['id'] == town['geonames_id']]
    same = (
        [place for place in near if name in place['names']]
        or [place for place in with_id if name in place['other_names']]
        or [place for place in near if name in place['other_names']]
        or with_id
    )
    return max(same, key=lambda place: place['people'], default=None)


def take_geonames(towns, places):
    """The towns with the place, the people and the time zone that they have in GeoNames.

    A name that GeoNames does not know, like a spelling mistake, becomes the one of GeoNames: the search
    finds a town of a shared link by its name. A town that Natural Earth has twice stays once.
    """
    kept, seen, renamed = [], set(), []
    for town in towns:
        same = find_same_town(town, places)
        town['is_zone_known'] = same is not None
        if same is None:
            kept.append(town)
            continue
        if same['id'] in seen:
            print(f'{town["name"]} is there twice')
            continue
        seen.add(same['id'])
        kept.append(town)
        if to_plain(town['name']) not in same['names'] | same['other_names']:
            renamed.append(f'{town["name"]} > {same["name"]}')
            town['name'] = same['name']
        town['latitude'] = round(same['latitude'], DEGREES_DECIMALS)
        town['longitude'] = round(same['longitude'], DEGREES_DECIMALS)
        town['people'] = same['people']
        town['zone'] = same['zone']
    print(f'{len(seen)} of {len(kept)} towns are in GeoNames, {len(renamed)} with another name:')
    print(', '.join(renamed))
    return kept


def repair_zones(towns, zone_countries):
    """Gives each town that is not in GeoNames a zone of its own country."""

    def is_right(town):
        if town['is_zone_known']:
            return True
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
    towns.sort(key=lambda town: (-town['people_with_suburbs'], town['name'], town['latitude']))
    towns = take_geonames(towns, read_geonames(GEONAMES))
    repair_zones(towns, read_zone_countries())
    zones = sorted({town['zone'] for town in towns})
    rows = [
        [
            town['name'],
            town['code'],
            town['latitude'],
            town['longitude'],
            zones.index(town['zone']),
            town['people'],
            town['people_with_suburbs'],
        ]
        for town in towns
    ]
    content = {'countries': dict(sorted(countries.items())), 'zones': zones, 'towns': rows}
    text = json.dumps(content, ensure_ascii=False, separators=(',', ':'))
    OUT.write_text(text + '\n', encoding='utf-8', newline='\n')
    print(f'Wrote {OUT.relative_to(ROOT)}: {len(rows)} towns, {OUT.stat().st_size // 1024} KB')


if __name__ == '__main__':
    main()
