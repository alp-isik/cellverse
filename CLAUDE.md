# Digital clock

A clock over a pixel-art scene drawn in code: 4 seasons in one world, the real sun, and a demo panel. Plain HTML, CSS and JavaScript modules, run with Vite (`npm start`).

- What the app does: `README.md`.
- What is done and what comes next: `PLAN.md`, a checklist. Tick items there when they are done.
- The progress log with screenshots: `devlog/README.md`.

## Alp's wishes

Wishes from Alp for how the clock must look and work. Keep them true in every change, and check them in the screenshots.

- **Level shore:** all 4 seasons have their shore at y 140. The shore stays level through the joins, with no step or slope.
- **Slim far shore:** the far shore is a slim line, like the island's sand line in summer, in every season.
- **Beach only next to summer:** sand is only on summer's island and on the far shore in the 2 joins next to summer (spring -> summer <- autumn). There it thins out away from summer. Spring and autumn have a slim dark line in their forest color, and winter a slim snow line.
- **Joins look like real land:** nothing fades in see-through. Next to summer, the mountains sink into the sea and the far forest ends in a cape. The island runs on into the autumn shore, with the same sand line.
- **Trees in joins:** no tree covers another one. Each tree stands on the ground of its own season.
- **Reflection only on water:** the sun's and moon's reflection shows only on water, never on land, also in the joins. Ice has no reflection.
- **Nothing vanishes in view:** a season stays drawn until its edge trees are off the screen.
- **Weather:** the weather is separate from the season. A clear winter day has no falling snow.
- **Demo panel:** one Now button, between the seasons and the times of day, goes back to the real date, time and season. There is no other Real or Now button for the season or the time. The day, the tour and the sky (weather) have separate rows. Day: Pause, Real, 1 min/s, 10 min/s, 1 h/s. Tour: Off, Pause, Slow, Fast. No 2x, 5x or 10x buttons.
- **Season buttons pick a date:** a season button moves the date to a day in that season.
- **Winter pines:** all winter pines (far, big front ones and the ones in joins) use the same 3 greens, one per tree, like the colors of the autumn forest, with needle strokes and snow.
- **Winter house:** a brown log cottage on a low stone base, in the shape of the English cottage from Alp's picture, without its middle floor. Ground floor, from left to right: a single window, the arched door in a white arch, a wide window like the gable window (cross, green shutters, window box). Every window has shutters; narrow windows get narrower ones. The same wide window on the side, and one big window in the gable. White window frames, window boxes, stone steps, holly bushes, a stone chimney. (Red boards with white trim were tried, and Alp chose brown logs.) The path is flagstones in a mild S with smooth edges and a kerb line on each side.
- **Screens:** a screen held upright shows the middle of the scene, with a small rotate hint that can be closed. No forced rotation.
- **Opening the page:** `npm start`, or the VS Code task "Start the clock". Live Server works too. A plain file does not, because browsers do not load modules from a file. The `.vscode` folder holds the tasks and the Live Server setting. The page is black behind the scene. The `darkreader-lock` line stops the Dark Reader extension from hiding the scene.
- **Devlog:** at the end of each work session, add an entry at the bottom of `devlog/README.md` (above "Next") and a row at the bottom of its table: a number, the date, a title, and short lines that start with Added, Changed, Fixed, Tried or Learned. Add screenshots when the look changed. Plain words, no story.
- **Plan:** keep `PLAN.md` a checklist, top to bottom. Tick `[x]` what is done, and add new tasks as `[ ]` in the right phase.
- **Sizes that make sense:** every part has a realistic size next to the others, on one scale (see "Sizes that make sense" in the plan). A person fits the bench, a duck fits the lake, a building fits the far shore. Nothing is huge or tiny without a reason.
- **A place name at all times:** the clock always says which place it shows.
- **One rule for the start and the search:** the scene follows the place the same way at the start and after a search. If a big searched city gets buildings, a big start place gets them too.
- **True to nature:** effects show only where and when they really happen. The northern lights show only at high latitudes, on dark clear nights.
- **Check with screenshots:** take screenshots before and after each change to the look (all seasons, times of day and joins), and compare them with the tool.
- **Open few pictures:** each picture Claude opens costs Alp's usage. Trust the compare tool's text result first. Open a picture only when the look should change, and then one small crop of the changed part, not the whole set.

## How the code works

- All code is in `src/`, in folders by job: `core/` (the address and the page time), `ui/` (the clock, the demo panel, the rotate hint and the edit mode), and `background/` (the scene). The scene has `drawing/` (shared drawing tools), `sky/` (sun and sky), `seasons/` (one scene per season), `world/` (the season table, the joins, the camera and the boat) and `weather/`. `background/main.js` runs the frame loop.
- The code is ES modules. `index.html` loads `src/index.js`, and each file imports what it uses from the others. Imports can go in a loop, and that is fine for functions. But a value that a file works out while it loads (a `const` at the top) must come from a file that has loaded already, or the page stops with "before initialization". `world/layout.js` holds the places in the world that many files need, so it loads early. A file cannot change another file's variable: it calls a function of that file (`setWorldOffsetX`, `setPickedModel`).
- `core/test-values.js` reads and changes the test values in the address (`?season=`, `?hour=`, `?demo`, `?tour=`, `?edit`, `?weather=`, `?city=`).
- `core/time.js` holds the page time. The clock, the background and the demo all read it.
- `world/season.js` holds the table of the 4 seasons (`SCENES`) and picks the season to show.
- The scene uses a 320 x 180 grid. The canvas has 2 canvas pixels per grid step (`PIXELS_PER_STEP` in `background/drawing/canvas.js`). `FINE_PIXEL` is half a step, for fine detail. Use multiples of `FINE_PIXEL` for sizes, never `0.5` or `1.5`, so the pixels stay sharp.
- Each season defines its colors once, for daytime. `tintColors` mixes them toward the sky's tint for dawn, dusk and night. Lights (Christmas lights, the cabin window) are not in the color set, so they stay bright.
- The shared drawing tools are in `background/drawing/`, one file per topic. `canvas.js` holds the grid and `ctx`. Winter's files are in `background/seasons/winter/`: the scene, the cottage (`cabin.js`) and its path (`cabin-path.js`).
- `drawCached` in `drawing/canvas.js` draws the parts of a scene that do not move (mountains, forests, fields, trees) once on a hidden canvas, and copies it in each frame. It draws them again only when their colors change. Each season puts its still parts in one `draw...Land` function. Parts that move (lake, smoke, lights, falling things) are drawn in every frame.
- A model (`drawing/models.js`) is one part of a scene, like a tree or the cabin: a name, a box for clicks, a layer, a draw function, and an offset that moves it. Each season keeps its models in one list (like `AUTUMN_MODELS`). It draws the far layer (far trees) and the front layer (big trees, cabin) in its cached land with `drawModels`, with other parts between them. Parts that move (a swaying pine, smoke, the lighthouse lamp) are in a model's `drawEachFrame`, drawn with `drawModelsEachFrame`. `SCENES` in `season.js` points to each season's models, so the edit mode (`ui/edit.js`) can find and drag them. Each season's cache is named after the season, so `redrawCachedLater` can draw it again after a drag. The joins draw their own far forest, so it does not move. A model with `makeVariant` gives each copy its own look: leafy trees plan new leaves with `withSeededRandom` (`math.js`), pines plan a pine at another x. A new tree with random leaves is made inside `withSeededRandom`, so the other random parts of the scene keep their look.
- The weather (`weather/weather.js`) gets the real weather from Open-Meteo. `getWeatherLook` gives the cloud cover, rain, snow, fog and thunder. `addWeatherToSky` greys the sky colors. Fog, rain, snow and the lightning flash are drawn on the screen after the world (`drawWeatherInFront`). The lightning bolt comes down from a storm cloud in the sky layer, so the land hides its lower end. The wind (`wind.js`) makes pines, clouds and falling things move more; calm and light wind keep the normal look. Lakes and the sea draw rain rings (`drawRainRings`). The icon under the clock is in `weather-icons.js`. The screenshot tool has no network, so the weather is clear unless `?weather=` picks one.
- The moon (`sky/moon.js`) follows the real moon phase of the page date. `addMoonToSky` adds `lightStrength` to the sky colors: 1 for the sun, and the lit share of the moon at night. `drawReflection` uses it.
- The city search (`ui/city-search.js`) opens with a click on the weather widget. It finds a city with the Open-Meteo geocoding API, puts its place in `place` (`sky/sun.js`), and sets the shown time zone (`setShownTimeZone` in `core/time.js`). Read the hour, the month and the clock time only through `getCurrentHour` and `toShownTime`, never with `getHours()` on the page time, so they follow the shown time zone. The sun times use `getShownUtcOffsetMinutes`.
- The weather reaches the rest of the scene: birds stay away in rain, snow and storms (`drawBirds`), the boat stays at its dock in a storm (`isTooStormyToSail`), the chimney smoke, the palm and the leafy trees follow the wind (in a strong wind, `colors.isStrongWind` keeps the leafy trees out of the cached land, and they sway in every frame), clouds dim the sun and the moon (`lightVisibility`, `dimLightBehindClouds`), and each cloud throws a shadow on the ground (`weather/cloud-shadows.js`).
- A big searched city gets a skyline (`drawing/skyline.js`), drawn right after the far forest in spring, autumn and winter, and in their far land in the joins. `setSkylineShown` turns it on and sets a scene variant, which is part of the cache key, so the cached land is drawn again. The camera adds `nightShare` to the tinted colors, so the cached land knows when the windows glow. `?skyline` shows it in the screenshot tool.
- In a long snowfall, the snow settles (`addSettledSnow` in `weather/snow.js`): the camera turns the ground colors of a season (`groundColorNames` in `season.js`) toward white before the night tint. People walk at the front of each season (`seasons/people.js`), drawn by the camera after the scene.
- The clock and the temperature use the pixel font in `ui/pixel-font.js`: each text on its own small canvas, scaled up with sharp pixels. It has only digits, ":", "-", "°" and "C" so far.
- The northern lights (`sky/northern-lights.js`) show on winter nights near the poles (`isAuroraPlace`), in the sky layer. The little animals are in `seasons/animals.js`: ducks on the autumn lake, fireflies on summer nights, and a deer in the winter snow, which is a model.
- The sailboat (`world/boat.js`) sails between the lighthouse and the pier on the cape (`CAPE_PIER` in `joins.js`), so it crosses summer and the join before it. Each of them calls `drawBoatOnPiece` with its world x, after its water and before its land, so trees cover the boat.
- `drawSwayingPine` caches the trunk and each tier of branches of a pine on its own small canvas. In each frame it copies each tier in a few column strips, each strip moved down by the bend at its distance from the trunk. The tips move, the trunk stays still.
- Random strokes are made once at the start (`makeStrokeTree`, `makeRandomPoints`), each from its own fixed seed, so they look the same after every load and do not depend on the order the files load in. Give a new `makeRandomPoints` list a seed no other list uses. Patterns that must not change between frames use `pseudoRandom`.

## How to test

- Run `npm start`. It opens the clock with `?demo`. Use the panel or the keys: Left and Right move 1 hour, Space pauses, 0 is Now, 1 to 4 pick a season, T starts or stops the tour, E turns the edit mode on or off, H hides the panel.
- To prove a change did not change the look, run the screenshot tool before and after the change, and compare. Same bytes means the same pixels. The tool uses Playwright, so run `npm install` once first. 2 runs of the same code give the same bytes (see `tools/screenshots/README.md`):
  ```
  node tools/screenshots/take-screenshots.js before
  node tools/screenshots/take-screenshots.js after
  node tools/screenshots/compare-screenshots.js before after
  ```
  `?seconds=` sets the frozen animation clock, for example to catch the boat on its trip. The tool freezes the date at 2026-11-21. `?date=` sets another date, for example `?date=2026-11-24` for a full moon.
  The screenshots are in `tools/screenshots/out/` (not in git). When the look should change, check that only the expected screenshots differ, and open a small crop of the change (see "Open few pictures"). The tool keeps only the 3 newest runs. To try a change again, run `after` again, so `before` stays.
- Run the unit tests with `npm test` (Vitest in jsdom, `tests/`). `tests/setup.js` gives each canvas a stand-in context, because jsdom cannot draw. Add a test when you add logic that does not draw, like the time zones.
- Check the scripts: `node --check` on each `.js` file. `npm run build` also stops on a broken import.
- To check the speed, run `npm run speed`, and `npm run speed -- --slow` for a slow device. It prints how many ms one frame takes in each season. Run it before and after a change that could slow the drawing.
- To make the GIF at the top of the README again, run `npm run gif` (it needs Python with Pillow). To make the app icons again, run `node tools/icons/make-icons.js`. Both use the frozen test page of the screenshot tool.
