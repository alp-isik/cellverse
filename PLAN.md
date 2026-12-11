# Plan

Open work and decisions. `[ ]` is open, `[x]` is done but not yet in the [devlog](devlog/README.md). Done work moves to the devlog. What the app does: the [README](README.md). The rules for the look and how to test: [CLAUDE.md](CLAUDE.md).

Reference: [the review of 2026-12-10](docs/review-2026-12-10.md), [the size table](docs/sizes.md), [the climate study](docs/climate-study.md), [the landmark list](docs/places.md), [how the code works](docs/code-notes.md).

Last update: 2026-12-11.

## Now

In this order. Each item with "plan first" needs a plan and Alp's yes before the build.

- First: review the `afk` branch before new work here. Its report is in `HANDOFF.md` on that branch.
- [ ] **The dark foreground frame** (Alp's pick, 2026-12-07), the first lesson of "A look like Wild n Chill" (Later). Plan first. The idea: a new file draws near-black plants: reeds and grass at the bottom corners, and branches that hang in at the top corners. The plants change with the season (summer reeds, spring leaves, autumn leaves and bare twigs, winter branches with snow). The color comes from the season's darkest color, darker at night (`tintColors`), with a thin warm edge light at dawn and dusk. It stays out of the middle, so it covers no people and not the clock. Check an upright screen too. Version 1 is fixed to the screen and drawn once with `drawCached`. Draw it in `putWorldOnScreen` in `main.js`, after `drawWeatherInFront` and before `showLook`, so the display modes convert it too. Open: always on or a switch, and in the edit mode? Later it can move a bit faster than the camera for more depth. Check: new "before" screenshots first, then "after" and one crop, and `npm run speed` before and after. `inspo/wild-n-chill/` is not in git.
- [x] **The Globe view, the first planet step** (Alp, 2026-12-11: "can we build the planet", and yes to Now). Built in the afk run of 2026-12-11: the G key and the View row, drag to turn. Next for the globe: a longer city lights list from Natural Earth, desert and snow colors from the climate grid.
- [ ] **The weather of the shown date** (Alp, 2026-12-10: "does it actually ever snow in summer, no?"). Plan first. Two parts:
  - The Sky row offers only the weather that really happens at the shown time at that place (no snow in summer). The data is there: `monthSnowDays` has a value per month, but `isWeatherPossibleWith` (`place/climate.js`) adds up the whole year, so snow is allowed in every month.
  - The real weather follows the shown date: past data for a past day, the forecast or the climate for later. Now it is always today's weather, also after a jump to July or to yesterday.
  - Open: by month or by season, and what happens when it really snows in a summer month.
- [ ] **An offline climate grid** (Alp, 2026-12-10: "do the offline grid in the plan, keep 10 years & Open-Meteo as backup"). Each new place asks Open-Meteo for 10 years of daily data, about 261 calls, so one visitor gets about 2 new places a minute and 19 an hour before a 429 (the climate study). Build the monthly temperature, snow days and rain once from ERA5 (Copernicus Climate Data Store, free account, CC BY 4.0) into tiles like the land grid, about 28 km cells, with a height correction from the land grid (about 0.65 °C per 100 m). Open-Meteo stays as the backup for a place with no tile. Until then, the 10 years stay. First: Alp makes the free Copernicus (CDS) account (2026-12-11 the sign-up was refused as a bot: try again with the name in plain letters (Alp Isik) and no VPN, then accept the ERA5 licence and save the API key in `.env`). Decided 2026-12-11: build it. Open-Meteo then gives only the weather of today, 1 call per refresh. Why ERA5: [the climate study](docs/climate-study.md).
- [ ] **Speed pass** (Alp, 2026-12-10: "60 is base goal, our aim is higher", "if it can't be done I want proof why"). When the page asks for 60 frames a second (a moving camera, a fast day), it must get them, also on the slow laptop, and the aim for motion is the screen's refresh rate. A still scene draws 30 (Decisions). Also make the download small. Measure first (`npm run speed`, Lighthouse, the Performance panel of Chrome DevTools), fix the biggest cost, then measure again. A limit needs proof (a measurement or the docs).
  - All caches redraw at each color change (fast day speeds, dawn and dusk), which gives 70 to 90 ms hitches on a slow laptop. Check `chrome://gpu` on the laptop: without the graphics card, the scale-up to the screen is slow.
  - Measured 2026-12-11 (`npm run speed -- --slow`, the processor 4 times slower): at the real speed the colors change once a minute through dawn and dusk, and about 85 caches draw again (91 ms in autumn, 142 ms in winter). At a fast day that happens in every frame, so 60 frames a second cannot come at dusk while each color change draws the caches again. The still joins now cache their faded sides (24 to 17 ms). The summer joins stay at 26 ms: the tide moves their edge in every frame.
- [ ] **The world follows the clock both ways** (Alp, 2026-12-10: "the npcs should also go back and forth too like the whole world should move back too"). Plan first. It is the base for the planet time travel. Its gaps:
  - The world clock (`getWorldSeconds`) runs only forward. It should follow the page time back too (the slider, a rewind, the planet time travel), with the same speed cap, so the people, boats, clouds and leaves go back.
  - The settled snow (`snowStartTime` in `weather/snow.js`) is a running counter. Work it out from how long it has snowed up to the shown time, so a rewind melts it back and a jump to another day starts fresh.
  - The weather of the shown date: see that item above.
  - Already right: the people per hour, frost, fireflies and night lights follow the page time. Lightning, shooting stars, boats, clouds and leaves run on the world clock: they go back once the first gap is done.
- [x] **Cloud shadows:** a tree, a flat part (path, towels, tufts), a person or the dog that stands inside a shadow is shaded now (afk run of 2026-12-11). Left: the 2 trees in each join and the small animals (hare, fox, squirrel) are not models, so they are not shaded yet. The shade is laid over each model after the whole scene, so a part drawn later in front of it (the hare in front of the cabin, a tree in front of a tree) gets its shade too: shade each model in its draw order instead.
- [x] **The sky changes with the slide** (Alp, 2026-11-25: "it should transition to it like how the bottom part does"). Done in the afk run of 2026-12-11: the northern lights fade with winter's share of the view, and the kind of birds follows the scene closest to the camera, in a slide and in the tour. The sky colors still follow the date, which jumps at the click, like the tint of the ground: a date that travels over the slide is part of "The world follows the clock both ways".
- [x] **Houses that cut trees in the scenes** (Alp, 2026-12-10: "sometimes a house cuts the tree halfway", "literally a 2D or even a 2.5D simulation of a world"). Fixed for the far fields (entry 50). Check the houses and trees of the scenes themselves: the cabin, the mild winter park. Checked in the afk run of 2026-12-11: the cabin is the only building model in a scene, and its box overlaps no tree in any scene; the mild winter park has no house. The skyline stands in front of the far forest by design. If a house still cuts a tree, a screenshot of where would help.
- [ ] **Alp checks the look:** the panel text at 16 px on the laptop, the puddles (entry 45), the colors of the clothes (entry 44), and the winter trees: closer branch tiers, a dark core that ends at the lowest branches, snow caps on the outer branch ends, no snow gap on top of the trunk (entries 29 and 30). Do they need more?
- [ ] **Alp's call: arrow keys that move through every button, with Enter to press** (Alp: "not sure"). Now the arrows act in the open tab. The review's pick: keep that, and use Tab plus arrows inside a group (the web pattern) instead of a TV-remote mode.
- [ ] **The PC that is not MWAI-GAME-COMP, after its first sync since the rename** (done on MWAI-GAME-COMP): the sync clones `2-portfolio/cellverse` and moves the old `2-portfolio/pixel-window` to `~/github-trash` (kept 30 days). Git ignores `inspo/` and `tools/land/data/`, so if the old folder had them, move them from the trash into `cellverse/`. Then remove this item.

## Next

The big steps first, because the work after them builds on them (Alp, 2026-11-25).

### 1. The land fits the place

Alp, 2026-11-25: "a big step". Done: the land facts, the mountains, and the water of the place in every season (sea, lake, river or fields). It changes the whole world, so it comes before more buildings and landmarks: where a landmark stands depends on the land.

- [ ] **Real roads and bridges** (Alp, 2026-11-25: "the background and the front should connect from time to time", "as close to the real thing as possible"). Roads between the fields with small houses along them, and where a road crosses the river or the lake, a bridge that joins the land in front to the land behind. From OpenStreetMap (free, ODbL, credited in the i panel), asked like the water near the place (`place/osm-water.js`), or built offline like the land facts. Google Maps does not allow its map data to be copied.
- [ ] **A tractor on the farm road** (Alp, 2026-11-25), driving slowly, in the seasons when farmers work: spring, summer and autumn. It moves, so it is drawn in every frame, after the cached land.
- [ ] **A fjord or an open coast:** the sea version now always shows a bay with a far shore. The sea cells around the place could tell an open coast (like Lisbon), which then shows the open sea in every season, like the beach.
- [ ] **Every kind of landscape** (Alp, 2026-11-25: "we probably should make every kind of landscape for different places, we would need them eventually"). A scene for each kind of land: a sea coast (the beach, cliffs, the harbour), a lake (the scenes now), a river, fields and farms, a forest with no water, mountains and a valley, a desert, a savanna, a steppe and the tundra. Each one in the seasons the place has. Desert, steppe, savanna and tundra come from the climate (Köppen rules), not from land cover data (see Decisions).
  - [ ] A dry tropical scene (a savanna or a desert coast) for a hot place with a long dry season, like Niamey or Darwin, in place of the rainforest.
  - [ ] A summer-only place with no water near still gets the bay and the harbour. Pick the more summer scenes by the water of the place too.
  - [ ] Later maybe a 4th scene for a place with 3 seasons, like Istanbul.
  - [ ] Later: a wet season and a dry season for the tropics.
- [ ] **Far mountains from a wider view:** the relief now looks about 9 km around the place, so Denver (140 m) gets low hills, but the Rockies stand 30 km away. Idea: a sixth layer with the highest land within about 50 km.
- [ ] **Low hills in a snowy winter:** now they are bare grey rock, because they stay under the snow line. Real low hills there are white with dark forest.
- [ ] **Check the Overpass box question live:** the public Overpass servers were full on 2026-11-25 (502, and 35 s per answer before that). The circle question (`around`) answered right; the box question that replaced it, because it is cheaper for the server, has no live check yet. On 2026-12-11 overpass-api.de answered that this network is banned for good, and the mirror's database was down (an error page): run the check from another network, or after a choice on the ban (afk report).
- [ ] **Check the climate on the real page** with a few searched cities (the screenshot tool has no network). On 2026-12-11 the Open-Meteo archive answered 429 ("Daily API request limit exceeded"): the UI tests had used up its quota (they now block it). Try again another day, with few cities: each one costs about 261 of the 5,000 calls an hour.

### 2. Every place looks like itself

The rule is in `CLAUDE.md`. The landmark list, with what is done: [docs/places.md](docs/places.md).

- [ ] **Every known place has a few houses at least** (Alp, 2026-11-25). A place that the geocoding API knows has people, so it gets a few tiny houses, like the ones by the lighthouse and the pier. More people, more houses: a village gets a small group, a town gets more, and a city over 100 000 gets the skyline. The houses use the style of the place (`pickPlaceStyle`), for example a few wooden houses on the far shore in Norway. Only a place with no name (only the coordinates) keeps the plain nature look. For a place under 100 000 people, the little houses stand on the far shore and in front too, for a village feel. Not in the mild winter park, which has no house.
- [ ] **A view for each size of place** (Alp, 2026-12-04: "Tromsø being a 80k city but it needs a small city view", "the farm view should be like under 10k people"). Now there are 2 sizes: the farms and little houses under 100 000, and the skyline over it (`isBigCity`). Add a small city view between them: a low town, and no skyscrapers in the background. Proposal: farms under about 10 000, the small city from 10 000 to 100 000, the skyline over 100 000. Pick the numbers with Alp. Open: a big city with no tall buildings (Bergen, about 290 000) may need the small city view too. Also: a touristy place gets a landmark even when it is small, like Göreme (add them to [docs/places.md](docs/places.md)).
- [ ] **A big city has a city in front too, not farms** (Alp, 2026-11-30: "Beijing has a farm in the front and the background is a big city"). Plan it with Alp before the build (Alp's yes, 2026-12-10). A city over 100 000 people (`isBigCity`) with no water near shows the skyline behind fields with farms (`drawFarFields` and `drawFarms` in `drawing/far-fields.js`, the buildings in `places/farms.js`). Draw a city part there instead: streets, rows of houses and low blocks in the style of the place (`pickPlaceStyle`), city trees and a park, bigger toward the front, with windows that glow at night and snow on the roofs in winter. No hedges, straw bales, barns or silos. In every season and in the joins. A small place keeps its fields and farms.
- [ ] **A landmark for every capital** (Alp, 2026-11-25: one landmark for most places, a few for the most famous, not too many). First the capitals of Europe, then the rest. The capital comes from the feature code (a new check for PPLC: the old `isCapital` was unused and removed). Also the easter eggs in [docs/places.md](docs/places.md), like a mirage in the Sahara (it needs the desert scene, Next 1).
- [ ] **Landmarks for the best-known places**, also when they are not capitals: Bergen (Bryggen) and the most visited cities.
- [ ] **Landmarks where they really stand** (Alp, 2026-11-25). Now the landmarks of a place stand side by side from one spot. Put each one where it is on the real map, seen from one view: apart, some further back or on a hill. Example: Atakule stands on the Çankaya hill, south of Anıtkabir, not next to it. Check the real map for each place before drawing it.
- [ ] **Famous bridges** (Alp, 2026-11-25). A bridge spans the water, so it can cross the lake or the sea in the scene, with the water and the reflection under it. First: the Golden Gate Bridge in San Francisco (red, with 2 tall towers and long cables), and the 3 bridges over the Bosphorus in Istanbul (the 15 July Martyrs Bridge, the Fatih Sultan Mehmet Bridge and the Yavuz Sultan Selim Bridge), with lights on the cables at night. Then more: Tower Bridge in London, the Sydney Harbour Bridge next to the Opera House, and the Brooklyn Bridge in New York. Check how it looks in each season: over the ice in winter and over the open sea in summer.
- [ ] **A landmark can be more than one building:** a row of houses (Bergen), things in the sky (balloons) or on the water (the ferry). Let a landmark have parts that move, drawn in each frame, and parts that stay still, cached. The ferry and the balloons are built by hand now: do this when a 3rd case comes.
- [ ] **The tour shows other parts of the town** (Alp, 2026-11-25: "we see like opera house 2 times"). Each scene of the ring shows another slice of the skyline and other landmarks of the city, so the tour does not repeat itself.
- [ ] **Overhead wires in Japan** (Alp, 2026-11-25): utility poles with many power lines along the streets, a well-known look of Tokyo and other Japanese cities. Part of the Japan style (`places/building-styles.js`).
- [ ] **Windows that light up and go dark one by one at night.** Now each window is on or off all night, because the buildings are cached.
- [x] **More blossom trees by place:** pink cherry in Korea and Washington DC, apple blossom in Hardanger, white plum blossom in China and Korea. Done in the afk run of 2026-12-11; Korea got the cherry (one look per place).

### 3. More steps

- [ ] **ESLint, then type checks** (Alp, 2026-12-11: "sure im willing to get them both"). The code stays plain JavaScript with Vite. First ESLint, the same as in pull-the-lever and the ChoreLog frontend, with the recommended rules (a used name with no import, unused code), `npm run lint`, and a run in CI. Why: on 2026-12-10 a cleanup tool lost 5 imports, and only the screenshots caught it. Then `// @ts-check` with `tsc --noEmit` (TypeScript's checker) in CI, and JSDoc types file by file. ESLint is in (afk run of 2026-12-11: `npm run lint`, in CI, `eslint.config.mjs`); the type checks are next.
- [ ] **People that are less copy-paste.** Each person has their own walk (`WALKS` in `people.js`), and the older couple stops now and then, only at a bench (entries 47 and 49). Next: many different people, like NPCs in a game, each going about the world (Alp, 2026-12-10: "I want different people like NPCs going around, not only 1 couple"). Today each scene draws its own copy of the same 8 people.
  - [ ] More or fewer people by the place (Alp, 2026-12-10): a big city gets a busy path, a village or farm a quiet one. Tie it to the size of the place (`isBigCity`, the population) and to the season and weather.
  - [ ] People as models in the edit mode, more looks, and people that fit the searched city, for example in local folk dress. Use our own characters: famous people and film characters are risky, because their name and look are often protected.
- [ ] **The same quality for every part** (Alp, 2026-11-25: "I want this quality for everything"). The landmarks and the buildings set the bar: fine pixels, their own real colors, light from the left, and the details that make a thing easy to know. Bring the older parts up to it, one at a time, with screenshots before and after: the trees, the mountains, the water, the cabin, the lighthouse, the people and the animals.
- [ ] **More kinds of weather, where they really happen** (Alp, 2026-11-25). Hail is done (afk run of 2026-12-11). Maybe also sleet (rain and snow together) and freezing rain, and a sandstorm in deserts. Each one only where it happens.

## Later

### Planet and space

- [ ] **Planet and space** (Alp: "basically a space simulation like that video", the reel in `inspo/reels/`; "click locations with their names to get closer to it, like how Google Earth does it"; 2026-12-09: "it actually being a full planet simulation, we will turn it into that too"). The idea: zoom out from the scene to the whole Earth, then the solar system, the galaxy and black holes, all in pixel art. Later maybe a timelapse of the universe. Take the mood of the reel, not its art. Review of 2026-12-09, measured with a prototype (not kept):
  - Canvas 2D is enough: a turning globe at 640 x 360 takes under 2 ms a frame with a lookup table per view (a spin only adds to the longitude). No WebGL.
  - Map: a new tool builds one 1440 x 720 world map (0.25 degree, about 164 KB) from `public/land/`. Use the sea layer and only big lakes, else Scandinavia gets speckled.
  - First step: a Globe view (G key and a button in the World tab): the real land, the day and night line, orange lights on the night side, a dot for the shown place, the clock on top, drag or arrows to turn. Not a third tab, not the start screen. City lights need data: Natural Earth populated places (public domain).
  - From the planet down to the scenes (Alp, 2026-12-10: how to move down from the planet to these views): a zoom to x16 and a cell dissolve into the scene, the same zoom as a click on a pinned card.
  - Time on the planet (Alp, 2026-12-10): the planet runs the real date and season. A season pick, for demos, does not jump: the sun runs fast until that season comes, "like time travel back n forth".
  - Later: names you can click (about 30), then `findCity`; a zoom out from the scene; close views like the reel; the Moon; the solar system (check each map license first).
  - Scope: the globe is 2 to 3 sessions, with no timebox (Alp's pick, `context/roadmap.md`).
- [ ] **The icon** (Alp: "we can do a bit more with the icon"): the Globe view is built, so this can start. Idea from the review: one pane of the window in Mosaic tiles (characters cannot be read at 16 px).
- [ ] **Turn it into a game** (Alp, 2026-12-07). Open: what the player does and what the goal is. It is a web page already, so no port is needed. The engine: see Decisions.

### Look

- [ ] **A look like Wild n Chill** (Alp, 2026-12-06: "I want the pixel window to kind of look like that"). Wild n Chill is a cozy pixel-art survival game by Wombat Brawler (the Cast n Chill studio), out in August 2027. Lessons from its Steam screenshots (2026-12-07): a near-black foreground (leaves, branches, reeds) frames the scene (first, in Now); warm light from behind (gold and orange sky) against cool blue and purple shadows; mist and haze layers make far things lighter and paler, so the scene has depth; a warm rim light on the edges of trees and roofs; small floating lights (fireflies, dust); mist on the water. Reference pictures and trailers: `inspo/wild-n-chill/`.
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
- [x] The squirrel runs up a birch (afk run of 2026-12-11).
- [ ] A plane in the colors of the local flag carrier (the country's main airline), for example SAS in Norway. Only the colors, in our own drawing, no logo. Wait until the look of the scenes is right.

### Panel and page

- [x] **The panel hides by itself** (Alp, 2026-11-25). Done in the afk run of 2026-12-11 (`ui/panel/panel-rest.js`): it fades after 5 seconds with no input. so the clock works as a widget or a wallpaper and the panel does not block it. Every visitor still sees the panel in a normal tab, to tinker. It hides when the page runs as an installed app (full screen, no browser bars), or after a few seconds with no mouse or touch, and comes back on a move or a tap. `?panel=off` and the H key stay.
- [x] **Time and units in the visitor's own style** (Alp, 2026-11-25). Done in the afk run of 2026-12-11 (`ui/visitor-format.js`); the date in the panel stays "Wed 18 Nov" for everyone. Before, the clock was 24 hours, and the weather line °C and km/h, like en-GB, for everyone. Follow the visitor's own browser language (`navigator.language`, with `Intl.DateTimeFormat` for 12 or 24 hours): a visitor from the US gets 3:45 PM, °F and mph, and a visitor from Norway gets 15:45, °C and km/h. It follows the visitor, not the searched city. Maybe a small switch in the panel later. Check that 12-hour time with AM and PM fits the pixel clock.
- [ ] **Pinned clocks** (Alp, 2026-12-10: "the user might want to see where one of their friend in tokyos time and the other one in washington dc time"). Pin a few more places, each as a small horizontal card with the place name and its real time, for example Tokyo and Washington DC. Alp's idea (2026-12-10): the cards sit on the right, the visitor can drag them, and each card has a small copy of our scene for that place as its background. Plan first:
  - Each card is our same simulation, only small (Alp, 2026-12-10: "it would be our simulation rn, just small"; "it would have their own season and like stuff living there"): the season, sky, weather and life of that place. Only the real time on a card: no demo speeds, no slider, no tour ("we dont have time for super crazy shit").
  - The cost: the scene now draws one place at a time (one place, season, weather and sky). A card needs a scene draw that takes the place as input. Real time only keeps it cheap: a card can redraw at a low frame rate (about 10 a second), and its still parts use `drawCached`.
  - Each card needs the climate and weather of its place: the offline climate grid (Now) keeps this from hitting the Open-Meteo limit.
  - Open: how a visitor adds and removes a pin (the city search?), how many fit, and where the cards go on a phone.
  - With the planet (Alp, 2026-12-10: "looking at the world from outer space too we can still have those pinned stuff on the side and zoom into there"): the cards stay on the side in the planet view too, and a click on a card zooms down to that place, the same zoom as a click on a name on the globe. So build the zoom once for both.
- [ ] Maybe the pixel font in the panels (idea from Alp, 2026-11-21: pixel art for all indicators).
- [ ] **Keyboard moves in the edit mode** (an idea from a review).
- [ ] A paint tool in the edit mode: draw on the scene one grid step at a time, so the drawing is pixel art too.

### Screens and devices

- [ ] Check the battery use on a real phone or tablet.
- [ ] iPad: "Add to Home Screen" in Safari opens it full screen. iPadOS cannot use a web page as the wallpaper or as a widget.
- [ ] PC: install it as an app from Chrome or Edge, in a small window with no browser bars. Keep it on top with PowerToys "Always On Top", or use it as the wallpaper with Lively Wallpaper (a free Windows app that shows a web page as the wallpaper).
- [ ] A small screen-only device: a Raspberry Pi with a small screen, or an old phone, that opens the clock full screen when it starts (kiosk mode).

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
- The panel has World and Mode tabs, with keys W and M, and the arrows work in the open tab. Why: `[` and `]` need AltGr on Alp's Norwegian keyboard.
- 2026-12-10: the rotate hint stays floating (Alp: in the page flow it pushes the clock down).

### Seasons and climate

- 2026-11-25: a place shows only the seasons it really has (Alp: "some places don't get winter, or summer"). The Sahara has no snowy winter, not in the tour and not in the panel. Alp chose new joins over a tour that goes back and forth.
- 2026-11-25: **snow makes winter** (Alp: "if snow is falling from the air, I think it's unfair to not show snow"). A month with 1 snow day or more on average is winter, for every place. Snow adds winter months, never takes them away. Data: [the climate study](docs/climate-study.md).
- 2026-11-25: the climate comes from ERA5, with the place at 2 decimals (Alp: "I want it all of the world to be accurate"). Why: of 4 sources checked against the station normals of 22 cities, ERA5 was the closest ([the climate study](docs/climate-study.md)).
- 2026-11-25: **buttons stay seasons** (Alp: "summer 1 summer 2 breaks the whole like that buttons are for seasons", "summer 1 summer 2 didn't sound good"). One Summer button, with dots for its scenes, and more summer scenes in the world as other parts of the place.
- 2026-11-25: the mild winter park has frost in place of snow patches, and no house (Alp).

### Land and places

- 2026-12-10: a searched place shows no lake or river until OpenStreetMap answers, so Ås does not show a lake first. A lake town shows fields on its first visit until the answer comes. Alp: keep it.
- 2026-11-25: **every place looks like itself.** One rule picks the style: the city, then the country, then the region, then a general style (`pickPlaceStyle`). Religious buildings come only as landmarks (Alp), so a city is not full of them.
- 2026-11-25: the land facts are built offline from free public maps, with no outside service and no login. Alp chose to skip the NASA MODIS land cover, because it needs a login: desert, steppe, savanna and tundra come from the climate (Köppen rules) instead.

### Art

- Keep what Alp liked (feedback of 2026-11-24 and 2026-11-25): the snow that settles, the cloud shadows, the little animals and the people, the shooting stars, the sizes, the aurora belt, the far birds, the fireflies, the umbrellas, the landmarks and the building styles.
- 2026-12-06: Wild n Chill gives style lessons, not art: our own drawings in code, because the repo is public.
- 2026-11-18: cut-outs of paintings in the scene were tried. They clashed with the drawn pixel scene, so everything is drawn in code.
- Inspiration: the beach at the end of Katana Zero (the mood for the summer scene), and tree drawings by an artist on Instagram (the stroke style for trees, pines, palms, clouds and grass; the scene no longer looks like their work). Own art, not copies.
- The reference pictures are not in the repo or its git history, because they are someone else's art. `.gitignore` keeps `inspo/` out of git, so it is only on the PC where it was saved (the desktop or the laptop, from 2026-12-07). In it, one folder per source: `plant-drawings/` (241 tree and plant pictures from the Instagram artist, also in a chat on claude.ai), `reels/` (the ccucarol reel for Cellverse, with sound), and `wild-n-chill/` (10 Steam screenshots and 2 trailers with sound; links in `sources.txt` and `trailers.txt`).
