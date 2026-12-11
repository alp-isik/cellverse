# Time zone tool

`build-zone-countries.py` writes `src/ui/zone-countries.js`: the country of each time zone, like `"Europe/Oslo": "NO"`. With Auto, the page writes the time and the units in the style of the country of the visitor's time zone (see `src/ui/visitor-format.js`). A web page cannot read the region setting of the computer, but it can read the time zone.

## Run it

Run `python -I tools/time-zones/build-zone-countries.py`. It needs only Python, no packages.

It downloads `zone.tab`, `backward` and `version` from `https://data.iana.org/time-zones/data/` into `tools/time-zones/data/` (git ignores it), each time, so the table follows the newest release. Run it again for a new release of the database.

- `zone.tab` gives one line for each zone of each country. A zone with more than one line keeps its first country.
- `backward` gives the old names that browsers still give, like `Asia/Calcutta` and `Europe/Kiev`. An old name gets the country of the zone it links to. A few old names link to a zone with the same clock in another country: `OLD_NAME_COUNTRIES` in the tool gives their own country.
- A zone with no country, like `UTC` or `Etc/GMT+1`, is not in the table. Then the page falls back to the browser language.

## Source and license

The IANA time zone database (tzdb), `https://www.iana.org/time-zones`. The files are in the public domain, so the page needs no credit.
