# Meanwhile

The real Earth as it is right now. Spin the globe, pick a place, and see it through a live open camera, behind a calm clock and the weather.

## Run it

```bash
npm install
npm run dev
```

`npm run dev:saved` shows the same app with saved answers and blocks every other host. Use it to work on the look, and for pictures: `?at=2026-12-25T21:30Z` shows another moment, `?line=slow` a slow phone line, and `?broken=pictures` (or `weather`, `clouds`, `old`) a service that is down.

## Where it all comes from

| What                                                               | From                                                                                                                      | License                   |
| ------------------------------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------- | ------------------------- |
| The Earth by day, the city lights, the clouds of yesterday         | [NASA GIBS](https://nasa-gibs.github.io/gibs-api-docs/), part of NASA's Earth Science Data and Information System (ESDIS) | free to use, with credit  |
| The snow of each month                                             | monthly weather of ERA5 (Copernicus Climate Change Service), coasts of [Natural Earth](https://www.naturalearthdata.com/) | CC BY 4.0, public domain  |
| The letters: [Jost](https://github.com/indestructible-type/Jost)   | The Jost Project Authors                                                                                                  | SIL Open Font License 1.1 |
| The drawing on the graphics card: [three.js](https://threejs.org/) | three.js authors                                                                                                          | MIT                       |

## The files that a script made

`tools/` holds the scripts. Each one runs once, and the app never needs them. The head of each file says how.

- `build-earth.py` makes `public/globe/earth.webp` and `lights.webp` from 150 tiles of NASA. `make-first-maps.py` makes the small copies that show first.
- `public/globe/seasons.webp` has 12 grey maps of 720 x 360, January on top: how much snow and sea ice lies in each month. It was counted from the snowfall and the warmth of each month in ERA5. Its script needs 700 MB of raw weather data, so it is not here.
