# Cellverse

A pixel-art world drawn in code, where every cell of the grid can be a pixel, a mosaic tile or a character. It is a live clock and a weather app at once: the scene follows the season, the time of day and the real weather of your place, or of any city you search.

**Live:** [alp-isik.github.io/cellverse](https://alp-isik.github.io/cellverse/)

![The camera goes once around the world: summer, autumn, winter and spring](media/tour.gif)

![The same autumn scene in 4 display modes, left to right: Pixel, Mosaic, ASCII characters and Braille](media/display-modes.png)

## How it's built

- **Plain JavaScript and canvas, no framework.** The scene is a 320 x 180 grid, drawn in code 30 times a second, and 60 while the camera moves or the day runs fast. Still parts are drawn once and copied; 5 more caches made a frame 2 to 3 times faster, with the same pixels. Vite runs it and builds it.
- **Seasons from real climate data.** The page reads 10 years of ERA5 month means for the place from an offline climate grid, and picks the seasons from the month means and the snow days. Before ERA5 was picked, 4 sources were checked against the station normals of 22 cities: ERA5 was the closest, 0.9 °C off on average ([the study](docs/climate-study.md)).
- **A world land grid, built offline.** A Python script turns Natural Earth, HydroLAKES and NOAA ETOPO 2022 into 460 small PNG tiles (cells of about 5 km) next to the page. The page reads the tile of the place, with no outside service. OpenStreetMap then measures the water near the exact point.
- **Pixel-exact screenshot tests.** Playwright takes the scene with a frozen time, date and random numbers, and compares two runs byte for byte, so a refactor proves that it keeps every pixel. Vitest unit tests and UI tests in a real Chrome check the logic and the panel.
- **CI that blocks a bad deploy.** GitHub Actions runs the unit tests, the UI tests in Chrome and the build on every push. The deploy to GitHub Pages runs the unit tests first, so a failing unit test does not go live.
- **The display modes are a separate module** (`src/cells/`): it reads a finished canvas, draws it again in cells, and imports nothing from the app.

## Features

- Display modes: the whole scene can be shown in cells of 1 to 3 pixels. **Pixel** is the scene as drawn (bigger cells give a coarser pixel mosaic), **Mosaic** turns it into small stone tiles with grout, like a church mosaic, and **ASCII**, **Dots** and **Braille** draw a character in each cell, picked by its brightness and the ink of each character. Every mode gives off the same light as the scene. The clock, the place name and the weather stay in the pixel font. The browser remembers the look
- Shows the current time as `15:45:12`, or `3:45:12 PM` for a visitor whose browser language uses AM and PM (like the US), in a bold pixel font drawn in code. The place name above it and the weather under it use the same font, one size smaller, with letters and accents
- A different scene for each season:
  - **Spring**: snowy mountains behind a lake, a flower meadow, trees that fit the place (fresh green, cream-white bird cherry in the Nordic countries, pink cherry in Japan, Korea and Washington D.C., apple blossom in Hardanger, white plum blossom in China), the park bench with tulips by it, butterflies, a fish that jumps in the lake, and falling petals from the blossom trees
  - **Summer**: a beach with the trees of the place (2 palms and coconuts in a warm place, a stone pine where the summer is hot and dry, like Istanbul, leafy trees where the winter is mild, a birch where it is cold), a beach towel and a beach umbrella (folded at night and in the rain), waves, a moving tide, and an island with a lighthouse whose beam sweeps the sea at night. A small sailboat sails along the horizon to a pier on a cape with 2 cottages. Gulls glide over the sea by day, and fireflies blink over the beach at night (a few also on May nights in spring, and none near the poles)
  - **Autumn**: a view from a hill over a lake, with orange and red trees, a bench, falling leaves, ducks and a jumping fish on the lake, and a squirrel that climbs a birch
  - **Winter**: snowy mountains, a frozen lake, a pine forest, pines that sway in the wind, a cabin with a smoking chimney, a Christmas tree with a star and blinking lights, falling snow, a grazing deer, a hare by day and a fox at night with their tracks, and a belt of northern lights on clear nights
  - **Mild winter**, for a place where the coldest month stays above 0 °C, like London or Istanbul: a park by open grey water with ducks, bare trees, a holly bush, puddles on the path, and frost on the grass on clear, cold nights that melts in the morning
- The sky follows the real sun: dawn, day, dusk and night, with sunrise and sunset worked out for your location. Near the poles it shows the real polar night, with a dim twilight at midday, and the midnight sun, low in the sky at midnight
- The sun moves across the sky during the day and climbs as high as the real sun, so a northern winter sun stays low. At night, a moon in its real phase and blinking stars take its place, with a shooting star now and then
- Smooth changes: the colors fade over an hour from one time of day to the next, and when the season changes, the camera slides to it the short way around. The four seasons are one world, with a strip between each two where one season turns into the next
- Painted look: trees, pines and palm leaves made of layered marker strokes, mountains with snow gullies, puffy shaded clouds and grass blades, inspired by tree drawings on Instagram
- The real weather at your location, from the free Open-Meteo API: clouds and a grey sky, rain with rings on the water, snow in any season that settles on the ground in a long snowfall, fog, lightning in a storm, hail that bounces on the ground, and wind that makes the pines, the palm and the leafy trees sway harder. Clouds dim the sun and the moon and throw shadows on the ground, birds stay away in bad weather (in spring and autumn, big flocks are geese, and some small groups are gulls), and the boat stays at its dock in a storm. A weather icon, the temperature, the weather in words and the wind show under the clock
- A city search, like in my old weather app: click the place name above the clock and type a city. While you type, a list shows the matching cities with their region and country, like "Paris, Texas, United States". Click one, or pick it with the Up and Down keys and Enter. The clock shows its local time, season, sun and weather, and the house next to the place name goes back to your own place. A big city (over 100 000 people) gets a skyline along the far shore, at the start, at your own place and after a search, with windows that glow at night. The buildings look like the place: colorful wooden rows in Bergen, mansard roofs and iron balconies in France, blocks of flats with balconies and red roofs in Turkey, towers in the United States, and low tiled houses and lit signs in Japan. Paris, Sydney, Oslo, Istanbul, Ankara, London, New York, Tokyo and Rome also get their landmarks, drawn in pixel art in their own colors. A place can show a few: Ankara has Anıtkabir and Atakule. A town in Cappadocia gets the rock chimneys, and at sunrise in calm weather the hot-air balloons fly over them. Sydney also gets a ferry that sails past the Opera House
- Little people walk on a path across the front of each season: a family, a couple with a dog, an older man and a child. They dress for the season and the weather: swimwear and sun hats on the beach on a warm day, jackets in spring and autumn, raincoats in the rain, and coats, knit hats, scarves and mittens in winter. They carry umbrellas in the rain, and their breath shows when it is cold. Puddles form on the paths in the rain, and low lights along the park paths glow at night. Now and then the older couple sits on the bench in the middle of a scene. Where there is no bench, they stroll on slower. Fewer walk at night, and in a storm everyone, people and animals, stays home
- Every part has a size that fits the others, on one scale: a person fits the bench, a duck fits the lake
- Seasons that fit the place's climate: the page reads the month means of 2010-2019 from ERA5 (weather rebuilt from real measurements) in an offline climate grid next to the page, corrected to the height of the place, and picks the seasons from the mean temperature and the snow of each month. Only where the grid has no file does it ask Open-Meteo's free historical weather API, once for the place. Where snow falls, it is winter: Oslo gets all four, Tromsø a long winter, Istanbul and London a short one from December to February, Los Angeles none, and Singapore summer all year. A place with summer all year gets more summer scenes where they fit, so the tour still moves: the beach, a green bay with the skyline, a harbour with moored boats in a big city, and a misty rainforest bay where every month is warm and wet. Dots under the Summer button show the scenes, like the dots of a photo slider: click a dot, or Summer again, for the next one. The world, the tour and the season buttons show only the seasons the place has, and the weather buttons only the weather that can happen there (no snow in Singapore)
- The land fits the place: a place more than 5 km from the sea, like Ås, gets a summer lake with a wooden jetty and water lilies in place of the beach. Flat land like Berlin gets only low hills behind the lake, a hilly place like Ås low ridges, and Bergen the full snowy mountains. The water fits the place too, in every season, measured on OpenStreetMap from the exact spot (a small town needs the water within 1 km, a big city within 2 km): by the sea, a bay with rocks along the shore that stays open in winter; by a river, fields and then the river, which freezes in a snowy winter; and with no water near, farmland with hedges, a road, straw bales after the harvest, and farms that look like the place: red barns in the Nordic countries, terracotta in the south, a red gambrel barn and a silo in America. The facts (how far the sea, a lake and a big river are, and how steep and high the land is) come from small files next to the page, built once from public maps, so the page asks no outside service for them
- South of the equator, the seasons switch around, and the moon is lit on the other side
- The scene is drawn on a small canvas (640 x 360) and scaled up with sharp pixels to fill any window size. On a phone held upright, it shows the middle, with a hint to rotate
- A Globe view (the G key): the whole Earth in pixel art from space, with the real land, the day and night line of the shown time, city lights on the night side, and a dot on the place. The clock moves into a "Your place" card in the corner. Drag it, or press Shift and an arrow key, to turn it: it spins on after a drag, and turns slowly by itself when nobody touches it. About 30 big cities have a dot and a name: a click zooms in and opens the city's scene. A first visit opens on the globe, and the location is asked only after a click on "Use my location"
- A panel under the clock that fades out after a few seconds with no input, with 3 tabs: World (W) for the seasons, the times of day and the day speed, View (V) for the globe, a tour around the world and the weather, and Mode (M) for the display mode. How to use it, the keys and the test values in the address: [docs/usage.md](docs/usage.md)
- An edit mode for the author (with `?edit` in the address): drag, copy and remove the parts of the scene, like the sprites of a 2D game
- The icon in the browser tab is a tiny pixel window on the world: it shows the season and day or night of the page, and changes with them

## Devlog

A progress log, from a clock on a video to the painted scene, with screenshots of each version: [devlog/README.md](devlog/README.md).

## Running it

You need [Node.js](https://nodejs.org/) 22.12 or newer of Node 22, or Node 24 (GitHub Actions uses 24). Vite runs on Node 20.19 too, but the tests need Vitest 5, which runs on 22.12+, 24 and 26+.

1. Clone the repository:
   ```bash
   git clone https://github.com/alp-isik/cellverse.git
   ```
2. Install the tools:
   ```bash
   npm install
   ```
3. Start Cellverse. It opens in the browser with the panel:
   ```bash
   npm start
   ```
   `npm run dev` starts it without opening the browser. In VS Code, the task "Start Cellverse" does the same (Ctrl+Shift+B).

- `npm test` runs the unit tests (Vitest, in jsdom). `npm run lint` runs ESLint (likely bugs, like a name with no import), and `npm run format:check` Prettier. GitHub runs all three and the build on every push (`.github/workflows/test.yml`).
- `npm run test:ui` clicks the panel in a real Chrome (Playwright and the dev server). It needs Google Chrome on the PC, or `CHROME_PATH` set to a Chrome. GitHub runs it too, in its own `ui` job. The UI tests and the speed tool block the climate and OpenStreetMap requests, so a run does not use up the free quota of those APIs. The screenshot, speed and GIF tools need Chrome too.
- `npm run build` builds the page for the web, into `dist/`. The workflow `.github/workflows/deploy-pages.yml` runs the unit tests, builds the page and puts it on GitHub Pages on every push to `main`.

The clock can be installed as an app, full screen: "Install" in the address bar of Chrome or Edge, or "Add to Home Screen" on a phone. As an app, it keeps the screen on.

The browser asks to use your location only after a click on "Use my location" in the Globe view, never at load. The answer is saved in the browser, rounded to about 100 m, so it does not ask again. When you said yes, the page reads the location again on each visit, with no question, so a laptop that moved shows its new place. The location is used to work out sunrise and sunset. Rounded to about 1 km, it goes to the free Open-Meteo API for the weather. The seasons come from the climate files of the page. Only for a place with no climate file (the open sea), the location, rounded to about 1 km, goes to the Open-Meteo historical weather API one time. It also goes to the free BigDataCloud API for the name of the place, until it gets one answer, and the name is saved in the browser. Rounded to about 100 m, it goes one time to the free Overpass API of OpenStreetMap (overpass-api.de, or the overpass.private.coffee mirror when that one fails), for the sea, lakes and rivers near the place. The answer is saved in the browser. It is not sent anywhere else. If you say no, or never click it, the clock uses Oslo until you search or click a city.

## Project structure

```
src/core/        the page time, the test values in the address, the browser storage
src/place/       the shown place and its facts: lookups, climate, land, water
src/ui/          the clock, the panel, the city search, the edit mode, the pixel font
src/cells/       the display modes (no app code in it)
src/background/  the scene: main.js runs the frame loop; drawing/, sky/, seasons/, life/,
                 places/, world/, weather/, globe/
tests/           Vitest unit tests, and UI tests in a real Chrome (tests/ui/)
tools/           screenshots, speed, GIF, icons, and the offline builders of the land grid,
                 the climate grid, the world map, the landmarks and the farms
public/land/     the land grid tiles
public/climate/  the climate grid tiles
public/globe/    the world map of the Globe view
docs/            how to use it, how the code works, sizes, the climate study, the places
```

The progress log is in `devlog/`, and what comes next in `PLAN.md`.

## Credits

- Weather, city search, and the climate where the grid has no file: [Open-Meteo](https://open-meteo.com/), under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/).
- Climate grid, built by `tools/climate/build-climate.py`: contains modified Copernicus Climate Change Service information, [ERA5 monthly means](https://doi.org/10.24381/cds.f17050d7) (Hersbach et al. 2023), under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/).
- Place names: [BigDataCloud](https://www.bigdatacloud.com/) free client-side reverse geocoding.
- Water near the place: © [OpenStreetMap](https://www.openstreetmap.org/copyright) contributors, under ODbL, through the Overpass API.
- Land facts, built by `tools/land/build-land.py` (the world map of the Globe view is built from them): [Natural Earth](https://www.naturalearthdata.com/) (public domain), [HydroLAKES](https://www.hydrosheds.org/products/hydrolakes) (Messager et al. 2016, under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/)) and [NOAA ETOPO 2022](https://www.ncei.noaa.gov/products/etopo-global-relief-model) (public domain).
- The page shows these credits behind the i button in the panel.

## License

No license, on purpose: you can read the code, but not reuse it. All rights reserved.
