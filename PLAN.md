# Plan

Checklist for the clock. `[x]` is done, `[ ]` is still to do. What the app does now is in the README. The history with screenshots is in the [devlog](devlog/README.md). The rules for the look, the notes on the code and how to test are in [CLAUDE.md](CLAUDE.md).

Last update: 2026-11-20.

## Now

- Next: phase 4 (real weather). Or first the 2 small ideas: details in the joins (phase 2), and a better autumn bench (small items).
- `main` holds the working version. Start a short branch for each feature.

## Roadmap: one connected world

The four seasons are one world, in this order: summer, autumn, winter, spring, and back to summer. Later the weather app joins, and a city search slides to that city's season and weather. Planned on 2026-11-18.

- Each phase gives a working app, so we can stop after any phase.
- Phases 1 to 5 come first, because 6 and 7 need the slide, the weather and the search.
- Why it fits the code: all scenes share the horizon line (`HORIZON_Y`), the sky and the layout (mountains, water, far shore, ground). The still parts are cached, so two scenes side by side during a slide are cheap.

### Phase 1: the slide and a tour mode

- [x] The camera slides to a new season the short way around, 2.5 seconds per season. The sky, sun, moon, stars and clouds stay. Only the ground slides. (`camera.js`)
- [x] Each season, each join and the sky are drawn on their own layer, 12 times per second. While the camera moves, the layers are put together in every screen frame (about 60 per second), so the slide is smooth.
- [x] Tour mode: `?tour=slow`, `?tour=fast` or `?tour=paused`, and the Tour row in the demo panel. Good for a desktop wallpaper.

### Phase 2: joins between the seasons

- [x] Auto-mixed strips (`joins.js`): each season's mountains, water and ground go on into the strip from its own side and fade into the other. The mountains use the world x, so they line up everywhere.
- [x] The ground edge (where the water ends) is one line in a join. Each season gives its edge (`getGroundTopY` in `season.js`), and the join bends from one to the other. A join next to summer moves with the tide, so it is drawn again in every round (about 2 ms).
- [x] 2 small trees in each join, one of each season, placed so no tree covers another.
- [x] Next to summer, the other season's mountains and far shore are solid up to a coast (`drawFarLandToSea`). Spring to summer: the mountains sink into the sea, and the far forest ends in a cape. Summer to autumn: the autumn shore starts where the island ends, and the island's sand line runs on.
- [x] Each season draws the sun's or moon's reflection only on its own water. A join draws its own, only on its water, and fades it out toward the winter ice.
- [x] The far shore is a slim line (`drawShoreForest`, `drawFarPines`). Sand only next to summer (`drawBeachNearSea`). All winter pines share 3 greens (`getWinterPineColors`).
- [x] All 4 seasons have their shore at y 140 (`MEADOW_TOP_Y`, `SHORE_Y`, `LAKE_BOTTOM_Y`, `SNOW_FIELD_TOP_Y`). The summer tide fades out near the edges (`TIDE_EDGE_WIDTH`). A season stays on the screen until its margins are gone too.
- [ ] Details in the joins (idea from Alp, 2026-11-18). The land in a join looks bare. Copy the details of each side, faded in toward that side: grass blades, flowers and tufts toward spring, fallen leaves and dry grass toward autumn, snow drifts toward winter, sand dots toward summer.
- [ ] The color bands inside the ground (like the darker rows of the meadow) fade into each other, so two sets of faint rows show. Match them if they look wrong.
- [ ] If a join does not look right, replace it with a hand-made one: a rocky cape with the lighthouse (summer to autumn), the lake freezing (autumn to winter), the snow melting into the meadow (winter to spring), the lake opening into the sea (spring to summer).
- [ ] Maybe parallax: the far mountains move slower than the ground.

### Phase 3: split the code by topic

- [x] 2026-11-18: the old `drawing.js` (953 lines) is now 9 files in `drawing/`. The cabin moved out of `winter.js`. All files are under 300 lines. Screenshots before and after: same pixels.
- [x] 2026-11-18: all code moved into `src/`. Winter's files in `seasons/winter/`. The season table in `season.js`, the address in `test-values.js`. 28 screenshots before and after: same pixels.
- [x] 2026-11-18: a screenshot tool in `tools/screenshots/` to prove a change keeps the look (see `CLAUDE.md`).

### Phase 4: real weather (merge `portfolio/weather-app`)

Both apps are plain HTML, CSS and JavaScript. The weather app uses the free Open-Meteo API (no key). The weather is separate from the season: a winter day can be clear, windy or rainy. So each kind of weather is its own effect, on top of any season.

- [ ] Polish the weather app first, then bring its API code over.
- [ ] Get the weather for my location every 15 minutes or so: the weather code, cloud cover, rain or snow, wind speed and direction, and the temperature.
- [ ] One file per effect, in `src/background/weather/`:
  - [ ] `weather.js`: gets the weather, turns the weather code into effects, and lets the demo pick a weather (`?weather=rain`, and weather buttons in the demo panel).
  - [ ] `wind.js`: wind strength and direction. Trees, palm fronds and pines sway more, clouds and birds move faster, falling things drift with it.
  - [ ] `rain.js`: rain streaks, rings on the lake and the sea, and darker, wet ground.
  - [ ] `snow.js`: falling snow, in any season. The falling snow in winter moves here, so a clear winter day has none.
  - [ ] `fog.js`: haze that hides the far mountains and the far shore.
  - [ ] `clouds.js` (or in `sky.js`): cloud cover from clear to overcast. More clouds, greyer clouds and a darker sky.
  - [ ] `thunder.js`: lightning flashes and a bolt during a storm.
- [ ] A cloud in front of the sun or the moon dims it: less glow, a weaker glade (its reflection on the water), and slightly darker ground.
- [ ] Cloud shadows drift over the ground.
- [ ] On an overcast day, the sun and its glade are hidden.
- [ ] The temperature shows in a small widget under the clock.
- [ ] Decide what happens to the weather-app repo: keep it as the first version, or archive it.
- [ ] Add a devlog entry about the merge, with screenshots.

### Phase 5: city search

- [ ] Click the weather widget to open a small search box.
- [ ] The camera slides to that city's season (south of the equator the seasons switch around), with its real weather and its local time of day. Open-Meteo gives the time zone (`timezone=auto`).
- [ ] A button goes back to my own location.

### Phase 6: city versions of the scenes

- [ ] A place with more than about 100 000 people (from Open-Meteo's geocoding answer) gets a city look in the same season: buildings and a skyline in place of the far forest, street lights at night. Smaller places keep the nature look.

### Phase 7: landmarks for famous places

- [ ] A small drawing for each city on a short list. For example the Opera House in Sydney, the Eiffel Tower in Paris, the Opera House in Oslo, the mosques on the skyline of Istanbul. Start with 2 or 3 cities. All drawn in code, in our own style.

### Phase 8: run on every screen

Idea from Alp, 2026-11-18: when the clock is done, run it on many screens, not only as a desktop wallpaper. This phase comes last. One web app works on all of them, so the shared base comes first.

- Shared base:
  - [ ] Put it online on GitHub Pages (see parked ideas), so each device can open it by a web address.
  - [ ] A web app manifest (a small file with the app's name, icon and full-screen mode) and the Apple meta tags. Then a browser can install the clock as an app.
  - [ ] Fit any screen shape: wide, tall (portrait), square and very small. The scene is wide (320 x 180), and `object-fit: cover` cuts off most of it in portrait. Pick one: crop around the middle, or show the whole scene with more sky above and ground below. The clock text must fit too.
  - [ ] Keep the screen on with the Screen Wake Lock API.
  - [ ] Check the speed and the battery use on slow devices (see the summer speed item in small items).
- [ ] iPad: "Add to Home Screen" in Safari opens it full screen. Put the iPad on a stand. iPadOS cannot use a web page as the wallpaper or as a widget.
- [ ] PC widget: install it as an app from Chrome or Edge, in a small window with no browser bars. Keep it on top with the "Always On Top" tool in PowerToys. Or use it as the wallpaper with Lively Wallpaper (a free Windows app that shows a web page as the wallpaper).
- [ ] A small screen-only device: a Raspberry Pi with a small screen, or an old phone, that opens the clock full screen when it starts (kiosk mode).

## Small items

- [ ] Speed in summer: a frame takes about 30 ms, because the palm sways and is drawn again in every frame. The other seasons take about 4 ms. Idea: cache the trunk, and draw only the fronds in every frame.
- [x] Pines like Alp's picture (2026-11-19): narrow cone, sloped strokes with light patches and dark tips, a spire, bark lines on the trunk.
- [ ] Pines: get closer to the picture. It has more light teal, and its strokes are less regular. Compare side by side (`devlog/images/09-pines-compare.png`).
- [ ] Pines: pick the teal of the picture or the 3 greens (`useTeal` in `getWinterPineColors`). Then remove the other one. All winter pines follow it, also the far ones.
- [x] Pines: snow back on the big pines, in its own colors (white on the left, light blue on the right, a blue line under it), so it does not blend into the snow on the ground.
- [x] Far pines in the same style as the big ones: ragged tiers, light on the left, snow caps on the tiers.
- [ ] A better autumn bench (idea from Alp, 2026-11-18). Now it is 2 rails on 2 legs. Give it a backrest, a seat and legs, in wood with a light top edge. Maybe a few fallen leaves on the seat.
- [ ] A pixel-style font for the clock.
- [ ] A plane in the colors of the local flag carrier (the country's main airline), for example SAS in Norway or Turkish Airlines in Turkey. Only the colors, in our own drawing, no logo. Park until the look of the scenes is right.

## Parked ideas

Bigger ideas, in the order I would do them:

- [ ] Northern lights on clear winter nights. They fit Oslo.
- [ ] Little animals: ducks on the autumn lake, fireflies on summer nights, a deer by the winter forest.
- [ ] Make it public on GitHub Pages, as a portfolio link and for every screen (phase 8). The inspiration pictures are out of the git history, so the repo can go public.
- [ ] Each part as its own model (idea from Alp, 2026-11-20). Each tree, house, bench and other part gets its own file or object, with a position and a size. Now each season draws its parts inside its own draw function. The 2 ideas below need this first.
- [ ] Click and move parts (idea from Alp, 2026-11-20). Click a tree or the house, and drag it to a new place. Also good for debugging: it shows where each part is.
- [ ] A paint tool (idea from Alp, 2026-11-20). Draw on the scene, one grid step at a time, so the drawing is pixel art too.
- [ ] People (idea from Alp, 2026-11-20). A few models that walk in the scene: 3 kids and 3 adults to start. Later, people that fit the searched city (phase 5), for example in the local folk dress. Risk: famous people and film characters (Charlie Chaplin, Shrek) are risky, because their name and look are often protected. Keep out offensive memes: employers see the portfolio.

## Decisions

- 2x detail, not 3x: at 3x the leaf dabs get too small and the trees look smooth, not painted. To try again, change `PIXELS_PER_STEP` and make the leaf dabs bigger.
- If pixel art stops working for the look, the fallback is a full painted style at screen size (no pixels).
- 2026-11-18: the tech stack stays plain HTML, CSS and JavaScript with a canvas. A framework like React does not help with drawing on a canvas, and the page still opens as a file, with no build step. When the files got long, the fix was to split them by topic (phase 3), not a new stack. When the weather merge adds many more files, think about Vite with ES modules (`import` and `export`): the order of the script tags would not matter any more. The cost: the page then needs `npm run dev` or a build, and no longer opens as a plain file.
- 2026-11-18: we tried cut-outs of the paintings in the scene. They clashed with the drawn pixel scene, and moving them row by row did not look good. We draw everything ourselves.

## Inspiration

- The beach at the end of Katana Zero: the mood for the summer scene. Own art, not a copy.
- Tree drawings by an artist on Instagram: the stroke style for trees, pines, palms, clouds and grass. Mention them only briefly and without the artist's name, because the scene does not look like their work any more.
- The pictures are not in the repo, and not in the git history (removed from all commits on 2026-11-18), because they are someone else's art. On the PC that has them, they are in `Downloads/tree-inspiration` (240 pictures, named by subject, for example `056_tree_green-4shades.jpg`). `index.csv` links each one to its post.
