# Plan

Open work and decisions. `[ ]` is open, `[x]` is done but not yet in the [devlog](devlog/README.md). Done work moves to the devlog. What the app does: the [README](README.md). The rules for the look and how to test: [CLAUDE.md](CLAUDE.md).

Reference: [the review of 2026-12-10](docs/review-2026-12-10.md), [the size table](docs/sizes.md), [the climate study](docs/climate-study.md), [the frame study](docs/frame-study.md), [the landmark list](docs/places.md), [the scene list](docs/scenes.md), [how the code works](docs/code-notes.md), [every feature in detail](docs/features.md).

Last update: 2026-12-12.

## Now

In this order. Each item with "plan first" needs a plan and Alp's yes before the build.

- [x] **Room at the bottom** (Alp, 2026-12-11: "push everything like a lil bit more up maybe we can eat in from the sky"). The world is 188 rows tall, and the screen shows it from row 8 (devlog entry 59). The whole scene moves up 8 steps, and the sky gets that much shorter; the people keep their size. The new strip at the bottom is front ground for the frame and small effects (puddles, snow, flowers). Before it: a git tag `before-frame` on the last good commit, pushed, as the save point (Alp: "lets have a very specific point of save").
- [x] **The dark foreground frame, version 1** (Alp's pick, 2026-12-07; devlog entry 61). Near-black plants in the 4 corners, by kind of scene: plants in forests and parks, grass at the beach, only a weed on the paved quay (Alp: "depends on the scene being forestry natury or like paved"). The front plants look up to about 1.5 times a person on the path, as if closer to the camera (Alp first: "the plants shouldn't be bigger than people, obviously"; then: "it's just too little right now, both below and above ... we would need a little bit more"). Fixed to the screen and cached; `?frame=off` turns it off. Spec: [docs/frame-study.md](docs/frame-study.md).
- [ ] **The frame: Alp's call on always on or a switch.** Alp sees the before and after PNGs first. A switch would be a row or button in the panel, saved in the browser like the display mode.
- [ ] **The frame, version 2:** the plants move a bit faster than the camera (parallax of about 1.5 to 2 times the camera speed in a slide and the tour), and their tips sway 1 fine pixel in steps with the wind. Then the corners slide out with the camera in a join, in place of the sink. `inspo/wild-n-chill/` is not in git.
- [ ] **The globe, step 3** (Alp, 2026-12-11). Done: the turn follows the page time, the deep zoom with the camera sink, the place card name, the smooth way in and out of the scene (devlog entry 55), the tabs that follow the view (entry 56), and about 4,200 city lights from Natural Earth (entry 57). Open, plan first:
  - Later: a click anywhere asks for the place name, then the same zoom. The name must come from offline data or a service with room for it (the rule on live services in Alp's `CLAUDE.md`).
  - After the frame: land colors and mountain shading on the globe (Alp's yes, 2026-12-11: "should we add some texture to the globe too"). Colors from the climate grid: tan deserts, dark green forests, white ice and snow. Shading from the heights in the world map, lit from the sun, so mountains show best near the day and night line, with snow on high peaks. No river lines: one pixel is about 42 km, and the Amazon is 2 to 10 km wide; a green strip through a desert, like the Nile, comes with the colors.
- [ ] **The weather of the shown date** (Alp, 2026-12-10: "does it actually ever snow in summer, no?"). Plan first. Two parts:
  - The Sky row offers only the weather that really happens at the shown time at that place (no snow in summer). The data is there: `monthSnowDays` has a value per month, but `isWeatherPossibleWith` (`place/climate.js`) adds up the whole year, so snow is allowed in every month.
  - The real weather follows the shown date: past data for a past day, the forecast or the climate for later. Now it is always today's weather, also after a jump to July or to yesterday.
  - Open: by month or by season, and what happens when it really snows in a summer month.
- [ ] **Speed pass** (Alp, 2026-12-10: "60 is base goal, our aim is higher", "if it can't be done I want proof why"). When the page asks for 60 frames a second (a moving camera, a fast day), it must get them, also on the slow laptop, and the aim for motion is the screen's refresh rate. A still scene draws 30 (Decisions). Also make the download small. Measure first (`npm run speed`, Lighthouse, the Performance panel of Chrome DevTools), fix the biggest cost, then measure again. A limit needs proof (a measurement or the docs).
  - All caches redraw at each color change (fast day speeds, dawn and dusk), which gives 70 to 90 ms hitches on a slow laptop. Check `chrome://gpu` on the laptop: without the graphics card, the scale-up to the screen is slow.
  - [x] Option A (Alp's yes, 2026-12-11; devlog entry 57): each cache draws once in day colors, and the tint goes over the copy. Fast winter dusk on the slow processor: 58.9 ms per frame (206 ms at worst) to 13.7 (31), and 143 cache redraws per tint change to 3 or 4 (the sky bands and 2 clouds follow the sky colors). Every case on a normal processor is under 16.7 ms now.
  - Still over 16.7 ms on the slow processor (4 times slower, no graphics card): the joins (17 to 28 ms) and the globe (26 ms). Proof: a winter frame still copies about 10 ms of canvas (the pine atlases and the land with its moonlit-snow layer); with the graphics card on, the same frame is 7 to 11 ms. Ideas: crop each cache layer to its own bounds, tint the pines per frame.
- [ ] **The world follows the clock both ways** (Alp, 2026-12-10: "the npcs should also go back and forth too like the whole world should move back too"). Plan first. It is the base for the planet time travel. Its gaps:
  - The world clock (`getWorldSeconds`) runs only forward. It should follow the page time back too (the slider, a rewind, the planet time travel), with the same speed cap, so the people, boats, clouds and leaves go back.
  - The settled snow (`snowStartTime` in `weather/snow.js`) is a running counter. Work it out from how long it has snowed up to the shown time, so a rewind melts it back and a jump to another day starts fresh.
  - The weather of the shown date: see that item above.
  - Already right: the people per hour, frost, fireflies and night lights follow the page time. Lightning, shooting stars, boats, clouds and leaves run on the world clock: they go back once the first gap is done.
- [ ] **Center the house icon** (Alp, 2026-12-11: "we need to center the house icon too"). Measure its box against the text and the search icon in the scene row and the globe card, the same way as `lineUpIconWithText`.
- [ ] **Open from the day bar and house work** (2026-12-11): after a "no" to the location question, should the house ask again? The slider drag is not checked in Firefox. A screen reader hears the slider time without the date, also past midnight.
- [ ] **A consistency pass over the whole UI** (Alp, 2026-12-11: "lets make our ui like consistent generally"): one style for buttons, cards, icons and text, the same spot for the same control.
- [ ] **Alp checks the look:** the panel text at 16 px on the laptop, the puddles (entry 45), the colors of the clothes (entry 44), and the winter trees: closer branch tiers, a dark core that ends at the lowest branches, snow caps on the outer branch ends, no snow gap on top of the trunk (entries 29 and 30). Do they need more?
- [ ] **Alp's call: arrow keys that move through every button, with Enter to press** (Alp: "not sure"). Now the arrows act in the open tab. The review's pick: keep that, and use Tab plus arrows inside a group (the web pattern) instead of a TV-remote mode.
- [ ] **The PC that is not MWAI-GAME-COMP, after its first sync since the rename** (done on MWAI-GAME-COMP): the sync clones `2-portfolio/cellverse` and moves the old `2-portfolio/pixel-window` to `~/github-trash` (kept 30 days). Git ignores `inspo/` and `tools/land/data/`, so if the old folder had them, move them from the trash into `cellverse/`. Then remove this item.

## Next

The big steps first, because the work after them builds on them (Alp, 2026-11-25).

### 1. The land fits the place

Alp, 2026-11-25: "a big step". Done: the land facts, the mountains, and the water of the place in every season (sea, lake, river or fields). It changes the whole world, so it comes before more buildings and landmarks: where a landmark stands depends on the land.

- [ ] **Real roads and bridges** (Alp, 2026-11-25: "the background and the front should connect from time to time", "as close to the real thing as possible"). Roads between the fields with small houses along them, and where a road crosses the river or the lake, a bridge that joins the land in front to the land behind. From OpenStreetMap (free, ODbL, credited in the i panel), asked like the water near the place (`place/osm-water.js`), or built offline like the land facts. Google Maps does not allow its map data to be copied.
- [ ] **A tractor on the farm road** (Alp, 2026-11-25), driving slowly, in the seasons when farmers work: spring, summer and autumn. It moves, so it is drawn in every frame, after the cached land. Decided 2026-12-11 (afk report Needs you 10, Alp: yes): split the cached land of the 5 field scenes and the joins in two around the road, and draw the tractor between the halves. The same split lets the city windows go dark one by one.
- [ ] **A fjord or an open coast:** the sea version now always shows a bay with a far shore. The sea cells around the place could tell an open coast (like Lisbon), which then shows the open sea in every season, like the beach.
- **Scenes: 11 / 47 done.** The list that covers every kind of place: [docs/scenes.md](docs/scenes.md) (Alp, 2026-12-11: "gimme a list of scenes we should have that would cover every situation in the world"). Each time a scene is ticked there, update this count.

- [ ] **Every kind of landscape** (Alp, 2026-11-25: "we probably should make every kind of landscape for different places, we would need them eventually"). A scene for each kind of land: a sea coast (the beach, cliffs, the harbour), a lake (the scenes now), a river, fields and farms, a forest with no water, mountains and a valley, a desert, a savanna, a steppe and the tundra. Each one in the seasons the place has. Desert, steppe, savanna and tundra come from the climate (Köppen rules), not from land cover data (see Decisions).
  - [ ] A dry tropical scene (a savanna or a desert coast) for a hot place with a long dry season, like Niamey or Darwin, in place of the rainforest.
  - [ ] A summer-only place with no water near still gets the bay and the harbour. Pick the more summer scenes by the water of the place too.
  - [ ] Later maybe a 4th scene for a place with 3 seasons, like Istanbul.
  - [ ] Later: a wet season and a dry season for the tropics.
- [ ] **Far mountains from a wider view:** the relief now looks about 9 km around the place, so Denver (140 m) gets low hills, but the Rockies stand 30 km away. Idea: a sixth layer with the highest land within about 50 km.
- [ ] **The water facts offline** (afk report Needs you 9, Alp: yes, 2026-12-11). overpass-api.de banned the home network for good on 2026-12-11, likely from the many requests of the UI tests and speed runs before they were blocked. Build the water of each place once from OpenStreetMap water and coastline data into files, like the land grid (`tools/land/`) and the climate grid (`tools/climate/`): no live API, no ban, no wait. Plan first: the data source, its size, and the license credit.

### 2. Every place looks like itself

The rule is in `CLAUDE.md`. The landmark list, with what is done: [docs/places.md](docs/places.md).

**Landmarks: 18 / 202 places done.** Landmarks are an ongoing part of the work (Alp, 2026-12-11: "making landmarks is part of the process"): a helper can add a few in any session, and an afk run can too. Each time a place is ticked in `docs/places.md`, update this count (done = places with `[x]`, total = all places in that file).

- [ ] **Every known place has a few houses at least** (Alp, 2026-11-25). A place that the geocoding API knows has people, so it gets a few tiny houses, like the ones by the lighthouse and the pier. More people, more houses: a village gets a small group, a town gets more, and a city over 100 000 gets the skyline. The houses use the style of the place (`pickPlaceStyle`), for example a few wooden houses on the far shore in Norway. Only a place with no name (only the coordinates) keeps the plain nature look. For a place under 100 000 people, the little houses stand on the far shore and in front too, for a village feel. Not in the mild winter park, which has no house.
- [ ] **A view for each size of place** (Alp, 2026-12-04: "Tromsø being a 80k city but it needs a small city view", "the farm view should be like under 10k people"). Now there are 2 sizes: the farms and little houses under 100 000, and the skyline over it (`isBigCity`). Add a small city view between them: a low town, and no skyscrapers in the background. Proposal: farms under about 10 000, the small city from 10 000 to 100 000, the skyline over 100 000. Pick the numbers with Alp. Open: a big city with no tall buildings (Bergen, about 290 000) may need the small city view too. Also: a touristy place gets a landmark even when it is small, like Göreme (add them to [docs/places.md](docs/places.md)).
- [ ] **A big city has a city in front too, not farms** (Alp, 2026-11-30: "Beijing has a farm in the front and the background is a big city"; 2026-12-11: "cities not having farms but settlement"). Plan it with Alp before the build (Alp's yes, 2026-12-10). A city over 100 000 people (`isBigCity`) with no water near shows the skyline behind fields with farms (`drawFarFields` and `drawFarms` in `drawing/far-fields.js`, the buildings in `places/farms.js`). Draw a city part there instead: streets, rows of houses and low blocks in the style of the place (`pickPlaceStyle`), city trees and a park, bigger toward the front, with windows that glow at night and snow on the roofs in winter. No hedges, straw bales, barns or silos. In every season and in the joins. A small place keeps its fields and farms.
- [ ] **A landmark for every capital** (Alp, 2026-11-25: one landmark for most places, a few for the most famous, not too many). First the capitals of Europe, then the rest. The capital comes from the feature code (a new check for PPLC: the old `isCapital` was unused and removed). Also the easter eggs in [docs/places.md](docs/places.md), like a mirage in the Sahara (it needs the desert scene, Next 1). Alp, 2026-12-11: the style of the Brandenburg Gate and Hallgrímskirkja is good, draw more.
- [ ] **Landmarks close to scale** (afk report Needs you 14, Alp, 2026-12-11: "realistic simulation i say. but just with different styles"; not "10x higher" than a building). Now each landmark is drawn to be easy to know, not to scale (Hallgrímskirkja 75 m is 52 fine pixels, Big Ben 96 m is 48). Plan first: one smart scale with the skyline buildings, so a landmark is its real height next to them, with a smallest size so it stays easy to know; add a row to `docs/sizes.md`.
- [ ] **Landmarks for the best-known places**, also when they are not capitals: Bergen (Bryggen) and the most visited cities. Bergen's building style already draws the Bryggen rows, so Bryggen waits for "A landmark can be more than one building".
- [ ] **Landmarks where they really stand** (Alp, 2026-11-25). Now the landmarks of a place stand side by side from one spot. Put each one where it is on the real map, seen from one view: apart, some further back or on a hill. Example: Atakule stands on the Çankaya hill, south of Anıtkabir, not next to it. Check the real map for each place before drawing it.
- [ ] **Famous bridges** (Alp, 2026-11-25). A bridge spans the water, so it can cross the lake or the sea in the scene, with the water and the reflection under it. First: the Golden Gate Bridge in San Francisco (red, with 2 tall towers and long cables), and the 3 bridges over the Bosphorus in Istanbul (the 15 July Martyrs Bridge, the Fatih Sultan Mehmet Bridge and the Yavuz Sultan Selim Bridge), with lights on the cables at night. Then more: Tower Bridge in London, the Sydney Harbour Bridge next to the Opera House, and the Brooklyn Bridge in New York. Check how it looks in each season: over the ice in winter and over the open sea in summer.
- [ ] **A landmark can be more than one building:** a row of houses (Bergen), things in the sky (balloons) or on the water (the ferry). Let a landmark have parts that move, drawn in each frame, and parts that stay still, cached. The ferry and the balloons are built by hand now: do this when a 3rd case comes.
- [ ] **The tour shows other parts of the town** (Alp, 2026-11-25: "we see like opera house 2 times"). Each scene of the ring shows another slice of the skyline and other landmarks of the city, so the tour does not repeat itself.
- [ ] **Overhead wires in Japan** (Alp, 2026-11-25): utility poles with many power lines along the streets, a well-known look of Tokyo and other Japanese cities. Part of the Japan style (`places/building-styles.js`). Decided 2026-12-11 (Alp: yes): wait until a city has a street in front (A big city has a city in front too), and put the poles and wires there; from the far shore they are too thin to see.
- [ ] **Windows that light up and go dark one by one at night.** Now each window is on or off all night, because the buildings are cached.

### 3. More steps

- [ ] **People that are less copy-paste.** Each person has their own walk (`WALKS` in `people.js`), and the older couple stops now and then, only at a bench (entries 47 and 49). Next: many different people, like NPCs in a game, each going about the world (Alp, 2026-12-10: "I want different people like NPCs going around, not only 1 couple"). Today each scene draws its own copy of the same 8 people.
  - [ ] More or fewer people by the place (Alp, 2026-12-10): a big city gets a busy path, a village or farm a quiet one. Tie it to the size of the place (`isBigCity`, the population) and to the season and weather.
  - [ ] More looks for the people, and people that fit the searched city, for example in local folk dress. Use our own characters: famous people and film characters are risky, because their name and look are often protected.
- [ ] **The same quality for every part** (Alp, 2026-11-25: "I want this quality for everything"). The landmarks and the buildings set the bar: fine pixels, their own real colors, light from the left, and the details that make a thing easy to know. Bring the older parts up to it, one at a time, with screenshots before and after: the trees, the mountains, the water, the cabin, the lighthouse, the people and the animals.
- [ ] **Small fixes, found in the afk run of 2026-12-11** (each one small, not urgent):
  - `?city=Washington` picks Washington, Utah: `findCities` puts the biggest exact name match first, and D.C. is named "Washington D.C.".
  - Cloud shade: the 2 trees in each join and the hare, fox and squirrel are not models, so they get no shade. The shade is laid over each model after the whole scene, so a part drawn later in front of it gets its shade too: shade each model in its draw order instead.
  - The hour slider updates its spoken time 5 times a second, so at a fast day a screen reader may read each new minute. Pick: stop it while the slider has the focus, or speak less often.
  - The UI tests still ask the live weather forecast (about 42 calls a push). Block it like the archive, by the rule on live services.
  - A browser that adds noise to canvas reads (Brave) could misread the land files, the climate tiles and the world map. Not checked.
  - A touch on the faded hour slider moves the hour, because a slider acts on the touch itself, not on a click. Check on a real phone.
  - The walkers unit tests loop 20,000 steps, so they can pass the 5 second limit while other tests run on the PC at the same time.
- [ ] **More kinds of weather, where they really happen** (Alp, 2026-11-25). Hail is done (afk run of 2026-12-11). Maybe also sleet (rain and snow together) and freezing rain, and a sandstorm in deserts. Each one only where it happens.

## Later

### Planet and space

- [ ] **Planet and space** (Alp: "basically a space simulation like that video", the reel in `inspo/reels/`; "click locations with their names to get closer to it, like how Google Earth does it"; 2026-12-09: "it actually being a full planet simulation, we will turn it into that too"). The idea: zoom out from the scene to the whole Earth, then the solar system, the galaxy and black holes, all in pixel art. Later maybe a timelapse of the universe. Take the mood of the reel, not its art. Review of 2026-12-09, measured with a prototype (not kept):
  - Canvas 2D is enough: a turning globe at 640 x 360 takes under 2 ms a frame with a lookup table per view (a spin only adds to the longitude). No WebGL.
  - Map: a new tool builds one 1440 x 720 world map (0.25 degree, about 164 KB) from `public/land/`. Use the sea layer and only big lakes, else Scandinavia gets speckled.
  - Done: the Globe view (devlog entries 54 and 55). Its next steps are in Now.
  - From the planet down to the scenes: the zoom into a city (Now) is also the zoom for a click on a pinned card.
  - Time on the planet (Alp, 2026-12-10): the planet runs the real date and season. A season pick, for demos, does not jump: the sun runs fast until that season comes, "like time travel back n forth". Alp, 2026-12-11: "make earth go super fast and turn around ... the sun very fast then it does the thing of making it look like changed seasons". On the globe a season shows only as a small tilt of the day and night line, so it needs the snow and green from the climate grid (step 3, Later) to be seen, and the solar system view to show the orbit.
  - Later: a zoom out from the scene; close views like the reel; the Moon; the solar system with the other planets, and the rest of space as far stars, no Milky Way (Alp, 2026-12-11: "if we tried milky way it might be too much"). Check each map license first.
  - Scope: the globe is 2 to 3 sessions, with no timebox (Alp's pick, `context/roadmap.md`).
- [ ] **The icon** (Alp: "we can do a bit more with the icon"): the Globe view is built, so this can start. Idea from the review: one pane of the window in Mosaic tiles (characters cannot be read at 16 px).
- [ ] **Turn it into a game** (Alp, 2026-12-07). Open: what the player does and what the goal is. It is a web page already, so no port is needed. The engine: see Decisions.

### Look

- [ ] **A look like Wild n Chill** (Alp, 2026-12-06: "I want the pixel window to kind of look like that"). Wild n Chill is a cozy pixel-art survival game by Wombat Brawler (the Cast n Chill studio), out in August 2027. Lessons from its Steam screenshots (2026-12-07): a near-black foreground (leaves, branches, reeds) frames the scene (version 1 done, devlog entry 61); warm light from behind (gold and orange sky) against cool blue and purple shadows; mist and haze layers make far things lighter and paler, so the scene has depth; a warm rim light on the edges of trees and roofs; small floating lights (fireflies, dust); mist on the water. Reference pictures and trailers: `inspo/wild-n-chill/`.
  - [ ] The other lessons, one at a time, after the frame.
- [ ] **Art modes** (Alp, 2026-12-10: "maybe make artistic modes too... only the most famous GOATs"; 2026-12-11: "maybe we can add a paint version"). Plan first. Display modes in the style of the most famous painters, like Edvard Munch (swirling strokes, as in The Scream) and Leonardo da Vinci (soft edges, warm browns). Their old paintings are public domain, and a style is free to use.
  - How: a painting is no fixed pattern, but it can be built on the cell engine. First a **Paint** mode: each cell is a short brush stroke, turned along the edges of the scene (the direction the brightness changes least), from a set of stroke masks made once, like the characters. Each stroke keeps its shape from frame to frame, like the mosaic tiles, so nothing flickers.
  - Then the painters as Paint variants: Munch with longer strokes that curve along the flow and his strong orange and blue; da Vinci with soft blended edges (sfumato), warm earth colors and fine fixed cracks in the paint (craquelure).
- [ ] **More display modes: Stained glass, Cross-stitch and Old TV** (Alp, 2026-12-11). Plan first. Stained glass: uneven glass pieces with dark lead lines, lit from behind, close to Mosaic but with irregular pieces. Cross-stitch: each cell is a small X of thread on cloth. Old TV (CRT): red, green and blue stripes in each cell and dark scanlines. All three use the cell engine: one picture per cell, made once, with a fixed shape per cell, so they stay fast and do not flicker, and all follow the light rule.
  - Also: Edges (`/ \ | -` along the outlines) and Binary (`0 1`).
- [ ] **2.5D** (Alp, 2026-12-04: "maybe make pixel window 2.5D?"). Open: what 2.5D means here, for example layers that move at different speeds (parallax: the far mountains slower than the ground) or sprite stacking (flat slices stacked to look 3D). Risk: it touches every drawing. First step: one test scene.
- [ ] **Better effects with pixelfx** (Alp, 2026-11-30; [patch-gg/pixelfx](https://github.com/patch-gg/pixelfx), MIT): 244 pixel art effects in plain JavaScript, with weather and nature in the list. Use it to see how a good effect moves, for the rain, the snow, the thunder, the leaves, the butterflies and the puddles. Try one first: the thunder. The style must still match ours. If its code is copied, keep its MIT license text with it.
- [ ] **Trees that live through the year** (Alp, 2026-11-25). The trees change slowly with the real date: in spring the buds open, the leaves grow and the blossoms open and then fall; in autumn the leaves turn and fall, fewer each week, until the trees are bare; in winter they stay bare or under snow. The date at the place and its climate set how far each step is. Each tree a bit early or late, so they do not change all at once.
- [ ] **Pines on the beach dunes** of the North Sea and the Baltic. Waits until the land data has a coast type (sand or rock): a climate rule alone cannot tell a dune coast (Alp's yes, 2026-12-10).
- [ ] Pines: get closer to the reference picture. It has more light teal, and its strokes are less regular. Compare side by side (`devlog/images/09-pines-compare.png`).
- [ ] The color bands in the ground of a join (like the darker rows of the meadow) fade into each other, so two sets of faint rows show. Match them if they look wrong.
- [ ] If a join does not look right, replace it with a hand-made one: a rocky cape with a lighthouse (summer to autumn), the lake freezing (autumn to winter), snow melting into the meadow (winter to spring), the lake opening into the sea (spring to summer).
- [ ] **A tree swing** (Alp, 2026-12-02): a swing that hangs from a strong branch of a leafy tree. Open: which season and scene, and whether a kid uses it.
- [ ] A plane in the colors of the local flag carrier (the country's main airline), for example SAS in Norway. Only the colors, in our own drawing, no logo. Wait until the look of the scenes is right.

### Panel and page

- [ ] **Pinned clocks** (Alp, 2026-12-10: "the user might want to see where one of their friend in tokyos time and the other one in washington dc time"). Pin a few more places, each as a small horizontal card with the place name and its real time, for example Tokyo and Washington DC. Alp's idea (2026-12-10): the cards sit on the right, the visitor can drag them, and each card has a small copy of our scene for that place as its background. Plan first:
  - Each card is our same simulation, only small (Alp, 2026-12-10: "it would be our simulation rn, just small"; "it would have their own season and like stuff living there"): the season, sky, weather and life of that place. Only the real time on a card: no demo speeds, no slider, no tour ("we dont have time for super crazy shit").
  - The cost: the scene now draws one place at a time (one place, season, weather and sky). A card needs a scene draw that takes the place as input. Real time only keeps it cheap: a card can redraw at a low frame rate (about 10 a second), and its still parts use `drawCached`.
  - Each card needs the climate and weather of its place: the offline climate grid has them, so the cards do not hit the Open-Meteo limit.
  - Open: how a visitor adds and removes a pin (the city search?), how many fit, and where the cards go on a phone.
  - With the planet (Alp, 2026-12-10: "looking at the world from outer space too we can still have those pinned stuff on the side and zoom into there"): the cards stay on the side in the planet view too, and a click on a card zooms down to that place, the same zoom as a click on a name on the globe. So build the zoom once for both.
- [x] **A time format switch** (Alp, 2026-12-11: "let the user arrange how the time shows to them, maybe even in us they dont want that and wanna see 24hrs"). Done: Auto, 24 h and 12 h in the new settings tab (a gear), saved in the browser.
- [ ] **A flaky UI test:** "moves the focus between the tabs with the arrow keys" failed once on 2026-12-11 and passed on the next run of the same code. Find why before it hides a real bug.
- [ ] **Mellow music** (Alp, 2026-12-12: "adding a mild music to the cellverse too like something mellow"). Plan first, Alp wants to talk about it later. Browsers block sound before the first click, so it starts off, with a switch in the settings tab. Open: one track, or one that follows the season and the time of day; and where the music comes from: ACE-Step makes it on the desktop PC (see Games in `context/looked-into.md` in `claude-config`), or a free track with a clear license. Keep the files small and load them only when the music is on.
- [ ] Maybe the pixel font in the panels (idea from Alp, 2026-11-21: pixel art for all indicators).

### Screens and devices

- [ ] Check the battery use on a real phone or tablet.
- [ ] iPad: "Add to Home Screen" in Safari opens it full screen. iPadOS cannot use a web page as the wallpaper or as a widget.
- [ ] PC: install it as an app from Chrome or Edge, in a small window with no browser bars. Keep it on top with PowerToys "Always On Top", or use it as the wallpaper with Lively Wallpaper (a free Windows app that shows a web page as the wallpaper).
- [ ] A small screen-only device: a Raspberry Pi with a small screen, or an old phone, that opens the clock full screen when it starts (kiosk mode).

### Learning

- [ ] A code walk-through of the whole project with Alp, one part at a time (Alp, 2026-12-11: "we will do a walkthru like after to the entire project at one point"). Start with the globe: Alp finds it the hardest part.

## Decisions

Newest first in each group. Alp's words in quotes.

### Project

- 2026-12-02: **no license, on purpose.** People can read the code, but not reuse it. All rights stay with Alp, which is the default when a repo has no license. The same choice for all of Alp's portfolio repos (`context/roadmap.md` in `claude-config`).
- 2026-12-09: **the name Cellverse** (Alp: "it's decided to be cell world from now on"; first idea 2026-12-07: "a pixel world, even a pixel universe"). Why: every pixel and every character is one cell of the same grid, so the name fits both looks, and cells also hint at life. Web searches on 2026-12-07 found no app or game with that name. Not "Pixel-verse": PixVerse is a big AI video app. Gridverse, Tileverse, Charverse, Monoverse and Dotverse are taken or crowded. The repo and the page were renamed from Pixel Window (entry 40).
- 2026-11-25: the page stays in English only (Alp). More languages would be a lot of work for little gain. The time and the units still follow the visitor (Later).
- 2026-11-24: a search does not go into the address (Alp), so a reload goes back to the own place. A `?city=` link still opens a city.

### Stack and speed

- 2026-12-10: the scene redraws 30 times a second when it is still, and 60 while the camera moves or the day runs faster than real time, so a slide and the fast sky stay smooth (30 on a slow device). Why: at 30 a walker already moves only every second frame, so 60 all the time costs power and shows nothing (Alp: "yes do the 30 and 60 thing"; `frame-rate.js`).
- 2026-12-07: a game stays in plain JavaScript and canvas until the game is defined. Why: a 320 x 180 pixel world is light for a browser, a game engine means a full rewrite in a new language, and JavaScript fits the full-stack job goal. Look again if the game needs heavy physics or 3D: then Phaser (MIT, JavaScript, web) or Godot (MIT, exports to the web).
- 2026-11-18 and 2026-11-24: plain HTML, CSS and JavaScript with a canvas. When the files got long, the fix was to split them by topic, not a new stack. Vite (MIT): a dev server and `import`/`export` between the files, in place of 40 script tags in a fixed order. No React: it does not help with drawing on a canvas. The cost: the page no longer opens as a file.
- 2x detail, not 3x: at 3x the leaf dabs get too small and the trees look smooth, not painted. To try again, change `PIXELS_PER_STEP` and make the leaf dabs bigger.
- If pixel art stops working for the look, the fallback is a painted style at screen size (no pixels).

### Display modes and the panel

From the build of 2026-12-09 on (entries 41, 42 and 53; Alp: "I love it. We can even add more", "the Demo button should be a little bit cleaner").

- 2026-12-11: Dots and Braille both stay (Alp: "idk which one to get rid of so imma keep both").
- 2026-12-11: the cell sizes are 1, 2 and 3 (a bigger cell shows too little of the scene), and Blocks and Dense are gone (Alp's yes). Classic is now ASCII. The character modes use one fixed brightness scale and pick each character by its measured ink, so they do not flicker. The light rule: every cell gives off the same light as the scene (the paper behind a character, and the face of a mosaic tile, get the rest of the light).
- 2026-12-10: the Mode tab and its first row both stay "Mode" (Alp: "keep mode"). Not "Style".
- 2026-12-10: the panel ids follow the file names: `#panel` and `panel-*`, `tab-mode`, `mode-rows` (Alp's yes). The storage keys `pixel-window-*` and `digital-clock-*` stay: a rename must move the saved values, or settings reset. `tools/resize-chrome-max-detail.ps1` stays next to the `/resize-chrome` skill: it works without a chat. The panel text stays 16 px (`1rem`).
- A Mode row, not an on and off switch (Alp: "dot isn't ASCII"). Pixel at cell 1 converts nothing, so the scene is as fast as before. A bigger cell in Pixel mode gives a coarser pixel mosaic (Alp: yes).
- Mosaic (Alp: "looks like actual mosaic tiles like in churches"): stone tiles with grout and a small color shift per tile that stays the same from frame to frame, so nothing flickers.
- Each character is a bitmap made once per mode and size, and all cells go into one `ImageData`. Why: the speed test showed it costs about the same at every cell size. Dots and braille are drawn as shapes, so they are sharp at every size and need no font.
- One cell size for all modes (Alp: "it should keep whichever cell size I choose even if I change the mode"). No color styles (Alp, 2026-12-11): the light rule replaced Color and Tinted, and Green and Mono went with them.
- 2026-12-11: **the tabs follow the view**: Globe (G), Scene (S), Mode (M), and i (I) alone at the right end. Globe and Scene also switch the view. The Scene tab has the seasons, Now, the times of day, the hour slider, Speed, Tour and Sky; the Globe tab only Now, the times of day, the slider and Speed, because the seasons, the tour, the sky and Edit do nothing visible there. All tabs have the same height. Why: a row that does nothing in the view on screen confused Alp ("on the tabs i select globe i still have tour in there?", "im on the globe i want it to turn with time i gotta move the tab"), and a sceptic review agreed. The seasons come back to the globe when they show something there, like snow and green from the climate grid (Alp: "we can bring the seasons back to globe when it does something later"). The "Day" speed row is named Speed, and the Keys switch is in the i tab. Why letters: `[` and `]` need AltGr on Alp's Norwegian keyboard.
- 2026-12-11: a first visit (no saved place, nothing after `?`) opens on the globe, turned to the visitor's time zone. The location is asked only after a click on "Use my location"; a returning visitor goes straight to the last place.
- 2026-12-11: no type checks for now (Alp: "doesnt eslint do enough"). ESLint runs locally and in CI. Look again if a bug comes that a type check would catch.
- 2026-12-10: the rotate hint stays floating (Alp: in the page flow it pushes the clock down).

### Seasons and climate

- 2026-11-25: a place shows only the seasons it really has (Alp: "some places don't get winter, or summer"). The Sahara has no snowy winter, not in the tour and not in the panel. Alp chose new joins over a tour that goes back and forth.
- 2026-11-25: **snow makes winter** (Alp: "if snow is falling from the air, I think it's unfair to not show snow"). A month with 1 snow day or more on average is winter, for every place. Snow adds winter months, never takes them away. Data: [the climate study](docs/climate-study.md).
- 2026-12-11: **the climate is built once offline** (Alp: "do the offline grid in the plan, keep 10 years & Open-Meteo as backup"; "its just not rly smart to do 200+ requests at once"). ERA5 monthly means 2010 to 2019 in `public/climate/` (`tools/climate/`, 8.5 MB): temperature and snow days follow the height of the place. Open-Meteo gives only today's weather, and the climate where a block has no tile. Why: each new place cost about 261 calls, and the test runs used up the quota. Vancouver gets winter November to March, not December to February: accepted (the climate study).
- 2026-11-25: the climate comes from ERA5, with the place at 2 decimals (Alp: "I want it all of the world to be accurate"). Why: of 4 sources checked against the station normals of 22 cities, ERA5 was the closest ([the climate study](docs/climate-study.md)).
- 2026-11-25: **buttons stay seasons** (Alp: "summer 1 summer 2 breaks the whole like that buttons are for seasons", "summer 1 summer 2 didn't sound good"). One Summer button, with dots for its scenes, and more summer scenes in the world as other parts of the place.
- 2026-11-25: the mild winter park has frost in place of snow patches, and no house (Alp).

### Land and places

- 2026-12-10: a searched place shows no lake or river until OpenStreetMap answers, so Ås does not show a lake first. A lake town shows fields on its first visit until the answer comes. Alp: keep it.
- 2026-11-25: **every place looks like itself.** One rule picks the style: the city, then the country, then the region, then a general style (`pickPlaceStyle`). Religious buildings come only as landmarks (Alp), so a city is not full of them.
- 2026-11-25: the land facts are built offline from free public maps, with no outside service and no login. Alp chose to skip the NASA MODIS land cover, because it needs a login: desert, steppe, savanna and tundra come from the climate (Köppen rules) instead.

### Art

- Keep what Alp liked (feedback of 2026-11-24 and 2026-11-25): the snow that settles, the cloud shadows, the little animals and the people, the shooting stars, the sizes, the aurora belt, the far birds, the fireflies, the umbrellas, the landmarks and the building styles. Also the panel that fades out after a few seconds with no input (Alp, 2026-12-11: "its a nice add i like it").
- 2026-12-06: Wild n Chill gives style lessons, not art: our own drawings in code, because the repo is public.
- 2026-11-18: cut-outs of paintings in the scene were tried. They clashed with the drawn pixel scene, so everything is drawn in code.
- Inspiration: the beach at the end of Katana Zero (the mood for the summer scene), and tree drawings by an artist on Instagram (the stroke style for trees, pines, palms, clouds and grass; the scene no longer looks like their work). Own art, not copies.
- The reference pictures are not in the repo or its git history, because they are someone else's art. `.gitignore` keeps `inspo/` out of git, so it is only on the PC where it was saved (the desktop or the laptop, from 2026-12-07). In it, one folder per source: `plant-drawings/` (241 tree and plant pictures from the Instagram artist, also in a chat on claude.ai), `reels/` (the ccucarol reel for Cellverse, with sound), and `wild-n-chill/` (10 Steam screenshots and 2 trailers with sound; links in `sources.txt` and `trailers.txt`).
