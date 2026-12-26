# The files that a script made

`tools/` holds the scripts. The app never needs them, and most of them run once. One runs every day. The head of each file says how.

- `build-places.js` makes `src/places/big-places.json`, `small-places.json` and `more-names.json` from the lists of GeoNames.
- `build-america.js` makes `src/cameras/america/cameras.json` from `america-views.txt`: the cameras of the Americas, picked by eye from the lists of the U.S. Geological Survey, the National Park Service and PhenoCam.
- `build-stations.js` makes `src/cameras/finland/stations.json` from `finland-views.txt`: the views of the road cameras of Finland that show a lake, the sea, a fell or a town, 23 out of 2,251, picked by eye.
- `build-roads-norway.js` makes `src/cameras/roads/norway.json` from the open list of the Norwegian Public Roads Administration, and `road-rows.js` holds what such lists share.
- `build-roads-finland.js` and `build-roads-iceland.js` make `src/cameras/roads/finland.json` and `iceland.json`: plain views of the road. Cameras within 550 m of each other share a dot, 6 at most (`MOST_ON_A_SPOT` in `road-rows.js`).
- `build-roads-british-columbia.js`, `build-roads-iowa.js` and `build-roads-austin.js` make the same lists for North America. `look-at-road-pictures.py` looks at each camera once for them, and `road-pictures.js` leaves out the dead ones.
- `build-roads-california.js` makes the list of California, with the addresses of its live videos.
- `build-roads-taiwan.js` makes the list of Taiwan.
- `build-roads-keelung.js` makes the list of Keelung from its list, with the English words for each street.
- `build-roads-singapore.js` makes the list of Singapore, with the words for each spot.
- `build-roads-toronto.js` and `build-roads-newfoundland.js` make the lists of the cameras of Toronto, and of Newfoundland and Labrador.
- `build-roads-spain.js`, `build-roads-malaga.js`, `build-roads-new-south-wales.js` and `build-roads-calgary.js` make the lists of Spain, Málaga, New South Wales and Calgary.
- `build-roads-surrey.js` makes the list of Surrey in British Columbia: its roads, shops and stations, picked by eye.
- `build-roads-london.js`, `build-roads-luxembourg.js`, `build-roads-biscay.js`, `build-roads-catalonia.js`, `build-roads-lyon.js`, `build-roads-brenner.js`, `build-roads-vigo.js` and `build-roads-vitoria.js` make the lists of these places, with one camera for each corner.
- `build-roads-oregon.js`, `build-roads-ohio.js` and `build-roads-ontario.js` make the lists of Oregon, Ohio and Ontario.
- `build-roads-seattle.js` makes the list of Seattle from its open data, and the map of the city gives the name of each picture.
- `build-roads-buoys.js` makes the list of the weather buoys, with the best one of the six views in the picture of each.
- `build-roads-american-rivers.js` makes the list of the cameras at the rivers of the United States, without the ones that show only a ruler or a pipe.
- `count-lists.js` makes `src/cameras/counts.json`: how many cameras and live videos there are, for the number on the screen. Run it after each change of a list.
- `check-cameras.js` makes `down.json`: the cameras and live videos that do not work, so the site can hide them. The job "Deploy to GitHub Pages" runs it once a day, and a push keeps the last file. A dead live video is in it at once, a camera when it failed on two days. When more than half of a source fails, nothing of it changes, and when the check would hide more than 10% of the videos or 5% of everything, it hides nothing new, shows again what works, and leaves a warning in the job. To try it with a few cameras of each source: `node tools/check-cameras.js down.json --most=20`. For the live videos the job needs the key of `.env.example` as the secret `YOUTUBE_KEY` of the repo (Settings > Secrets and variables > Actions).
- `check-films.js` makes no file: it asks YouTube which live videos do not play any more, and names the live ones of the same channel. Run it once a month, because a stream often comes back with a new address. It needs the free key of `.env.example`.
- `build-earth.py` makes `public/globe/earth.webp` and `lights.webp` from 150 tiles of NASA. `make-first-maps.py` makes the small copies that show first.
- `build-land.py` makes `public/globe/land`: 2,402 small parts of the Earth with its city lights, in three levels, from NASA.
- `build-moon.py` makes `public/globe/moon.webp` from two maps of NASA: the side of the moon that looks at the Earth.
- `public/globe/seasons.webp` has 12 grey maps of 720 x 360, January on top: how much snow and sea ice lies in each month. It was counted from the snowfall and the warmth of each month in ERA5. Its script needs 700 MB of raw weather data, so it is not here.
