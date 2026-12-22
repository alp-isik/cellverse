# Cellverse

A clock over a pixel-art scene: the seasons, the real sun and the real weather of any place, and one menu. The landscapes get painted one by one (the lake park is), the others are drawn in code. Plain HTML, CSS and JavaScript modules, run with Vite (`npm start`).

**Goal:** a world as true to life as pixel art allows. It is a portfolio piece that grows from time to time. So keep it easy to pick up again: clear code, one rule for each job, and a plan that says what comes next.

- What the app does: `README.md`. Open work and decisions: `PLAN.md`, with the next step under Now. The progress log: `devlog/README.md`.
- Where each part is, and how it works: `docs/code-notes.md`. Read its first part, then only the part you work on.
- How a painted view is made, step by step: `docs/painted-views.md`.
- `demo-pages.json` has the best places to show in a live demo, about 8. Change it when a new scene, city or page comes in.
- Which places get which landmark, and the easter eggs: `docs/places.md`, a checklist. Tick a place when its landmark is done.

## The look

Keep these true in every change, and check them in the screenshots. The rules for the shore, the beach, the joins, the trees and the pines are for the drawn scenes.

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
- **Menu:** one small menu in the lower right corner, closed at the start, that hides itself. One Now button, first in the Time row, goes back to the real date, time and season. No other Now button (Real in the Speed row is a speed, not a jump back). Separate rows for the speed (Pause, Real, 1 min/s, 10 min/s, 1 h/s), the tour (Off, Pause, Slow, Fast) and the sky. No 2x, 5x or 10x buttons. A season button moves the date to a day in that season. On the globe the seasons, Tour and Sky hide.
- **Winter pines:** all of them use the same 3 greens, one per tree, with needle strokes and snow.
- **Winter house:** a brown log cottage on a low stone base, like an English cottage without its middle floor. Ground floor, left to right: a single window, the arched door in a white arch, a wide window (cross, green shutters, window box). The same wide window on the side, one big gable window. Shutters on every window, white frames, window boxes, stone steps, holly bushes, a stone chimney. The path is flagstones in a mild S with smooth edges and a kerb line on each side. (Red boards were tried; brown logs stayed.)
- **Title:** the time without seconds, the place and the weather in the lower left corner of every view, on every screen. The seconds show only on hover, focus or a tap.
- **Screens:** an upright screen shows the middle of the scene, with a small rotate hint that can be closed. No forced rotation.
- **Opening the page:** `npm start` or the VS Code task "Start Cellverse". A plain file does not work (no modules from a file), and Live Server does not either (the land files give 404, so every place is sea). The page is black behind the scene. The `darkreader-lock` line stops Dark Reader from hiding the scene.
- **Devlog:** at the end of each work session, add an entry at the bottom of `devlog/README.md` and a row in its table: number, date, title, short lines that start with Added, Changed, Fixed, Tried or Learned. Done work moves there from the plan. Screenshots when the look changed, in `devlog/images/`. Plain words, no story.
- **Plan:** keep `PLAN.md` a checklist of open work only, in Now, Next or Later.
- **Check with screenshots:** take them before and after each change to the look, and compare with the tool.

## Rules that break things when you forget them

- **Made by a tool:** change the tool in `tools/`, never these files: `city/landmarks.js`, `land/farm-pictures.js`, `globe/city-lights.js`, `ui/zone-countries.js`, `src/painted/**/art.*` and `sky.*` (`tools/painted/`), and all of `public/land/`, `public/climate/`, `public/globe/` and `public/icons/`.
- **Load order:** a `const` worked out while a file loads must come from a file that loaded already, or the page stops with "before initialization". Functions may import in a loop. `world/layout.js` loads early, so keep its imports few. To change another file's variable, call its setter (`setWorldOffsetX`).
- **Grid:** the screen is 320 x 180 steps (`HEIGHT`), the world 320 x 188 (`WORLD_HEIGHT`), and the screen shows the world from row 8 (`VIEW_TOP`). Layers, caches and ground fills use `WORLD_HEIGHT`, and only what is in front of the camera uses `HEIGHT`. `FINE_PIXEL` is half a step, 1 canvas pixel. Use multiples of `FINE_PIXEL`, never `0.5` or `1.5`. A clip is made of boxes on whole fine pixels, never of slanted lines: those give mixed pixels that change from run to run.
- **Colors:** each scene defines its daytime colors once. `tintColors` mixes them for dawn, dusk and night. A light that glows stays out of the color set.
- **Cache:** the closure of `drawCached` draws with the colors it is given, never the outer colors, or the part is tinted twice. Two scenes that show at once need their own cache names. Keep raw changing numbers out of the colors. More: `docs/code-notes.md`, "The cache and the colors".
- **Models:** each part (tree, cabin, towel) is a model in the list of its scene (`AUTUMN_MODELS`). To move a part, change its place in the code.
- **Time:** read the hour and month only through `getCurrentHour` and `toShownTime`, never `getHours()`, so they follow the shown time zone.
- **Random:** random strokes are made once from a fixed seed. Give a new `makeRandomPoints` list or `pseudoRandom` call a seed no other one in that file uses. A maker that uses `Math.random` runs inside `withSeededRandom`.
- **Sizes:** use `metersToSteps(meters, groundY)` for every new part, and add it to the size table in `docs/sizes.md`.
- **Text:** the text on the picture uses the pixel font (`ui/pixel-font.js`), and the menu the font of the system.
- **Sprites:** a new sprite or pixel array gets a `// prettier-ignore` line above it. Else Prettier (VS Code formats on save) puts a short one on one line, and the picture is lost.

## How to test

Check as much as the change needs, not more:

- **Text, plan, docs:** no checks.
- **Code that does not change the look:** `npm run build`, `npm run lint` and `npm test`. For drawing code, all screenshots too: 0 may differ.
- **A look change in one spot:** screenshots of only the cases it touches (the filter below), and one crop.
- **A big look change, or one that could slow the drawing:** all screenshots and `npm run speed`.

- `npm start` opens the clock. The menu is for every visitor. Keys: G, S, M and O open the Globe, Scene, Mode and settings tabs, and I opens the settings tab with About (G and S switch the view; G flips it). The arrows work in the open tab: in Globe and Scene, Left and Right move 1 hour, and in Scene Up and Down step the sky; in Mode, Up and Down pick the mode and Left and Right the cell size. Space pauses, 0 is Now, 1 to 4 pick a season and T the tour (only in the scene), Shift and an arrow turn the globe, H opens and closes the menu.
- Test values in the address, like `?season=winter&hour=23`: [docs/usage.md](docs/usage.md#test-values-in-the-address). The screenshot tool has a few more, like `?date=`: `tools/screenshots/README.md`.
- Screenshots (Playwright, `npm install` once). Same code gives the same bytes. See `tools/screenshots/README.md`:
  ```
  node tools/screenshots/take-screenshots.js before
  node tools/screenshots/take-screenshots.js after
  node tools/screenshots/compare-screenshots.js before after
  ```
  Only some cases: add parts of their names, like `take-screenshots.js after landmark,style-bergen`. The compare uses the cases in both runs.
  Output in `tools/screenshots/out/` (not in git). Only the newest runs are kept. To try a change again, run `after` again, so `before` stays. The tool has no network, so the weather is clear unless `?weather=` picks one.
- `npm test` runs the unit tests (jsdom cannot draw: `tests/setup.js` gives a stand-in canvas, and fails a test that asks a host other than localhost). Add a test for logic that does not draw. Vitest finds no tests when the path starts with a small `c:`: go to the folder with a capital `C:`.
- `npm run test:ui` runs the UI tests in a real Chrome (`tests/ui/`, Node's test runner and Playwright, about 3 minutes). Run it after a change to the title, the menu, the keys or the styles.
- CI runs `npm run format:check` and `npm run lint`, so run `npm run format` and `npm run lint` before a commit. An edit made outside VS Code skips the format on save.
- Python tools: `ruff check tools` and `ruff format --check tools` (CI runs both). `ruff format tools` fixes the format. Install once: `python -m pip install ruff`.
- `npm run speed` (and `-- --slow`) prints ms per frame per season of the drawn scenes, and `-- --painted` of the painted views. `-- --modes` prints each display mode at cell 1, 2 and 3 on the 4K screen and a laptop. Run it before and after a change that could slow the drawing.
- `npm run gif:globe` and `npm run gif:tour` make the two README GIFs again (Python with Pillow). `node tools/icons/make-icons.js` makes the app icons again.
