# Cellverse

[![Tests](https://github.com/alp-isik/cellverse/actions/workflows/test.yml/badge.svg)](https://github.com/alp-isik/cellverse/actions/workflows/test.yml)

A living world clock: the real time, season, sun and weather of any place on Earth, in pixel art with plain JavaScript.

**Live:** [alp-isik.github.io/cellverse](https://alp-isik.github.io/cellverse/)

<img src="media/globe.gif" alt="The globe turns through one day: day on the left, city lights on the night side, the big cities with their names, and the time" width="400"> <img src="media/tour.gif" alt="The camera goes once around the world: summer, autumn, winter and spring" width="400">

## What it does

- **The real world, right now.** The scene follows the real time, the sun and moon, and the live weather of your place, or of any city you search.
- **Only the seasons a place really has.** Oslo gets four, Istanbul a short winter, Singapore summer all year. They come from 10 years of real climate data.
- **Every place looks like itself.** 34 real cities have their own painted skyline on the horizon, with lights in the windows at night. The land and the climate pick the picture: a fjord, a beach with the waves of its own sea, rice steps, a desert or the tundra.
- **A living scene.** A lake park, a fjord with a lighthouse, a forest with a hanging bridge, a beach with a big wave, a harbour with an old red ship, a mountain valley with a waterfall, a savanna with its water hole, rice on steps in green hills, a hill village between olive trees, a rainforest seen from above its treetops, an oasis under a giant dune, the wide steppe with its old fountain, a high mountain pass over a salt lake and the coast of the tundra with its icebergs, all painted. Each goes from fresh green to falling leaves, first snow and deep winter, by the climate and the date of the place, or from green to gold where a wet and a dry season take turns. One wind moves the trees, the grass, the smoke and the clouds, boats come home, waves run up the sand and drain away, gulls land on the posts, and the northern lights show on clear winter nights in the far north.
- **The whole Earth.** A painted globe with its climate, mountains, clouds, the snow of the month, day and night and the city lights. It turns with the time like the real Earth. Click a big city to fly down into it.
- **Display modes.** Show the same scene as pixels, mosaic tiles, ASCII, dots or Braille.

![The same autumn scene in 4 display modes, left to right: Pixel, Mosaic, ASCII characters and Braille](media/display-modes.png)

All the details: [docs/features.md](docs/features.md). The menu and its keys: [docs/usage.md](docs/usage.md).

## How it's built

- **One painting for a whole year.** A view is one painting of a summer noon, with masks that say what each pixel is, how far away it lies and when snow covers it. The graphics card (WebGL 2) gives it the light of the hour, the season, the water, the wind and the mist, so the processor has about 1 ms of work for a frame. [How a view is made](docs/painted-views.md).
- **Plain JavaScript and canvas, no framework.** The other scenes are drawn in code on a 320 x 180 grid: 30 frames a second when still, 60 while the camera moves. Still parts are drawn once and cached. Vite runs and builds it.
- **Data built once, offline.** Python tools turn public maps (Natural Earth, HydroLAKES, NOAA ETOPO) and ERA5 climate data into small image tiles next to the page, so the page needs no API for the land or the climate. ERA5 was picked after a test of 4 sources against 22 cities ([the study](docs/climate-study.md)).
- **Pixel-exact screenshot tests.** Playwright takes the scene with a frozen clock and compares two runs byte for byte, so a refactor proves that it keeps every pixel. Vitest unit tests and UI tests in a real Chrome check the logic and the menu.
- **CI that blocks a bad deploy.** GitHub Actions runs the linters, the unit tests, the UI tests, the build and a package audit on every push that changes more than docs. A failing unit test does not go live.
- **A separate display module.** `src/cells/` redraws a finished canvas in cells, and imports nothing from the app.

How it grew, with screenshots of each version: [the devlog](devlog/README.md).

## Run it

You need [Node.js](https://nodejs.org/) 22 (22.12 or newer), 24 or 26.

```bash
git clone https://github.com/alp-isik/cellverse.git
cd cellverse
npm install
npm start
```

`npm test` runs the unit tests, and `npm run test:ui` the UI tests (it needs Google Chrome).

## Your location

The page asks for your location only after a click on "Go to my location" in the city search. A rounded location goes to Open-Meteo for the weather, to BigDataCloud for the place name, and to OpenStreetMap for the water near you. A city search sends the name you type to Open-Meteo. Nothing else leaves the browser. Without it, the clock shows Oslo. [The details](docs/features.md#your-location-and-your-data).

## Credits

- Weather and city search: [Open-Meteo](https://open-meteo.com/) ([CC BY 4.0](https://creativecommons.org/licenses/by/4.0/)).
- Climate: contains modified Copernicus Climate Change Service information, [ERA5 monthly means](https://doi.org/10.24381/cds.f17050d7) (Hersbach et al. 2023, [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/)).
- Place names: [BigDataCloud](https://www.bigdatacloud.com/) free reverse geocoding.
- Water: © [OpenStreetMap](https://www.openstreetmap.org/copyright) contributors (ODbL), through the Overpass API.
- Land: [Natural Earth](https://www.naturalearthdata.com/) (public domain), [HydroLAKES](https://www.hydrosheds.org/products/hydrolakes) (Messager et al. 2016, [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/)) and [NOAA ETOPO 2022](https://www.ncei.noaa.gov/products/etopo-global-relief-model) (public domain).

## License

© 2026 Alp Işık. All rights reserved. No license, on purpose: you can read the code and learn from it, but not reuse it.
