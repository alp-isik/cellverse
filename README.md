# Meanwhile

A calm window on the entire world, like a screensaver: clean live camera views, a clock and the weather, and nothing in the way.

- The globe shows the Earth as it is now: day and night, the city lights, the snow of the month and the latest clouds.
- Each mint dot is a live camera. Click it, or anywhere near it. Today that is every road camera of Finland, and more countries follow.
- The search (the button, or the `/` key) finds every country and 65,000 places. A place without a camera shows its clock and its weather.
- **Random camera** and **Play tour** go to the best views. Nothing starts by itself.
- Keyboard: the arrow keys turn, `+` and `-` zoom, Enter opens the camera in the middle, Escape goes back.

## Run it

```bash
npm install
npm run dev
```

`npm run dev:saved` shows the same app with saved answers and blocks every other host. Use it to work on the look, and for pictures: `?at=2026-12-25T21:30Z` shows another moment, `?line=slow` (or `fast`) the wait of a real line, `?broken=pictures` (or `weather`, `clouds`, `old`) a service that is down, and `?dots=ff7f9f` another color of the dots.

In both, `?view=night` or `?view=62,26,1.9` (latitude, longitude, distance) opens another side of the Earth, and `#rovaniemi-napapiiri` a camera.

## Where it all comes from

| What                                                               | From                                                                                                                      | License                                                   |
| ------------------------------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------- |
| The Earth by day, the city lights, the clouds of yesterday         | [NASA GIBS](https://nasa-gibs.github.io/gibs-api-docs/), part of NASA's Earth Science Data and Information System (ESDIS) | free to use, with credit                                  |
| The snow of each month                                             | monthly weather of ERA5 (Copernicus Climate Change Service), coasts of [Natural Earth](https://www.naturalearthdata.com/) | CC BY 4.0, public domain                                  |
| The pictures of the road cameras of Finland                        | [Fintraffic / digitraffic.fi](https://www.digitraffic.fi/en/)                                                             | [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) |
| The names of the places, their time zones and sizes                | [GeoNames](https://www.geonames.org/)                                                                                     | [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) |
| The weather                                                        | [Open-Meteo](https://open-meteo.com/)                                                                                     | [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) |
| The letters: [Jost](https://github.com/indestructible-type/Jost)   | The Jost Project Authors                                                                                                  | SIL Open Font License 1.1                                 |
| The drawing on the graphics card: [three.js](https://threejs.org/) | three.js authors                                                                                                          | MIT                                                       |

## The files that a script made

`tools/` holds the scripts. Each one runs once, and the app never needs them. The head of each file says how.

- `build-places.js` makes `src/places/big-places.json` and `small-places.json` from a list of GeoNames.
- `build-stations.js` makes `src/cameras/finland/stations.json`: all 811 road camera stations of Finland. It asks slowly, for 15 minutes.
- `build-earth.py` makes `public/globe/earth.webp` and `lights.webp` from 150 tiles of NASA. `make-first-maps.py` makes the small copies that show first.
- `public/globe/seasons.webp` has 12 grey maps of 720 x 360, January on top: how much snow and sea ice lies in each month. It was counted from the snowfall and the warmth of each month in ERA5. Its script needs 700 MB of raw weather data, so it is not here.
