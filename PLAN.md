# Plan

Open work and decisions. Done work moves to the [devlog](devlog/README.md). What the app does: the [README](README.md). The rules for the look and how to test: [CLAUDE.md](CLAUDE.md).

Reference: [the size table](docs/sizes.md), [the climate study](docs/climate-study.md), [the frame study](docs/frame-study.md), [the landmark list](docs/places.md), [the scene list](docs/scenes.md), [how the code works](docs/code-notes.md), [every feature in detail](docs/features.md).

Last update: 2026-12-22.

## Now

In this order. Each item with "plan first" needs a plan before the build.

- [ ] **The painted landscapes**, on the branch `painted`. It goes to `main`, and live, when all 11 scenes that the page shows now are painted, so the tour never mixes two looks. [How a view is made](docs/painted-views.md).
  - [ ] **What is missing before `painted` can go to `main`.** The real rules were walked over 326 cities on all continents, in each season they have (2026-12-22). In 282 of them the whole tour is painted, and in 44 it is not. The network was off: lakes and rivers come from the land files, not from OpenStreetMap.
    1. **The green bay is the only drawn scene left, and all 44 have it.** Their other scenes are painted, so their tour mixes 2 looks. The reason is always the same: it is summer there all year, with no rainforest and no savanna inland, and the bay is their second summer scene (`MORE_SUMMER_SCENES` in `world/season.js`). The smallest way out: these places do without the bay. The better one: paint it.
       - By the sea, 27: Yangon, Manila, Port Moresby, Mumbai, Chennai, Accra, Mogadishu, Mombasa, Dar es Salaam, Zanzibar, Luanda, Port Louis, Miami, Honolulu, Cancún, Panama City, Havana, Kingston, Santo Domingo, San Juan, Bridgetown, Cartagena, Fortaleza, Recife, Rio de Janeiro, Darwin, Cairns.
       - Inland, 17: Bangkok, Chiang Mai, Ho Chi Minh City, Phnom Penh, Siem Reap, Vientiane, Mandalay, Bengaluru, Hyderabad, Mérida, San Salvador, Tegucigalpa, Managua, Caracas, Santa Cruz, Brasília, Cuiabá.
       - A small town has it too: with 3,000 people in every one of the 326 places, 37 show the bay.
    2. **The same 17 inland cities show the harbour with its big sea ship**, some of them over 1,000 km from the sea. The rule asks only for a big city.
    3. **Painted, but not true: the lake park with its spruces in 58 warm cities** (no month under 10 °C), like Hanoi, Delhi, Dhaka, Kolkata, Taipei, Hong Kong, Mexico City, Addis Ababa, São Paulo, Buenos Aires, Houston, Sydney or Antofagasta. No look is mixed, but no spruce grows there. It needs a warm park or a plain with fields.
    4. **A desert city by the sea shows only the oasis**: 9 of them, like Lima, Doha, Jeddah, Muscat and Karachi.
    5. **Without a graphics card**, the summer by the sea, the dry hills, the rainforest, the desert and the harbour are drawn, and the lake park is painted. Say yes to that mix, or show only drawn scenes there.
    6. New GIFs for the README, and a look at the page on a real phone.
    7. **The first load on a phone.** Measured on a slow line (1.6 Mbit/s, 150 ms) with a slow processor: the first picture of a place comes after 12 to 19 seconds, and only the sky shows until then. The page itself is 280 kB of code and 110 kB of land and climate. The art of a view is 1.2 MB (the valley) to 2.6 MB (the dry hills), and 230 kB more with the people. Ideas, from cheap to dear: the coarse art first (a quarter of the painting, but the same sprites) and the fine one after it. Smaller sprites: they are 0.3 to 1.1 MB, without loss. The last picture stays in place of the empty sky.
    8. **The first start of a view on Windows** takes 1 to 5 seconds, because the graphics driver compiles its programs, also when the art is there already. Only the sky shows. An idea: start the other views of the tour while the page has nothing to do.
  - [x] 1. The lake park: spring, summer, autumn, winter and the mild winter.
  - [x] 2 to 4. The fjord with the lighthouse, the forest with the hanging bridge, the beach with the big wave.
  - [x] 5. The harbour with the red ship.
  - [x] 6. The mountain valley with the waterfall.
  - [x] 7. The savanna, and 7b. the dry hills with their olive trees.
  - [x] 8. The rice steps, and 8b. the rainforest.
  - [x] 9. The hot desert: the oasis under the giant dune.
  - [x] 10. The steppe with the old fountain.
  - [x] 11. The high dry land: a pass with a cairn over a salt lake.
  - [x] 12. The tundra and the ice near both poles.
  - [ ] What the harbour cannot do yet: palms in a warm country, a promenade for a desert city, and the houses or the skyline of the place on the far shore.
  - [ ] What the valley cannot do yet: snow that stays on the high parts in spring, cowbells, a lake between the mountains (such a place shows the lake park), and houses in the style of the place.
  - [ ] What the savanna cannot do yet: savannas outside Africa (Brazil, India, the north of Australia have other animals and trees, so they show their old scenes), a button for the wet and the dry season (it follows the date), and houses or a market in the style of the place.
  - [ ] What the dry hills cannot do yet: other houses for Tuscany, Andalusia or California (all places show the same white village with its windmill), a mosque, a church or a landmark, a view of the sea for a place at the coast, almond trees in bloom in February, and bells on the goats.
  - [ ] What the rainforest cannot do yet: gorillas and forest elephants (they live under the crowns, not over them), a tower with a roof for the rain, the trees of each land (the kapok is right for America and Africa, on Borneo it is a planted tree), and a rainforest coast.
  - [ ] The green bay is still drawn. A warm place with no rainforest and no savanna, like Rio, Mumbai or Bangkok, still mixes it with painted views: paint it, or let the beach with its palms take its place.
  - [ ] What the oasis cannot do yet: the other deserts have the same picture. It is painted after the date palm lands from Mali to Oman, because most people who live in a hot desert live there. Date palms grow in Phoenix too, but saguaros, red rock and the red sand of Australia are missing. A desert city by the sea (Dubai, Lima) shows no sea, a town on a river (Cairo) no Nile, and houses follow no country.
  - [ ] What the steppe cannot do yet: the fountain, the houses and the far mountain are the ones of Anatolia, also in Mongolia, Ukraine and Denver. America has no cattle, no pronghorns and no cowboys, and the steppe of Patagonia shows the lake park. The Gobi shows the steppe too, because it is a plain with round tents. A bell on the sheep and the song of the lark need recordings.
  - [ ] What the high dry land cannot do yet: it is one painting for the Andes, Tibet and the oases of Inner Asia, so Kashgar and Turpan show a mountain pass and not their oasis in the sand. Colombia has the llamas of Bolivia. The high green lands of Ethiopia and Mexico (Addis Ababa, Mexico City) have other trees and animals, and keep the lake park. A city that lies in a canyon, like La Paz, stands on the plain.
  - [ ] What the tundra cannot do yet: every place in the Arctic has the wooden houses of Greenland, also Tiksi and Norilsk, and a flat coast like Utqiagvik has the same rocky headland. A town inland, like Vorkuta, lies at a lake. South Georgia has no king penguins, and a station has no name and no flag. The high ice of the South Pole is a white plain with boulders under the snow. The calls of terns and penguins need recordings.
  - [ ] What the rice steps cannot do yet: a skyline for a city in the hills (Bandung, Chiang Mai), rice on a plain (Bangkok, Dhaka: they keep their old scenes), steps with no palms for cool mountains (Sapa, Pokhara, Guilin), and temples or houses in the style of the place.
  - [ ] What the fjord, the forest and the beach cannot do yet: a stone pine or a birch on the beach, as the place has them (the drawn beach had them), other houses and plants on a steep coast in the south, a taiga with spruces, a skyline or a few houses of the place, the slow drift of the camera, lightning in the forest.
  - [ ] What the drawn lake park could do, and the painted one cannot yet: blossom in spring (cherry in Japan, bird cherry in the north), fields, farms or a river at a place with no lake, low hills on flat land, the log cabin with the Christmas tree, puddles, frost, cloud shadows, warm haze, deer, hare, fox and butterflies, clothes for rain, and coats that fit the real temperature.
  - [ ] Then the drawn lake scenes and the drawn beach go: `spring.js`, `summer-lake.js`, `summer/`, `autumn.js`, `winter/`, `mild-winter.js`, `harbour.js` and what only they use. Until then they show when the art does not load.
  - [ ] The resident: a cat with fixed spots by the hour (`life/resident.js` is ready).
  - [ ] Painted buildings and landmarks behind the forest, in place of the drawn ones.
  - [ ] More sounds: birds, ducks, frogs and gulls need recordings. The drawn scenes are quiet.
  - [ ] The North Pole and the open sea of the Arctic have no climate file. When the live service does not answer, they show a beach.
  - [ ] Pieces in the art that nobody draws: the walk of the old sailor, the running marmot and a short streak of cloud. They go when their sheets are cut again.
  - [ ] A place that the visitor leaves goes on loading its art, and the next place waits for the same slow line.

- [ ] **The frame: always on, or a switch?** Compare the before and after PNGs first. A switch would be a row in the menu, saved in the browser like the display mode. Always on: then `?frame=off`, its screenshot case and the git tag `before-frame` go.
- [ ] **The frame, version 2:** the plants move a bit faster than the camera (parallax of about 1.5 to 2 times the camera speed in a slide and the tour), and their tips sway 1 fine pixel in steps with the wind. Then the corners slide out with the camera in a join, in place of the sink.
- [ ] **The globe, step 3**. Plan first:
  - Later: a click anywhere asks for the place name, then the same zoom. The name must come from offline data or a service with room for it (as few live services as possible).
  - After the frame: land colors and mountain shading on the globe. Colors from the climate grid: tan deserts, dark green forests, white ice and snow. Shading from the heights in the world map, lit from the sun, so mountains show best near the day and night line, with snow on high peaks. No river lines: one pixel is about 42 km, and the Amazon is 2 to 10 km wide; a green strip through a desert, like the Nile, comes with the colors.
  - Later: country borders and names on the globe, from Natural Earth (public domain), built once offline. Check first that they can be read: one pixel is about 42 km, so small countries may need a closer zoom.
  - A city pick in the search starts the same flight as a click on its dot. The globe stays still while the visitor types. On a click or Enter, it turns to the city and flies into its scene. In the Scene view, the search keeps the direct switch.
  - The flight from the globe into a city is the best reason to try the clock. Keep it easy to find, and show it in the README GIF.
- [ ] **The weather of the shown date**. Plan first. Two parts:
  - The Sky row offers only the weather that really happens at the shown time at that place (no snow in summer). The data is there: `monthSnowDays` has a value per month, but `isWeatherPossibleWith` (`place/climate.js`) adds up the whole year, so snow is allowed in every month.
  - The real weather follows the shown date: past data for a past day, the forecast or the climate for later. Now it is always today's weather, also after a jump to July or to yesterday.
  - Open: by month or by season, and what happens when it really snows in a summer month.
- [ ] **Speed pass**. When the page asks for 60 frames a second (a moving camera, a fast day), it must get them, also on the slow laptop, and the aim for motion is the screen's refresh rate. A still scene draws 30 (Decisions). Also make the download small. Measure first (`npm run speed`, Lighthouse, the Performance panel of Chrome DevTools), fix the biggest cost, then measure again. A limit needs proof (a measurement or the docs).
  - All caches redraw at each color change (fast day speeds, dawn and dusk), which gives 70 to 90 ms hitches on a slow laptop. Check `chrome://gpu` on the laptop: without the graphics card, the scale-up to the screen is slow.
  - Still over 16.7 ms on the slow processor (4 times slower, no graphics card): the joins (17 to 28 ms) and the globe (26 ms). Proof: a winter frame still copies about 10 ms of canvas (the pine atlases and the land with its moonlit-snow layer); with the graphics card on, the same frame is 7 to 11 ms. Ideas: crop each cache layer to its own bounds, tint the pines per frame.
- [ ] **The world follows the clock both ways**. Plan first. It is the base for the planet time travel. Its gaps:
  - The world clock (`getWorldSeconds`) runs only forward. It should follow the page time back too (the slider, a rewind, the planet time travel), with the same speed cap, so the people, boats, clouds and leaves go back.
  - The settled snow (`snowStartTime` in `weather/snow.js`) is a running counter. Work it out from how long it has snowed up to the shown time, so a rewind melts it back and a jump to another day starts fresh.
  - The weather of the shown date: see that item above.
  - Already right: the people per hour, frost, fireflies and night lights follow the page time. Lightning, shooting stars, boats, clouds and leaves run on the world clock: they go back once the first gap is done.
- [ ] **Open from the day bar and house work** (2026-12-11): after a "no" to the location question, should "Go to my location" ask again? The slider drag is not checked in Firefox. A screen reader hears the slider time without the date, also past midnight.
- [ ] **A consistency pass over the whole UI**: one style for buttons, cards, icons and text, the same spot for the same control.
- [ ] **Check the look:** the title and the menu on a real phone, the puddles (entry 45), the colors of the clothes (entry 44), and the winter trees: closer branch tiers, a dark core that ends at the lowest branches, snow caps on the outer branch ends, no snow gap on top of the trunk (entries 29 and 30). Do they need more?
- [ ] **Open: arrow keys that move through every button, with Enter to press.** Now the arrows act in the open tab. The review's pick: keep that, and use Tab plus arrows inside a group (the web pattern) instead of a TV-remote mode.
- [ ] **Hard to follow in the code** (rebuild one when its file is open anyway):
  - 3 things are called season: `getSeason` in `world/season.js` gives a word, `getSeason` in `painted/engine/season.js` gives numbers, and `getStage` lies between them.
  - 2 functions are called `lightUp` and have other numbers: `painted/engine/colors.js` and `painted/whole/shaders/common.js`.
  - `waterAt` in `painted/whole/shaders/sea.js` and `surf.js` is long, full of numbers found by eye, and has no unit test.
  - `drawStanding` in the harbour, `drawPainted` on the beach and `drawOnSlope` in the valley do the work of `whole/standing.js` with other shadows. The fireflies of 4 views, and the birds that fly in a V in 2 views, are written again each time.
- [ ] **Open: a "Click a city" hint** on the globe at the first visit. Nothing says now that a city can be clicked. On a phone, show it before the first tap.

## Next

The big steps first, because the work after them builds on them.

### 1. The land fits the place

A big step: it changes the whole world, so it comes before more buildings and landmarks: where a landmark stands depends on the land.

- [ ] **Real roads and bridges**. Roads between the fields with small houses along them, and where a road crosses the river or the lake, a bridge that joins the land in front to the land behind. From OpenStreetMap (free, ODbL, credited in the i panel), asked like the water near the place (`place/osm-water.js`), or built offline like the land facts. Google Maps does not allow its map data to be copied.
- [ ] **A tractor on the farm road**, driving slowly, in the seasons when farmers work: spring, summer and autumn. It moves, so it is drawn in every frame, after the cached land. Decided 2026-12-11: split the cached land of the 5 field scenes and the joins in two around the road, and draw the tractor between the halves. The same split lets the city windows go dark one by one.
- [ ] **A fjord or an open coast:** the sea version now always shows a bay with a far shore. The sea cells around the place could tell an open coast (like Lisbon), which then shows the open sea in every season, like the beach.
- **Scenes: 40 / 47 done.** The list that covers every kind of place: [docs/scenes.md](docs/scenes.md). Each time a scene is ticked there, update this count.

- [ ] **Every kind of landscape**. A scene for each kind of land: a sea coast (the beach, cliffs, the harbour), a lake (the scenes now), a river, fields and farms, a forest with no water, mountains and a valley, a desert, a savanna, a steppe and the tundra. Each one in the seasons the place has. Desert, steppe, savanna and tundra come from the climate (Köppen rules), not from land cover data (see Decisions).
  - [ ] A dry tropical scene (a savanna or a desert coast) for a hot place with a long dry season, like Niamey or Darwin, in place of the rainforest.
  - [ ] A summer-only place with no water near still gets the bay and the harbour. Pick the more summer scenes by the water of the place too.
  - [ ] Later maybe a 4th scene for a place with 3 seasons, like Istanbul.
  - [ ] Later: a wet season and a dry season for the tropics.
- [ ] **Flower fields**: sunflowers first, then others, like tulips and lavender. Only where they really grow, and in the weeks they bloom. They can take the place of some fields in the farm scenes.
- [ ] **Far mountains from a wider view:** the relief now looks about 9 km around the place, so Denver (140 m) gets low hills, but the Rockies stand 30 km away. Idea: a sixth layer with the highest land within about 50 km.
- [ ] **The water facts offline.** The public Overpass API is shared and has strict limits, so the page should not depend on it. Build the water of each place once from OpenStreetMap water and coastline data into files, like the land grid (`tools/land/`) and the climate grid (`tools/climate/`): no live API, no limit, no wait. Plan first: the data source, its size, and the license credit. After it, propose an offline city search and place names: as few live services as possible.
- [ ] **Review: a database for the place data?** Now the climate and the land are ready-made map tiles in `public/` (about 23 MB), and the page loads only the ones it needs. For this data, files win: it never changes while the app runs, and the page needs no server. A database and a small API can win for the city search and the place names (many rows, searched by text), or when visitors save something, like favorite places. Decide it with the water facts, and compare 3 things: the size of the files, the speed of a search, and the cost of a server that is always on.

### 2. Every place looks like itself

The rule is in `CLAUDE.md`. The landmark list, with what is done: [docs/places.md](docs/places.md).

**Landmarks: 18 / 202 places done.** Landmarks are an ongoing part of the work: a few can be added in any session. Each time a place is ticked in `docs/places.md`, update this count (done = places with `[x]`, total = all places in that file).

- [ ] **Every known place has a few houses at least**. A place that the geocoding API knows has people, so it gets a few tiny houses, like the ones by the lighthouse and the pier. More people, more houses: a village gets a small group, a town gets more, and a city over 100 000 gets the skyline. The houses use the style of the place (`pickPlaceStyle`), for example a few wooden houses on the far shore in Norway. Only a place with no name (only the coordinates) keeps the plain nature look. For a place under 100 000 people, the little houses stand on the far shore and in front too, for a village feel. Not in the mild winter park, which has no house.
- [ ] **A view for each size of place**. Now there are 2 sizes: the farms and little houses under 100 000, and the skyline over it (`isBigCity`). Add a small city view between them: a low town, and no skyscrapers in the background. Proposal: farms under about 10 000, the small city from 10 000 to 100 000, the skyline over 100 000. The numbers are not final. Open: a big city with no tall buildings (Bergen, about 290 000) may need the small city view too. Also: a touristy place gets a landmark even when it is small, like Göreme (add them to [docs/places.md](docs/places.md)).
- [ ] **A big city has a city in front too, not farms**, like Beijing now. Plan first. A city over 100 000 people (`isBigCity`) with no water near shows the skyline behind fields with farms (`drawFarFields` and `drawFarms` in `land/far-fields.js`, the buildings in `land/farms.js`). Draw a city part there instead: streets, rows of houses and low blocks in the style of the place (`pickPlaceStyle`), city trees and a park, bigger toward the front, with windows that glow at night and snow on the roofs in winter. No hedges, straw bales, barns or silos. In every season and in the joins. A small place keeps its fields and farms.
- [ ] **A landmark for every capital** (one landmark for most places, a few for the most famous, not too many). First the capitals of Europe, then the rest. The capital comes from the feature code (a new check for PPLC: the old `isCapital` was unused and removed). Also the easter eggs in [docs/places.md](docs/places.md), like a mirage in the Sahara (it needs the desert scene, Next 1). The style to follow: the Brandenburg Gate and Hallgrímskirkja.
- [ ] **Landmarks close to scale**, not many times higher than the buildings next to them. Now each landmark is drawn to be easy to know, not to scale (Hallgrímskirkja 75 m is 52 fine pixels, Big Ben 96 m is 48). Plan first: one smart scale with the skyline buildings, so a landmark is its real height next to them, with a smallest size so it stays easy to know; add a row to `docs/sizes.md`.
- [ ] **Landmarks for the best-known places**, also when they are not capitals: Bergen (Bryggen) and the most visited cities. Bergen's building style already draws the Bryggen rows, so Bryggen waits for "A landmark can be more than one building".
- [ ] **Landmarks where they really stand**. Now the landmarks of a place stand side by side from one spot. Put each one where it is on the real map, seen from one view: apart, some further back or on a hill. Example: Atakule stands on the Çankaya hill, south of Anıtkabir, not next to it. Check the real map for each place before drawing it.
- [ ] **Famous bridges**. A bridge spans the water, so it can cross the lake or the sea in the scene, with the water and the reflection under it. First: the Golden Gate Bridge in San Francisco (red, with 2 tall towers and long cables), and the 3 bridges over the Bosphorus in Istanbul (the 15 July Martyrs Bridge, the Fatih Sultan Mehmet Bridge and the Yavuz Sultan Selim Bridge), with lights on the cables at night. Then more: Tower Bridge in London, the Sydney Harbour Bridge next to the Opera House, and the Brooklyn Bridge in New York. Check how it looks in each season: over the ice in winter and over the open sea in summer.
- [ ] **A landmark can be more than one building:** a row of houses (Bergen), things in the sky (balloons) or on the water (the ferry). Let a landmark have parts that move, drawn in each frame, and parts that stay still, cached. The ferry and the balloons are built by hand now: do this when a 3rd case comes.
- [ ] **The tour shows other parts of the town**. Each scene of the ring shows another slice of the skyline and other landmarks of the city, so the tour does not repeat itself.
- [ ] **Overhead wires in Japan**: utility poles with many power lines along the streets, a well-known look of Tokyo and other Japanese cities. Part of the Japan style (`city/building-styles.js`). Decided 2026-12-11: wait until a city has a street in front (A big city has a city in front too), and put the poles and wires there; from the far shore they are too thin to see.
- [ ] **Windows that light up and go dark one by one at night.** Now each window is on or off all night, because the buildings are cached.

### 3. More steps

- [ ] **People that are less copy-paste.** Each person has their own walk (`WALKS` in `people.js`), and the older couple stops now and then, only at a bench (entries 47 and 49). Next: many different people, like NPCs in a game, each going about the world. Today each scene draws its own copy of the same 8 people.
  - [ ] More or fewer people by the place: a big city gets a busy path, a village or farm a quiet one. Tie it to the size of the place (`isBigCity`, the population) and to the season and weather.
  - [ ] More looks for the people, and people that fit the searched city, for example in local folk dress. Use our own characters: famous people and film characters are risky, because their name and look are often protected.
- [ ] **The same quality for every part**. The landmarks and the buildings set the bar: fine pixels, their own real colors, light from the left, and the details that make a thing easy to know. Bring the older parts up to it, one at a time, with screenshots before and after: the trees, the mountains, the water, the cabin, the lighthouse, the people and the animals.
- [ ] **Small fixes, found on 2026-12-11** (each one small, not urgent):
  - `?city=Washington` picks Washington, Utah: `findCities` puts the biggest exact name match first, and D.C. is named "Washington D.C.".
  - Cloud shade: the 2 trees in each join and the hare, fox and squirrel are not models, so they get no shade. The shade is laid over each model after the whole scene, so a part drawn later in front of it gets its shade too: shade each model in its draw order instead.
  - The hour slider updates its spoken time 5 times a second, so at a fast day a screen reader may read each new minute. Pick: stop it while the slider has the focus, or speak less often.
  - A browser that adds noise to canvas reads (Brave) could misread the land files, the climate tiles and the world map. Not checked.
  - A touch on the faded hour slider moves the hour, because a slider acts on the touch itself, not on a click. Check on a real phone.
  - The walkers unit tests loop 20,000 steps, so they can pass the 5 second limit while other tests run on the PC at the same time.
- [ ] **More kinds of weather, where they really happen**. Hail is done. Maybe also sleet (rain and snow together) and freezing rain, and a sandstorm in deserts. Each one only where it happens.
- [ ] **A rainbow after rain**, when the rain stops and the sun comes out. True to nature: it stands opposite the sun, only while the sun is low (under about 42 degrees), and it fades after a few minutes.
- [ ] **A surfer** on a beach with real surf, like Hawaii or Portugal. It needs bigger waves than the summer beach has now. Open: which places.
- [ ] **A train that passes** through the scene from time to time, in the style of the country. Idea for Japan: a level crossing by the sea with cherry blossom, next to the overhead wires.

## Later

### Planet and space

- [ ] **Planet and space** (the mood comes from a short video). The idea: zoom out from the scene to the whole Earth, then the solar system, the galaxy and black holes, all in pixel art. Later maybe a timelapse of the universe. Take the mood of the reel, not its art. Review of 2026-12-09, measured with a prototype (not kept):
  - Canvas 2D is enough: a turning globe at 640 x 360 takes under 2 ms a frame with a lookup table per view (a spin only adds to the longitude). No WebGL.
  - From the planet down to the scenes: the zoom into a city (Now) is also the zoom for a click on a pinned card.
  - Time on the planet: the planet runs the real date and season. A season pick, for demos, does not jump: the sun runs fast until that season comes, like time travel, and the Earth turns fast with it. On the globe a season shows only as a small tilt of the day and night line, so it needs the snow and green from the climate grid (step 3, Later) to be seen, and the solar system view to show the orbit.
  - Later: a zoom out from the scene; close views like the reel; the Moon; the solar system with the other planets, and the rest of space as far stars, no Milky Way. Check each map license first.
- [ ] **A zoom that dives into the detail**. Plan first. From the globe down into a detailed city, then a switch to the view from the ground, with scenes that adapt to the real place. The reference is a 3D Tokyo made with three.js and Japan's open city data (PLATEAU). Open: how far pixel art on canvas 2D can go here (see the globe review above), because real 3D needs WebGL, and few countries have open 3D city data.
- [ ] **The icon**: the Globe view is built, so this can start. Idea from the review: one pane of the window in Mosaic tiles (characters cannot be read at 16 px).
- [ ] **Turn it into a game**. Open: what the player does and what the goal is. Idea for the look: a camera a bit higher above the world, like 3D pixel art (the games Fawndell and Niwa). Risk: all drawings are made for a view from the side, so this means new art (see "More 3D, or 2.5D"). It is a web page already, so no port is needed. The engine: see Decisions.

### Look

- [ ] **More 3D, or 2.5D** (2026-12-17). Real depth, perspective and camera moves, but still pixel art. Way to test first: three.js (MIT) draws the world as 3D shapes into a small picture, and the page blows it up with hard pixel edges. It is a rewrite of the drawing, so make a small test scene first (one season, one place) and compare it with today's look. Cost to check: download size, speed on the slow laptop, and which of today's rules in `CLAUDE.md` (The look) still fit. Cheaper ways to try: layers that move at different speeds (parallax: the far mountains slower than the ground), sprite stacking (flat slices stacked to look 3D), or painted images with animation on top: the images feel better than code drawings, but the world must still move.
- [ ] **A look like Wild n Chill**. Wild n Chill is a cozy pixel-art survival game by Wombat Brawler (the Cast n Chill studio), out in August 2027. Lessons from its Steam screenshots (2026-12-07): a near-black foreground (leaves, branches, reeds) frames the scene (version 1 done, devlog entry 61); warm light from behind (gold and orange sky) against cool blue and purple shadows; mist and haze layers make far things lighter and paler, so the scene has depth; a warm rim light on the edges of trees and roofs; small floating lights (fireflies, dust); mist on the water. Reference pictures and trailers: its Steam page.
  - [ ] The other lessons, one at a time, after the frame.
- [ ] **More depth, so the world feels alive**. Lessons from a pixel-art scene of a bus stop in the snow: a dark branch and a fence close to the camera, a path that leads into the picture, lamps that get smaller with distance, and pools of warm light on cold snow. Goes with the frame, version 2.
- [ ] **Motion lessons from other pixel artists**. Try one at a time, in our own code: trees in the wind as clumps of leaves that each move 1 pixel in a loop, a bit later the further downwind; snow that settles in stages, each pixel with the stage at which it turns white, and ice that grows in from the shore.
- [ ] **Northern lights, compare with the reference**: folded curtains with a bright lower edge, red tops on strong nights, and their light on the snow. Ice stays without a reflection (`CLAUDE.md`).
- [ ] **Art modes.** Plan first. Display modes in the style of the most famous painters, like Edvard Munch (swirling strokes, as in The Scream) and Leonardo da Vinci (soft edges, warm browns). Their old paintings are public domain, and a style is free to use.
  - How: a painting is no fixed pattern, but it can be built on the cell engine. First a **Paint** mode: each cell is a short brush stroke, turned along the edges of the scene (the direction the brightness changes least), from a set of stroke masks made once, like the characters. Each stroke keeps its shape from frame to frame, like the mosaic tiles, so nothing flickers.
  - Then the painters as Paint variants: Munch with longer strokes that curve along the flow and his strong orange and blue; da Vinci with soft blended edges (sfumato), warm earth colors and fine fixed cracks in the paint (craquelure).
- [ ] **More display modes: Stained glass, Cross-stitch and Old TV**. Plan first. Stained glass: uneven glass pieces with dark lead lines, lit from behind, close to Mosaic but with irregular pieces. Cross-stitch: each cell is a small X of thread on cloth. Old TV (CRT): red, green and blue stripes in each cell and dark scanlines. All three use the cell engine: one picture per cell, made once, with a fixed shape per cell, so they stay fast and do not flicker, and all follow the light rule.
  - Also: Edges (`/ \ | -` along the outlines) and Binary (`0 1`).
- [ ] **Better effects with pixelfx** ([patch-gg/pixelfx](https://github.com/patch-gg/pixelfx), MIT): 244 pixel art effects in plain JavaScript, with weather and nature in the list. Use it to see how a good effect moves, for the rain, the snow, the thunder, the leaves, the butterflies and the puddles. Try one first: the thunder. The style must still match ours. If its code is copied, keep its MIT license text with it.
- [ ] **Trees that live through the year**. The trees change slowly with the real date: in spring the buds open, the leaves grow and the blossoms open and then fall; in autumn the leaves turn and fall, fewer each week, until the trees are bare; in winter they stay bare or under snow. The date at the place and its climate set how far each step is. Each tree a bit early or late, so they do not change all at once.
- [ ] **Pines on the beach dunes** of the North Sea and the Baltic. Waits until the land data has a coast type (sand or rock): a climate rule alone cannot tell a dune coast.
- [ ] Pines: get closer to the reference picture. It has more light teal, and its strokes are less regular. Compare side by side (`devlog/images/09-pines-compare.png`).
- [ ] The color bands in the ground of a join (like the darker rows of the meadow) fade into each other, so two sets of faint rows show. Match them if they look wrong.
- [ ] If a join does not look right, replace it with a hand-made one: a rocky cape with a lighthouse (summer to autumn), the lake freezing (autumn to winter), snow melting into the meadow (winter to spring), the lake opening into the sea (spring to summer).
- [ ] **A tree swing**: a swing that hangs from a strong branch of a leafy tree. Open: which season and scene, and whether a kid uses it. It is the first of a set of small cozy details: list more of them before the build.
- [ ] A plane in the colors of the local flag carrier (the country's main airline), for example SAS in Norway. Only the colors, in our own drawing, no logo. Wait until the look of the scenes is right.

### Menu and page

- [ ] **Pinned clocks**. Pin a few more places, each as a small horizontal card with the place name and its real time, for example Tokyo and Washington DC. The idea: the cards sit on the right, the visitor can drag them, and each card has a small copy of our scene for that place as its background. Plan first:
  - Each card is our same simulation, only small: the season, sky, weather and life of that place. Only the real time on a card: no demo speeds, no slider, no tour.
  - The cost: the scene now draws one place at a time (one place, season, weather and sky). A card needs a scene draw that takes the place as input. Real time only keeps it cheap: a card can redraw at a low frame rate (about 10 a second), and its still parts use `drawCached`.
  - Each card needs the climate and weather of its place: the offline climate grid has them, so the cards do not hit the Open-Meteo limit.
  - Open: how a visitor adds and removes a pin (the city search?), how many fit, and where the cards go on a phone.
  - With the planet: the cards stay on the side in the planet view too, and a click on a card zooms down to that place, the same zoom as a click on a name on the globe. So build the zoom once for both.
- [ ] **Mellow music**. Plan first. Browsers block sound before the first click, so it starts off, with a switch next to the Sound row. Open: one track, or one that follows the season and the time of day; and where the music comes from: made with ACE-Step, or a free track with a clear license. Keep the files small and load them only when the music is on.

### Screens and devices

- [ ] **Full detail in every window size** (2026-12-15). The canvas (640 x 360) fills the window with `object-fit: cover`, so the pixel size is the larger of width / 640 and height / 360. On a maximized 2560 x 1600 screen that is exactly 4, and the fit cuts about 12 canvas pixels at the top and bottom. On a width that is not a multiple of 640 (1920 x 1080 gives 3, but 1366 gives 2.13), the pixels come out uneven, and a tall or narrow window cuts more of the scene: an upright iPhone 16 Pro Max (440 x 956) shows only about a quarter of the width. Goal: one fit that works on every screen, not a fix per device. Plan first. Idea: make the canvas follow the window, with a whole-number pixel scale picked from the window height, so a wider window shows more of the world and a taller one gets more sky and front ground. An upright phone keeps the rule in `CLAUDE.md` (the middle of the scene, with the rotate hint), with a taller sky above it, like a phone wallpaper. About 20 files use the fixed 320 x 180 size (layers, caches, the foreground frame, weather, the globe), so it is a big change: write the plan, have it reviewed, then build it in steps with screenshot checks. Test with Chrome maximized on common screen sizes and on phones and tablets in both directions, as real users have them. Check each size with the panel open and with it hidden. Plan: [docs/fit-plan.md](docs/fit-plan.md).
  - On a 390 x 844 phone, the globe shows the city dots with no names. Check if that is on purpose.
- [ ] Check the battery use on a real phone or tablet.
- [ ] iPad: "Add to Home Screen" in Safari opens it full screen. iPadOS cannot use a web page as the wallpaper or as a widget.
- [ ] PC: install it as an app from Chrome or Edge, in a small window with no browser bars. Keep it on top with PowerToys "Always On Top", or use it as the wallpaper with Lively Wallpaper (a free Windows app that shows a web page as the wallpaper).
- [ ] A small screen-only device: a Raspberry Pi with a small screen, or an old phone, that opens the clock full screen when it starts (kiosk mode).

## Decisions

Newest first in each group.

### Project

- 2026-12-02: **no license, on purpose.** People can read the code, but not reuse it. All rights stay with the author, which is the default when a repo has no license.
- 2026-12-09: **the name Cellverse**. Why: every pixel and every character is one cell of the same grid, so the name fits both looks, and cells also hint at life. Web searches on 2026-12-07 found no app or game with that name. Not "Pixel-verse": PixVerse is a big AI video app. Gridverse, Tileverse, Charverse, Monoverse and Dotverse are taken or crowded. The repo and the page were renamed from Pixel Window (entry 40).
- 2026-11-25: the page stays in English only. More languages would be a lot of work for little gain. The time and the units still follow the visitor (Later).
- 2026-11-24: a search does not go into the address, so a reload goes back to the own place. A `?city=` link still opens a city.

### Stack and speed

- 2026-12-22: **a new painted view is one whole painting with masks, lit on the graphics card** (`src/painted/whole/`), not pieces in color numbers like the lake park. Why: a group of pieces has only 64 colors, and that costs the fine touch of a painting. The light per pixel keeps every color, needs no edges to spare because the camera stands still, and takes about 1 ms. Its price: it needs a graphics card, so without one the lake park or a drawn scene shows. The lake park stays as it is until it gets a finer painting.
- 2026-12-10: the scene redraws 30 times a second when it is still, and 60 while the camera moves or the day runs faster than real time, so a slide and the fast sky stay smooth (30 on a slow device). Why: at 30 a walker already moves only every second frame, so 60 all the time costs power and shows nothing (`frame-rate.js`).
- 2026-12-07: a game stays in plain JavaScript and canvas until the game is defined. Why: a 320 x 180 pixel world is light for a browser, and a game engine means a full rewrite in a new language. Look again if the game needs heavy physics or 3D: then Phaser (MIT, JavaScript, web) or Godot (MIT, exports to the web).
- 2026-11-18 and 2026-11-24: plain HTML, CSS and JavaScript with a canvas. When the files got long, the fix was to split them by topic, not a new stack. Vite (MIT): a dev server and `import`/`export` between the files, in place of 40 script tags in a fixed order. No React: it does not help with drawing on a canvas. The cost: the page no longer opens as a file.
- 2x detail, not 3x: at 3x the leaf dabs get too small and the trees look smooth, not painted. To try again, change `PIXELS_PER_STEP` and make the leaf dabs bigger.

### Display modes and the menu

From the build of 2026-12-09 on (entries 41, 42, 53 and 75).

- 2026-12-22: **a title and one small menu** in place of the big clock, the place card and the panel. The time stands in the lower left corner, with no seconds, like in a film. Everything else sits in one menu that is closed at the start and hides itself. Why: the page is a wallpaper first.
- 2026-12-22: "Quality: Fine / Pixel" for the painted views. The display modes work on both, and a cell counts the same pixels in both.
- 2026-12-11: Dots and Braille both stay.
- 2026-12-11: the cell sizes are 1, 2 and 3 (a bigger cell shows too little of the scene), and Blocks and Dense are gone. Classic is now ASCII. The character modes use one fixed brightness scale and pick each character by its measured ink, so they do not flicker. The light rule: every cell gives off the same light as the scene (the paper behind a character, and the face of a mosaic tile, get the rest of the light).
- 2026-12-10: the Mode tab and its first row both stay "Mode". Not "Style".
- 2026-12-22: the menu ids follow the file names: `#menu` and `menu-*`, `tab-mode`, `mode-rows`. The storage keys `pixel-window-*` and `digital-clock-*` stay: a rename must move the saved values, or settings reset.
- A Mode row, not an on and off switch. Pixel at cell 1 converts nothing, so the scene is as fast as before. A bigger cell in Pixel mode gives a coarser pixel mosaic.
- Mosaic: stone tiles with grout and a small color shift per tile that stays the same from frame to frame, so nothing flickers.
- Each character is a bitmap made once per mode and size, and all cells go into one `ImageData`. Why: the speed test showed it costs about the same at every cell size. Dots and braille are drawn as shapes, so they are sharp at every size and need no font.
- One cell size for all modes. No color styles: the light rule replaced Color and Tinted, and Green and Mono went with them.
- 2026-12-11: **the tabs follow the view**: Globe (G), Scene (S), Mode (M), and Settings (O) alone at the right end. Globe and Scene also switch the view. The Scene tab has the seasons, Now, the times of day, the hour slider, Speed, Tour and Sky; the Globe tab only Now, the times of day, the slider and Speed, because the seasons, the tour, the sky and Edit do nothing visible there. All tabs have the same height. Why: a row that does nothing in the view on screen is confusing. The seasons come back to the globe when they show something there, like snow and green from the climate grid. The "Day" speed row is named Speed, and the Keys switch is in the i tab. Why letters: `[` and `]` need AltGr on a Norwegian keyboard.
- 2026-12-11: a first visit (no saved place, nothing after `?`) opens on the globe, turned to the visitor's time zone. The location is asked only after a click on "Go to my location"; a returning visitor goes straight to the last place.
- 2026-12-11: keep the downloads in `tools/climate/data/` (git ignores them).
- 2026-12-11: no type checks for now. ESLint runs locally and in CI. Look again if a bug comes that a type check would catch.
- 2026-12-10: the rotate hint stays floating (in the page flow it pushes the clock down).

### Seasons and climate

- 2026-11-25: a place shows only the seasons it really has. The Sahara has no snowy winter, not in the tour and not in the panel. New joins were picked over a tour that goes back and forth.
- 2026-11-25: **snow makes winter**. A month with 1 snow day or more on average is winter, for every place. Snow adds winter months, never takes them away. Data: [the climate study](docs/climate-study.md).
- 2026-12-11: **the climate is built once offline**. ERA5 monthly means 2010 to 2019 in `public/climate/` (`tools/climate/`, 8.5 MB): temperature and snow days follow the height of the place. Open-Meteo gives only today's weather, and the climate where a block has no tile. Why: each new place cost about 261 calls, and the test runs used up the quota. Vancouver gets winter November to March, not December to February: accepted (the climate study).
- 2026-11-25: the climate comes from ERA5, with the place at 2 decimals. Why: of 4 sources checked against the station normals of 22 cities, ERA5 was the closest ([the climate study](docs/climate-study.md)).
- 2026-11-25: **buttons stay seasons**. One Summer button, with dots for its scenes, and more summer scenes in the world as other parts of the place.
- 2026-11-25: the mild winter park has frost in place of snow patches, and no house.

### Land and places

- 2026-12-10: a searched place shows no lake or river until OpenStreetMap answers, so Ås does not show a lake first. A lake town shows fields on its first visit until the answer comes. Kept on purpose.
- 2026-11-25: **every place looks like itself.** One rule picks the style: the city, then the country, then the region, then a general style (`pickPlaceStyle`). Religious buildings come only as landmarks, so a city is not full of them.
- 2026-11-25: the land facts are built offline from free public maps, with no outside service and no login. The NASA MODIS land cover was skipped, because it needs a login: desert, steppe, savanna and tundra come from the climate (Köppen rules) instead.

### Art

- 2026-12-22: **the landscapes are painted**, one by one, in place of "everything is drawn in code". Every landscape is its own picture, with its own view. A painting holds color numbers, and code makes the hour, the season and the weather. Why it works now and not in 2026-11: the whole picture is painted, so nothing clashes.
- 2026-12-22: **the camera stands still.** One that follows the mouse makes people sick. A slow drift can be picked. A new season comes over the picture pixel by pixel, also in the tour.
- 2026-12-22: between a painted and a drawn scene, the same change of pixels, not the flight over the globe. Why: in a tour the flight would come after every season, and it moves the whole screen.
- 2026-12-22: winter comes from code: a snow number for each pixel, and bare trees under the leaves. The sea stays open, a lake freezes.
- 2026-12-22: no 3D engine for the scenes: 3D shapes lose the painted look.
- Keep these: the snow that settles, the cloud shadows, the little animals and the people, the shooting stars, the sizes, the aurora belt, the far birds, the fireflies, the umbrellas, the landmarks and the building styles. Also the panel that fades out after a few seconds with no input.
- 2026-12-06: Wild n Chill gives style lessons, not art: our own drawings in code, because the repo is public.
- 2026-11-18: cut-outs of paintings in a drawn scene were tried. They clashed with it. So a view is painted as a whole, or drawn as a whole.
- Inspiration: the beach at the end of Katana Zero (the mood for the summer scene), and tree drawings by an artist on Instagram (the stroke style for trees, pines, palms, clouds and grass; the scene no longer looks like their work). Own art, not copies.
- The reference pictures are not in the repo or its git history, because they are someone else's art: tree drawings by an artist on Instagram, short videos of pixel art, and the Steam pictures of Wild n Chill.
