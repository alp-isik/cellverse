# Plan

Work notes for the clock. What the app does now is in the README.

Last update: 2026-11-18.

## Status

- Everything is on `main`. Start a new short branch for the next feature. Next up: phase 4 (real weather), or first the 2 ideas from 2026-11-18 (detail in the joins, a better autumn bench).
- Done: a devlog with screenshots of each version (`devlog/README.md`), 4 season scenes, real sun times, fades between times of day, a camera that slides between the seasons and a tour mode (phase 1 below), the demo panel, marker-style trees, palm, pines and mountains, lakes and far forests, a frozen lake, pines that bend in the wind, a brown log cottage in the shape of an English cottage (single window, arched door and a wide shuttered window on the ground floor, a wide shuttered window on the side, one big gable window with green shutters, white window frames, window boxes, stone steps, holly bushes, snow icing on the roof, a stone chimney, and a flagstone path in a mild S with kerbs and 2 lantern posts), a lantern and window light at night, birds in random groups, an island with a lighthouse in summer, and a drawing cache that keeps most frames at about 4 to 14 ms.

## Alp's wishes

Wishes from Alp for how the clock must look and work. Keep them true in every change, and check them in the screenshots.

- **Level shore:** all 4 seasons have their shore at y 140. The shore stays level through the joins, with no step or slope.
- **Slim far shore:** the far shore is a slim line, like the island's sand line in summer, in every season.
- **Beach only next to summer:** sand is only on summer's island and on the far shore in the 2 joins next to summer (spring -> summer <- autumn). There it thins out away from summer. Spring and autumn have a slim dark line in their forest color, and winter a slim snow line.
- **Joins look like real land:** nothing fades in see-through. Next to summer, the mountains sink into the sea and the far forest ends in a cape. The island runs on into the autumn shore, with the same sand line.
- **Trees in joins:** no tree covers another one. Each tree stands on the ground of its own season.
- **Reflection only on water:** the sun's and moon's reflection shows only on water, never on land, also in the joins. Ice has no reflection.
- **Nothing vanishes in view:** a season stays drawn until its edge trees are off the screen.
- **Demo panel:** the day and the tour have separate rows. Day: Pause, Real, 1 min/s, 10 min/s, 1 h/s. Tour: Off, Pause, Slow, Fast. No 2x, 5x or 10x buttons.
- **Season buttons pick a date:** a season button moves the date to a day in that season.
- **Winter pines:** all winter pines (far, big front ones and the ones in joins) use the same 3 greens, one per tree, like the colors of the autumn forest, with needle strokes and snow.
- **Winter house:** a brown log cottage on a low stone base, in the shape of the English cottage from Alp's picture, without its middle floor. Ground floor, from left to right: a single window, the arched door in a white arch, a wide window like the gable window (cross, green shutters, window box). Every window has shutters; narrow windows get narrower ones. The same wide window on the side, and one big window in the gable. White window frames, window boxes, stone steps, holly bushes, a stone chimney. (Red boards with white trim were tried, and Alp chose brown logs.) The path is flagstones in a mild S with smooth edges and a kerb line on each side.
- **Opening the page:** it opens as a file or with Live Server. No `.vscode` folder. The `darkreader-lock` line stops the Dark Reader extension from hiding the scene.
- **Devlog log:** at the end of each work session, add a row to the Log table in `devlog/README.md` (date, session number and name, what happened), and a chapter with screenshots when the look changed.
- **Check with screenshots:** take screenshots before and after each change to the look (all seasons, times of day and joins), and look at them.

## How the code works

- The scene uses a 320 x 180 grid. The canvas has 2 canvas pixels per grid step (`PIXELS_PER_STEP` in `background/drawing/canvas.js`). `FINE_PIXEL` is half a step, for fine detail. Use multiples of `FINE_PIXEL` for sizes, never `0.5` or `1.5`, so the pixels stay sharp.
- Each season defines its colors once, for daytime. `tintColors` mixes them toward the sky's tint for dawn, dusk and night. Lights (Christmas lights, the cabin window) are not in the color set, so they stay bright.
- `time.js` holds the page time. The clock, the background and the demo all read it.
- The shared drawing tools are in `background/drawing/`, one file per topic. `canvas.js` loads first, because the others use its grid and `ctx`. The winter house is in `background/seasons/cabin.js`, and its path in `cabin-path.js`.
- `drawCached` in `drawing/canvas.js` draws the parts of a scene that do not move (mountains, forests, fields, trees) once on a hidden canvas, and copies it in each frame. It draws them again only when their colors change. Each season puts its still parts in one `draw...Land` function. Parts that move (lake, smoke, lights, falling things) are drawn in every frame. `drawSwayingPine` caches the trunk and each tier of branches of a pine on its own small canvas. In each frame it copies each tier in a few column strips, each strip moved down by the bend at its distance from the trunk. The tips move, the trunk stays still, like the palm leaves.
- Random strokes are made once at the start (`makeStrokeTree`, `makeRandomPoints`). Patterns that must not change between frames use `pseudoRandom`.

## How to test

- Open `index.html?demo` in Chrome, or with Live Server. Use the panel or the keys: Left and Right move 1 hour, Space pauses, 0 to 4 pick a season, H hides the panel.
- Screenshot from the terminal, for example:
  `chrome.exe --headless=new --window-size=1280,720 --virtual-time-budget=3000 --screenshot=out.png "file:///.../index.html?season=winter&hour=12"`
- Check the scripts: `node --check` on each `.js` file.

## Next: one connected world

The four seasons become one world, in this order: summer, autumn, winter, spring, and back to summer. The camera slides to a new season the short way around. Later the weather app joins, and a city search slides to that city's season and weather. Planned on 2026-11-18. Each phase gives a working app, so we can stop after any phase.

Why it fits the code: all scenes share the horizon line (`HORIZON_Y`), the sky and the layout (mountains, water, far shore, ground). Autumn, winter and spring have a lake at the same height, and summer has the sea there. The still parts are cached, so two scenes side by side during a slide are cheap.

1. **The slide, and a tour mode.** Done on 2026-11-18, in `background/camera.js`.
   - The camera slides to a new season the short way around, in 2.5 seconds per season. The sky, sun, moon, stars and clouds stay in place. Only the ground slides.
   - Each season, each join and the sky are drawn on their own layer, 12 times per second. While the camera moves, the layers are put together in every screen frame (about 60 per second), so the slide is smooth.
   - Tour mode (`?tour=slow`, `?tour=fast` or `?tour=paused`, and the Tour row in the demo panel): the camera keeps gliding around the whole world. Good for the desktop wallpaper. The demo panel has separate rows for the day speed and the tour.
2. **Joins between the seasons.** Done on 2026-11-18, in `background/joins.js`, as auto-mixed strips: each season's mountains, water and ground go on into the strip from its own side and fade into the other, and trees of both seasons stand mixed in the middle. The mountains use the world x, so they line up everywhere.
   - 2026-11-18: the ground edge (where the water ends) is now one line in a join. Each season gives its edge (`getGroundTopY` in `main.js`), and the join bends from one to the other. A join next to summer moves with the tide, so its water and ground are drawn again in every round (about 2 ms). The join has 2 small trees now, one of each season, placed so no tree covers another.
   - 2026-11-18: summer has open sea at the horizon, so in the 2 joins with summer the other season's mountains and far shore are not faded. They are drawn solid up to a coast (`drawFarLandToSea` in `joins.js`). From spring to summer, the mountains sink into the sea and the far forest ends in a cape. From summer to autumn, the autumn shore starts where the island ends, the island's sand line runs on along it, and the mountains rise behind it. Each season has a `draw...FarLand` function for this.
   - 2026-11-18: each season draws the sun's or moon's reflection only inside its own width, and a join draws its own, only on its water. It fades out toward winter, because ice has no reflection.
   - 2026-11-18: the far shore in spring, autumn and winter is a slim line at the water, like the island's (`drawShoreForest`, `drawFarPines`). Only next to summer it gets sand (`drawBeachNearSea` in `joins.js`). All winter pines share 3 greens (`getWinterPineColors`). The far pines also have needle strokes, snow and a paler back row.
   - 2026-11-18: all 4 seasons have their shore at y 140 now (`MEADOW_TOP_Y`, `SHORE_Y`, `LAKE_BOTTOM_Y`, `SNOW_FIELD_TOP_Y`), so the shore stays level in the joins. The bench and some tufts moved down with it. Summer's tide and ripples fade out near the scene's edges (`TIDE_EDGE_WIDTH`), so the water line meets the joins at a fixed height. A season now stays on the screen until its margins are gone too, so its edge trees no longer vanish in view.
   - Next (idea from Alp, 2026-11-18): the land in a join looks bare. It should copy the details of the season it blends into: grass blades, flowers and tufts toward spring, fallen leaves and dry grass toward autumn, snow drifts toward winter, sand dots toward summer. Each detail fades in toward its own season's side, like the ground colors do.
   - The color bands inside the ground (for example the darker rows of the meadow) still fade into each other, so you can see two sets of faint rows. Match them too if they look wrong.
   - If a join does not look right, replace it with a hand-made one: a rocky cape with the lighthouse (summer to autumn), the autumn lake freezing (autumn to winter), the snow melting into the meadow (winter to spring), the spring lake opening into the sea (spring to summer).
   - Maybe parallax: the far mountains move slower than the ground.
3. **Split `drawing.js` into topic files, before the weather.** Done on 2026-11-18. The old `drawing.js` (953 lines) is now 9 files in `background/drawing/`: `canvas.js`, `colors.js`, `random.js`, `shapes.js`, `landscape.js` (mountains and lake), `trees.js`, `pines.js`, `grass.js` and `falling.js`. The cabin moved from `winter.js` to `seasons/cabin.js`. All files are under 300 lines. The code moved line by line with no changes, and screenshots of every season, 4 times of day and all 4 joins were the same, pixel for pixel, before and after.
4. **Real weather: merge my weather app** (`portfolio/weather-app`). Both are plain HTML, CSS and JavaScript, and the weather app already uses the free Open-Meteo API (no key).
   - Get the weather for my location every 15 minutes or so: the weather code, cloud cover, rain or snow, wind speed and direction, and the temperature.
   - The weather is separate from the season. A winter day can be clear with no snow falling, or windy, or rainy. So each kind of weather is its own effect, in its own file in a `background/weather/` folder, on top of any season:
     - `weather.js`: gets the weather, turns the weather code into effects, and lets the demo pick a weather (`?weather=rain`, and weather buttons in the demo panel).
     - `wind.js`: wind strength and direction. Trees, palm fronds and pines sway more, clouds and birds move faster, and falling leaves, petals, snow and rain drift with it.
     - `rain.js`: rain streaks, rings on the lake and the sea, and darker, wet ground.
     - `snow.js`: falling snow, in any season. The falling snow in the winter scene moves here, so a clear winter day has none.
     - `fog.js`: haze that hides the far mountains and the far shore.
     - `clouds.js` (or in `sky.js`): cloud cover from clear to overcast. More clouds, greyer clouds and a darker sky.
     - `thunder.js`: lightning flashes and a bolt during a storm.
   - Clouds and light, in clear weather too:
     - A cloud that passes in front of the sun or the moon dims it: less glow, a weaker glade (the sun's or the moon's reflection on the water), and slightly darker ground.
     - Cloud shadows drift over the ground under the clouds.
     - On an overcast day the sun and its glade are hidden.
   - The temperature shows in a small widget under the clock.
   - Polish the weather app first, then bring its API code over. Afterwards, decide what happens to the weather-app repo: keep it as the first version, or archive it. Then add a chapter about the merge to the devlog (`devlog/README.md`), with screenshots.
5. **City search.** Click the weather widget to open a small search box. The camera slides to that city's season (south of the equator the seasons switch around), with its real weather and its local time of day. Open-Meteo gives the city's time zone (`timezone=auto`). A button goes back to my own location.
6. **City versions of the scenes.** When the searched place is a city, the scene gets a city look in the same season: buildings and a skyline in place of the far forest, street lights at night. Open-Meteo's geocoding answer gives the population, so a place with more than about 100 000 people gets the city look, and smaller places keep the nature look.
7. **Landmarks for famous places.** A small list of cities, each with its own small drawing in the scene. For example, the Opera House in Sydney, the Eiffel Tower in Paris, the Opera House in Oslo, the mosques on the skyline of Istanbul. Start with 2 or 3 cities, and add more later. All drawn in code, in our own style.

This is a big project. Phases 1 to 5 come first, because 6 and 7 need the slide, the weather and the search.

Small item: speed in summer. A frame takes about 30 ms, because the palm sways and is drawn again in every frame. The other seasons take about 4 ms. Idea: cache the trunk, and draw only the fronds in every frame.

## Decisions

- 2x detail, not 3x: at 3x the leaf dabs get too small and the trees look smooth, not painted. To try again, change `PIXELS_PER_STEP` and make the leaf dabs bigger.
- If pixel art stops working for the look, the fallback is a full painted style at screen size (no pixels).
- 2026-11-18: the tech stack stays plain HTML, CSS and JavaScript with a canvas. A framework like React does not help with drawing on a canvas, and the page still opens as a file, with no build step. The files got long, so the fix is to split them by topic (Next 3), not a new stack. When the weather merge adds many more files, think about Vite with ES modules (`import` and `export`): the order of the script tags would not matter any more. The cost: the page then needs `npm run dev` or a build, and no longer opens as a plain file.
- 2026-11-18: we tried cut-outs of the paintings in the scene. They clashed with the drawn pixel scene, and moving them row by row did not look good. We draw everything ourselves. The palm that worked best: separate fronds in a dome, each one painted with dense dark strokes and lighter strokes on top.

## Inspiration

- The beach at the end of Katana Zero: the mood for the summer scene. Own art, not a copy.
- Tree drawings by an artist on Instagram: the stroke style for trees, pines, palms, clouds and grass. Mention them only briefly and without the artist's name, because the scene does not look like their work any more.
- The pictures are not in the repo any more. On the PC that has them, they are in `Downloads/tree-inspiration` (240 pictures, named by subject, for example `056_tree_green-4shades.jpg`). `index.csv` links each one to its post.
- The pictures are someone else's art, so they are not in the git history either. They were removed from all commits on 2026-11-18.

## Parked ideas

Bigger ideas, in the order I would do them:

1. Northern lights on clear winter nights. They fit Oslo.
2. Little animals: ducks on the autumn lake, fireflies on summer nights, a deer by the winter forest.
3. Make it public on GitHub Pages, as a portfolio link and as my desktop wallpaper (see Lively Wallpaper below). The pictures are out of the git history, so the repo can go public.

Small ideas:

- Make the autumn bench look better (idea from Alp, 2026-11-18). Now it is only 2 rails on 2 legs. Give it a proper backrest, a seat and legs, in wood with a light top edge. Maybe a few fallen leaves on the seat.

- Run the clock as my desktop wallpaper with Lively Wallpaper (a free Windows app that shows a web page as the wallpaper).
- A pixel-style font for the clock.
- A plane flies across the sky in the colors of the local flag carrier (the country's main airline), picked from the location. For example, SAS in Norway or Turkish Airlines in Turkey. Use only the colors in our own drawing, not the airline's logo. Park until the look of the scenes is right.
