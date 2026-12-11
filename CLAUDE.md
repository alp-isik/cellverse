# Cellverse

A clock over a pixel-art scene drawn in code: 4 seasons in one world, the real sun and weather, and a demo panel. Plain HTML, CSS and JavaScript modules, run with Vite (`npm start`).

**Goal:** a world as true to life as pixel art allows. It is Alp's portfolio piece, and Alp comes back to it from time to time with updates and new ideas. So keep it easy to pick up again: clear code, one rule for each job, and a plan that says what comes next.

- What the app does: `README.md`. What is done and what comes next: `PLAN.md`, a checklist. The progress log: `devlog/README.md`.
- **Plan and handoff:** `PLAN.md` holds everything, and the next step is under Now. A `HANDOFF.md` is only for a task that stopped halfway (the `write-handoff` skill).
- How each part of the code works: `docs/code-notes.md`. Read only the part you work on.
- Which places get which landmark, and the easter eggs: `docs/places.md`, a checklist. Tick a place when its landmark is done.

## Alp's wishes

Keep these true in every change, and check them in the screenshots.

- **Shore:** all 4 seasons have their shore at world y 140 (screen y 132), level through the joins. The far shore is a slim line in every season.
- **Beach only next to summer:** sand only on summer's island and on the far shore in the 2 joins next to summer, thinning out away from summer. Spring and autumn have a slim dark line in their forest color, winter a slim snow line.
- **Joins look like real land:** nothing fades in see-through. Next to summer, the mountains sink into the sea and the far forest ends in a cape. The island runs on into the autumn shore, with the same sand line.
- **Trees:** in the joins, no tree covers another one, and each tree stands on the ground of its own season. No tree stands on the walk path or covers the people in the middle of a season.
- **Reflection only on water**, never on land, also in the joins. Ice has no reflection.
- **Nothing vanishes in view:** a season stays drawn until its edge trees are off the screen.
- **Weather is separate from the season.** A clear winter day has no falling snow. But the weather pick offers only the weather that really happens in that season at that place (no snow in summer).
- **True to nature:** effects show only where and when they really happen (northern lights only at high latitudes on dark clear nights).
- **Sizes that make sense:** one scale for all parts (`drawing/sizes.js`, the size table in `docs/sizes.md`). Nothing huge or tiny without a reason.
- **A place name at all times.** One rule for the start place and a searched city (a big start place gets buildings too).
- **Every place looks like itself:** a city gets the buildings, landmark and details of that place, not one drawing for all places. The style comes from the city, then its country, then its region, then a general style. Every capital and the best-known places get a landmark. Landmarks and buildings use fine pixels, their own real colors and the light from the left.
- **Demo panel:** one Now button, between the seasons and the times of day, goes back to the real date, time and season. No other Now button (Real in the Speed row is a speed, not a jump back). Separate rows for the speed (Pause, Real, 1 min/s, 10 min/s, 1 h/s), the tour (Off, Pause, Slow, Fast) and the sky. No 2x, 5x or 10x buttons. A season button moves the date to a day in that season. On the globe the seasons, Tour and Sky hide, so Now stands first.
- **Winter pines:** all of them use the same 3 greens, one per tree, with needle strokes and snow.
- **Winter house:** a brown log cottage on a low stone base, like the English cottage in Alp's picture without its middle floor. Ground floor, left to right: a single window, the arched door in a white arch, a wide window (cross, green shutters, window box). The same wide window on the side, one big gable window. Shutters on every window, white frames, window boxes, stone steps, holly bushes, a stone chimney. The path is flagstones in a mild S with smooth edges and a kerb line on each side. (Red boards were tried; Alp chose brown logs.)
- **Screens:** an upright screen shows the middle of the scene, with a small rotate hint that can be closed. No forced rotation.
- **Opening the page:** `npm start` or the VS Code task "Start Cellverse". A plain file does not work (no modules from a file), and Live Server does not either (the land files give 404, so every place is sea). The page is black behind the scene. The `darkreader-lock` line stops Dark Reader from hiding the scene.
- **Devlog:** at the end of each work session, add an entry at the bottom of `devlog/README.md` and a row in its table: number, date, title, short lines that start with Added, Changed, Fixed, Tried or Learned. Screenshots when the look changed. Plain words, no story.
- **Plan:** keep `PLAN.md` a checklist. Tick `[x]` what is done, add new tasks as `[ ]` in Now, Next or Later.
- **Check with screenshots:** take them before and after each change to the look, and compare with the tool.
- **Open few pictures:** each picture costs Alp's usage. Trust the compare tool's text first. Open a picture only when the look should change, and then one small crop of the changed part.

## Code map

- `src/core/`: the address test values (`test-values.js`), the page time (`time.js`), checks for saved and fetched values (`checks.js`), the browser storage (`storage.js`, with `readSavedJson` for every value saved as JSON), the wait before a failed request is sent again (`retry-wait.js`), the answers of an API for each place (`place-cache.js`), the bytes of a grey PNG for the land files and the world map (`grey-png.js`).
- `src/place/`: the place the page shows (`place.js`), and the facts of a place: place lookups (`geocoding.js`), the climate (`climate.js`, from the offline grid in `climate-grid.js`: tiles in `public/climate/`, corrected to the height of the place; Open-Meteo where a block has no tile), the land facts (`land.js`) and the water from OpenStreetMap (`osm-water.js`).
- `src/ui/`: the clock, the panel (`panel/`: `panel.js` with the tabs and the view switch, the rows of the Globe and Scene tabs in `world-tab.js` with the Tour row in `tour-row.js` and the Sky row in `sky-row.js`, the Mode tab in `mode-tab.js`, the time format row of the settings tab in `time-format-row.js` and its About row in `about-row.js`, the fade after a few seconds with no input in `panel-rest.js`), the look (`look.js`, `look-settings.js`), city search, place name, pixel font, icons, the drag that turns the globe (`globe-drag.js`), the city buttons on the globe (`globe-city-buttons.js`), the house button after the place name in the scene and the card (`home-button.js`), the time and the units in the style of the country of the visitor's time zone, with the 12 h / 24 h pick (`visitor-format.js`, the zone table `zone-countries.js`).
- `src/cells/`: the display modes (Pixel, Mosaic and the character modes). It imports nothing from the app.
- `src/background/`: `main.js` runs the frame loop. `drawing/` (shared tools), `sky/`, `seasons/` (one scene per season, `winter/` and `summer/` have their own folders, `bay.js`, `harbour.js` and `rainforest.js` are more summer scenes, `mild-winter.js` is the winter park for a mild place, `summer-lake.js` is summer away from the sea, `desert.js` is the hot desert in every season, `dry-hills.js` the dry summer hills with olive trees; the water of the place, sea, lake, river or fields, is in `drawing/water.js`, the fields and farms in `drawing/far-fields.js`, the haze of a hot day in `drawing/haze.js`), `life/` (people, animals and birds), `world/` (scene table, season, joins, camera, world view, boat, ferry), `globe/` (the Globe view: the Earth from space, its math, the world map, the city lights and the big cities you can click in `big-cities.js`), `places/` (how each place looks: `pickPlaceStyle`, the skyline, the building styles and pictures, and the landmarks), `weather/`, `foreground/` (the dark foreground frame: `foreground-frame.js` places the corners and holds the join rule and the rim light, `foreground-plants.js` draws the plants of each kind of scene).
- `tests/`: Vitest unit tests. `tools/`: screenshots, speed, GIF, icons, land facts (`public/land/` is made by `tools/land/build-land.py`), landmarks (`places/landmarks.js` is made by `tools/landmarks/write-landmarks.py`: change the pictures there), farms (`places/farm-pictures.js` is made by `tools/farms/write-farms.py`: change the pictures or the colors there), the world map (`public/globe/world-map.png` is made by `tools/globe/build-world-map.py` from `public/land/`), the city lights (`globe/city-lights.js` is made by `tools/globe/build-city-lights.py` from Natural Earth populated places: change the tool, not the file), the climate grid (`public/climate/` is made by `tools/climate/build-climate.py` from ERA5; `check-climate.js` is its gate), the time zone table (`src/ui/zone-countries.js` is made by `tools/time-zones/build-zone-countries.py` from the IANA time zone database: change the tool, not the file).

Rules that break things when you forget them:

- **Load order:** a `const` worked out while a file loads must come from a file that loaded already, or the page stops with "before initialization". Functions may import in a loop. `world/layout.js` holds shared places, but it imports `drawing/trees.js`, so a new import in it can cause the "before initialization" stop. To change another file's variable, call its setter (`setWorldOffsetX`).
- **Grid:** the screen is 320 x 180 steps (`HEIGHT`), the world 320 x 188 (`WORLD_HEIGHT`), and the screen shows the world from row 8 (`VIEW_TOP`). Layers, caches and ground fills use `WORLD_HEIGHT`. Only what is drawn on the screen in front of the camera (rain, snow, hail, fog, the flash, the globe) uses `HEIGHT`. 2 canvas pixels per step. `FINE_PIXEL` is half a step. Use multiples of `FINE_PIXEL`, never `0.5` or `1.5`.
- **Colors:** each season defines its daytime colors once. `tintColors` mixes them for dawn, dusk and night. Lights stay out of the color set, so they stay bright. In a cache, a light that is always on uses `drawLight`, a light only at night `drawNightLight`, and a part the tint darkens less (moonlit snow, landmarks, buildings) `drawWithTintShare`.
- **Cache:** `drawCached` draws still parts once and copies them each frame. It draws in the day colors and lays the tint over the copy. The `drawCached` closure must draw with the colors it is given, never the outer colors, or the part is tinted twice. A color set made from scene colors uses `deriveColors`. Keep raw changing numbers out of the colors. Moving parts are drawn every frame (a model's `drawEachFrame`).
- **Models:** each part (tree, cabin, towel) is a model in its season's list (`AUTUMN_MODELS`). To move a part, change its place in the code.
- **Time:** read the hour and month only through `getCurrentHour` and `toShownTime`, never `getHours()`, so they follow the shown time zone.
- **Random:** random strokes are made once from a fixed seed. Give a new `makeRandomPoints` list or `pseudoRandom` call a seed no other one in that file uses. A tree maker that uses `Math.random` seeds itself with `withSeededRandom` (like `makeStrokeTreeModel`). A new one does the same.
- **Sizes:** use `metersToSteps(meters, groundY)` for every new part, and add it to the size table in `docs/sizes.md`.
- **Text:** all text uses the pixel font (`ui/pixel-font.js`).
- **Sprites:** a new sprite or pixel array gets a `// prettier-ignore` line above it. Else Prettier (VS Code formats on save) puts a short one on one line, and the picture is lost.

## How to test

Check as much as the change needs, not more:

- **Text, plan, docs:** no checks.
- **Code that does not change the look:** `npm run build`, `npm run lint` and `npm test` (in PowerShell: Vitest fails in Git Bash).
- **A look change in one spot:** screenshots of only the cases it touches (the filter below), and one crop.
- **A big look change, or one that could slow the drawing:** all screenshots and `npm run speed`.

- `npm start` opens the clock. The panel under the clock is for every visitor. Keys: G, S, M and O open the Globe, Scene, Mode and settings tabs, and I opens the settings tab with About (G and S switch the view; G flips it). The arrows work in the open tab: in Globe and Scene, Left and Right move 1 hour, and in Scene Up and Down step the sky; in Mode, Up and Down pick the mode and Left and Right the cell size. Space pauses, 0 is Now, 1 to 4 pick a season and T the tour (only in the scene), Shift and an arrow turn the globe, H hides the panel.
- Test values in the address: `?season=`, `?hour=`, `?panel=off` (no panel), `?frame=off` (no foreground frame), `?tour=`, `?weather=`, `?temperature=`, `?climate=` (`mild`: no winter, `tropical`: summer all year, `wet`: a short mild winter, like Istanbul, `desert`: Cairo), `?land=` (`flat`, `hills`, `steep` or `river`: the mountains and the water of the place), `?scene=` (a scene of the shown season, like `bay`), `?globe` (the Globe view), `?city=`, `?icons`, `?favicon` (big test pages, `ui/test-sheets.js`), `?mode=` and `?cell=` (the display mode, like `?mode=ascii&cell=3`). In the screenshot tool also `?seconds=` (animation clock), `?transition=` (a point in seconds of the way between the globe and the scene, `?transition=1.33` is the half fade), `?date=` (the default is 2026-11-21), `?skyline` (a big city) and `?place=` (any place, also a small one).
- Screenshots (Playwright, `npm install` once). Same code gives the same bytes. See `tools/screenshots/README.md`:
  ```
  node tools/screenshots/take-screenshots.js before
  node tools/screenshots/take-screenshots.js after
  node tools/screenshots/compare-screenshots.js before after
  ```
  Only some cases: add parts of their names, like `take-screenshots.js after landmark,style-bergen`. The compare uses the cases in both runs.
  Output in `tools/screenshots/out/` (not in git). Only the newest runs are kept. To try a change again, run `after` again, so `before` stays. The tool has no network, so the weather is clear unless `?weather=` picks one.
- `npm test` runs the unit tests (jsdom cannot draw: `tests/setup.js` gives a stand-in canvas, and fails a test that asks a host other than localhost). Add a test for logic that does not draw.
- `npm run test:ui` runs the UI tests in a real Chrome (`tests/ui/panel-ui.js`, Node's test runner and Playwright). Run it after a change to the panel or the keys.
- `node --check` on each changed `.js` file, and `npm run build` for broken imports.
- CI runs `npm run format:check` and `npm run lint`, so run `npm run format` and `npm run lint` before a commit. An edit made outside VS Code skips the format on save.
- Python tools: `ruff check tools` and `ruff format --check tools` (CI runs both). `ruff format tools` fixes the format. Install once: `python -m pip install ruff`.
- `npm run speed` (and `-- --slow`) prints ms per frame per season. `-- --modes` prints each display mode at cell 1, 2 and 3 on the 4K screen and a laptop. Run it before and after a change that could slow the drawing.
- `npm run gif` makes the README GIF again (Python with Pillow). `node tools/icons/make-icons.js` makes the app icons again.
