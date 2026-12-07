# Plan

Checklist for the clock. `[x]` is done, `[ ]` is still to do. What the app does now is in the [README](README.md). The history with screenshots is in the [devlog](devlog/README.md). The rules for the look, the notes on the code and how to test are in [CLAUDE.md](CLAUDE.md).

Last update: 2026-12-07.

## Now

Last session: 2026-12-02: public on GitHub Pages, and 10 bug fixes from a test run: the polar night and the midnight sun, the city search, the weather of a new place, the place name without the network or on a phone, bad test values, and the house button (devlog entry 38).

- Live: [alp-isik.github.io/pixel-window](https://alp-isik.github.io/pixel-window/) (2026-12-02). A push to `main` updates it, after the tests pass. To start it by hand, run "Deploy to GitHub Pages" in the Actions tab.
- Next, in this order (Alp, 2026-11-25). The big changes come first, because the work after them builds on them. Small fixes fit between them.
  1. Done 2026-11-25: **the season model**, merged to `main` (phase 7, below). The seasons come from the climate (ERA5), snow makes winter, the weather row follows the place, and a summer-only place has 4 summer scenes.
  2. Done 2026-11-25: **scenes that fit the place** (phase 7): the mild winter, the spring trees by place and the summer scenes by place. The next scenes come with the land (3).
  3. **The land fits the place** (phase 7): sea, lake, mountains and trees that fit the place. Done so far: the land facts, the mountains, and the water of the place in every season (sea, lake, river or fields). Next: real roads and bridges, a fjord or an open coast, and the other kinds of landscape. It changes the whole world, so it comes before more buildings and landmarks: where a landmark stands depends on the land. Alp, 2026-11-25: "a big step": first a way to tell if the place has a sea, a lake or mountains (Ås still shows a beach), then a landscape for every kind of land (see "Every kind of landscape" in phase 7).
  4. **Every place looks like itself** (phase 7 and 8): a few houses for every known place, landmarks where they really stand, then more landmarks from [docs/places.md](docs/places.md).
  5. Small items between the big steps: people that do not vanish at the edge of a scene, trunks that stay still in a storm, hail and other new weather, people, winter trees, the same quality for every part (the open feedback below).
- `main` holds the working version. Small changes go straight to `main`. A big feature that takes several commits gets a short branch, deleted after its merge.

## Open feedback from Alp

The done items of the feedback of 2026-11-24 and 2026-11-25 are in the devlog (entries 26 to 31). Alp liked: the snow that settles, the cloud shadows, the little animals and the people, the shooting stars, the sizes, the aurora belt, the far birds, the fireflies, the umbrellas, the landmarks and the building styles. Keep them.

- [ ] **The same quality for every part** (Alp, 2026-11-25: "i want this quality for everything"). The landmarks and the buildings set the bar: fine pixels, their own real colors, light from the left, and the details that make a thing easy to know. Bring the older parts up to it, one at a time, with screenshots before and after: the trees, the mountains, the water, the cabin, the lighthouse, the people and the animals.
- [ ] **A look like Wild n Chill** (Alp, 2026-12-06: "i want the pixel window to kind of look like that"). Wild n Chill is a cozy pixel-art survival game by Wombat Brawler (the Cast n Chill studio). Take its style lessons, not its art: our own drawings in code, because the repo is public. Release: August 2027. Lessons from its Steam screenshots (2026-12-07): a near-black foreground (leaves, branches, reeds) frames the scene; warm light from behind (gold and orange sky) against cool blue and purple shadows; mist and haze layers make far things lighter and paler, so the scene has depth; a warm rim light on the edges of trees and roofs; small floating lights (fireflies, dust); mist on the water. Reference pictures and trailers: `inspo/wild-n-chill/`.
  - [ ] **First: the dark foreground frame** (Alp's pick, 2026-12-07). The plan, not built yet (see `HANDOFF.md`): a new file draws near-black plants: reeds and grass at the bottom corners, and branches that hang in at the top corners. The plants change with the season (summer reeds, spring leaves, autumn leaves and bare twigs, winter branches with snow). The color comes from the season's darkest color, darker at night, with a thin warm edge light at dawn and dusk. It stays out of the middle, so it covers no people and not the clock. Version 1 is fixed to the screen and cached. Later it can move a bit faster than the camera for more depth. Check: screenshots before and after, and `npm run speed`.
  - [ ] Then the other lessons, one at a time.
- [ ] **People vanish at the edge of a scene** (Alp, 2026-11-25: "sometimes people dissapear when theyre going into the new scene, looks kind of off"). A walker sometimes vanishes on the way from a scene into the join next to it. Find where: each scene and each join draws the walkers of its own scene (`drawPeople` with `shiftX`), so a walker can drop out where one piece stops and the next does not draw them, or where the walk loop puts them back on the other side. Fix it, or let them leave in a way that looks real: turn off the path, walk into a house or behind a tree.
- [ ] **Palm comments in `summer.js`** (2026-12-04): they give 56, 46 and 48 steps for the palm, and do not agree with the code (`crownReach` = 48). Fix them the next time the palms change.
- [ ] **Trunks stay still in a storm** (Alp, 2026-11-25). Now the whole leafy tree bends in a strong wind (`drawSwayingStrokeTree` in `drawing/trees.js`), so the trunk moves too, which is not real. The trunk and the thick branches stay still. Only the crown moves, a tiny bit. Check the pines and the palm too.
- [x] **Farm houses at the quality of the landmarks** (Alp, 2026-11-25: "house bad", "the houses look super weird fr its asymetrical some of them look rly good some of them bad", "places should have their own style"). Done 2026-11-25: the farms are pictures now, like the landmarks, made by `tools/farms/` (`farm_pictures.py` draws them on whole cells, mirrored around the middle, `farm_styles.py` holds the colors, `write-farms.py` writes `places/farm-pictures.js`, `preview-farms.py` draws them all to check). 4 sizes, one for each row of fields (`getFarmSizeName` in `places/farms.js`), a house, a barn, an American gambrel barn and a silo. 7 styles by place (`pickPlaceStyle`): Nordic (white, yellow or red house, red barn with white trims), western (render, stone or brick under slate, a timber barn), southern and the Middle East (ochre, white or salmon under terracotta, green shutters), eastern (painted wood under tin), American (white clapboard, red gambrel barn, a silo), East Asian (plaster and dark timber), and a general one. The scene's tint, the haze, the snow on the roof and the window light are added when drawn.
- [x] **Trees that fit the place** (Alp, 2026-11-25: "palm trees only where there is actually palm"). The beach palms only where palms grow (a warm climate, from the climate of the place), and the other trees where they make sense: birches and pines in the north, and so on. Done 2026-11-25 (`getBeachTreesWith` in `world/climate.js`): palms where the coldest month is 8 °C or warmer, leafy trees where the winter is mild (above 0 °C), a birch where it is cold. Until the climate is known: palms near the equator, a birch elsewhere. A pine was tried there too, but its spruce shape does not fit a beach (Alp). The bay keeps its palm: it shows only where it is summer all year.
- [ ] **More beach trees by place:** a stone pine (umbrella pine) on a Mediterranean coast that is too cold for palms, like Istanbul and Rome. Pines on the dunes of the North Sea and the Baltic.
- [ ] **The tour shows other parts of the town** (Alp, 2026-11-25: "we see like opera house 2 times"). Each scene of the ring shows another slice of the skyline and other landmarks of the city, so the tour does not repeat itself. The clock is for real time, but the tour should not repeat either.
- [ ] **Clothes for each season** (Alp, 2026-11-25: "beachwear, winter wear, jacket for autumn type stuff"). Now the walkers wear a shirt in spring, summer and autumn, and a coat in winter. Give each season its own clothes: swimwear, shorts and sun hats on the summer beach, T-shirts and summer dresses by the lake, light jackets in spring, jackets and scarves in autumn, raincoats in the rain, and coats, hats, scarves and mittens in winter.
- [x] **Water by the size of the place, from the real map** (Alp, 2026-11-25: "if the lake is not near 1km of that lil town center it should not show, but like in a city it can show", "as close to the real thing as possible"). Done 2026-11-25 (`world/osm-water.js`): the page asks OpenStreetMap's Overpass API once per place (rounded to about 100 m) for the coastline, the lakes (0.25 km² or more) and the river areas around the exact point, and measures the real distance to each. These replace the grid's distances, which hold for a whole cell of about 5 km. The grid stays for the mountains, and as the backup while the answer has not come. A lake or a river shows within 1 km in a small town, within 2 km in a big city (`isBigCity`); the sea within 5 km. Checked on the map: Ås centre has its nearest lake 2.75 km away (fields), Hamar 0.11 km (Mjøsa), Oslo the sea 0.5 km, Tromsø the sea 0.18 km, Berlin the Spree 0.2 km. Credit: "© OpenStreetMap contributors" in the i panel.
  - [ ] Check the box question live: the public Overpass servers were full on 2026-11-25 (502, and 35 s per answer before that). The circle question (`around`) answered right; the box question that replaced it, because it is cheaper for the server, has no live check yet.
- [x] **Women and girls among the walkers** (Alp, 2026-11-25: "its all boys"). Done 2026-11-25 (`hairStyle` and `skirt` in `PEOPLE`, `people.js`): long hair, a ponytail and a skirt, and an older woman with a bun.
- [ ] **People that are less copy-paste.** Each person walks in their own way. 2026-11-25, a first step (`WALKS` in `people.js`): each person has their own step length, arm swing, 2 kids hop, the older man keeps his hands in his pockets, and the father carries a shopping bag. Still open: a stop at the lake or on the bench.
- [ ] **Better butterflies** (Alp, 2026-11-25: "something to make the butterflys better too"). Bring them to the quality of the landmarks (`life/animals.js`): real species colors, wings that flap and fold, a flight that flutters and stops on flowers.
- [ ] **A view for each size of place** (Alp, 2026-12-04: "tromsø being a 80k city but it needs a small city view", "the farm view should be like under 10k people"). Now there are 2 sizes: the farms and little houses under 100 000, and the skyline over it (`isBigCity`). Add a small city view between them: a low town, and no skyscrapers in the background. Proposal: farms under about 10 000, the small city from 10 000 to 100 000, the skyline over 100 000. Pick the numbers with Alp. Open: a big city with no tall buildings (Bergen, about 290 000) may need the small city view too. Also: a touristy place gets a landmark even when it is small, like Göreme (add them to [docs/places.md](docs/places.md)). See "Every known place has a few houses at least" (phase 8).
- [ ] **Bug: a search for Ås shows a lake, then the farms** (Alp, 2026-11-25: "when i search ås it shows it as a lake sometimes which is broken then it goes back to the farm style"). The Home button works. The bug is in the search: Ås sometimes shows a broken lake first, then changes to the farm style. Find why the water of the place changes after the first drawing (`drawing/water-kinds.js`, the OpenStreetMap water). Maybe a first guess is drawn before the OpenStreetMap answer comes back, or a later answer replaces it.
- [ ] **A big city has a city in front too, not farms** (Alp, 2026-11-30: "beijing has a farm in the front and the background is a big city"). A city over 100 000 people (`isBigCity`) with no water near shows the skyline behind fields with farms (`drawFarFields` and `drawFarms` in `drawing/water-kinds.js`). Draw a city part there instead: streets, rows of houses and low blocks in the style of the place (`pickPlaceStyle`), city trees and a park, bigger toward the front, with windows that glow at night and snow on the roofs in winter. No hedges, straw bales, barns or silos. In every season and in the joins. A small place keeps its fields and farms (and gets the village feel of "Every known place has a few houses at least", phase 8).
- [ ] **Better puddles** (Alp, 2026-11-25): more detail on the puddles of the path: a ragged edge, a dark wet rim, the sky and the trees in them, and rain rings when it rains.
- [ ] **People sit on the bench** (Alp, 2026-11-25: "sometimes the people should get off the road and sit to the bench"). Now and then a walker leaves the path, walks up to the bench (the same brown bench in every season, `drawing/bench.js`), sits down for a while, then gets up and walks on. A sitting pose for each look, seen from behind, facing the lake. Not in rain or snow.
- [ ] **Winter trees:** a bit more work. 2026-11-25: closer branch tiers, a dark core that ends at the lowest branches, snow caps on the outer branch ends, and no snow gap on top of the trunk. Alp: check if they need more.
- [ ] Later: the squirrel runs up a birch.

## Sizes that make sense

One scale for the whole scene (`drawing/sizes.js`): we look from a hill, with our eyes 9 m above the ground. A thing that stands on the ground at y has `(y - 100) / 9` grid steps per meter: 0 at the horizon, 6.2 at the cabin (y 156), 7.8 at the bench (y 170) and 8.6 where the people walk (y 177). Use `metersToSteps(meters, groundY)` for a new part.

| Part | Real size | Stands at y | Size in steps |
| ---- | --------- | ----------- | ------------- |
| Adult | 1.75 m tall | 177 | 15 |
| Kid | 1.2 m tall | 177 | 10 |
| Bench | 1.8 m wide, 0.9 m tall | 170 | 14 x 7 |
| Path light | 0.8 m tall | 175 | 6.5 |
| Dog | 0.6 m long, 0.45 m tall | 177 | 5 x 4 |
| Cabin door | 2 m tall | 156 | 12 |
| Cabin | about 5.5 m wide | 156 | 34 |
| Big front tree or pine | about 10 m tall | 172 | 79 to 84 |
| Big palm | about 10 m trunk | 172 | 78 |
| Beach birch (cold place) | about 9 m tall | 172 | 70 |
| Beach leafy trees (mild place) | about 10 m and 6 m tall | 172 and 174 | 79 and 45 |
| Deer | 1.8 m long, 1.5 m tall | 160 | 12 x 10 |
| Hare | 0.5 m long | 166 | 4 |
| Fox | 0.75 m long | 166 | 5.5 |
| Beach towel (2) | 0.9 x 1.8 m, pointing to the sea | 168 | 6.5 x 9.5 (a bit long, so it reads as a towel) |
| Beach umbrella | 2.1 m tall, 1.8 m wide | 163 | 15 x 12.5 |
| Duck | 0.6 m long | 133 (water) | 3 (a bit big, so it shows) |
| Jetty (summer lake) | 1.6 m wide | 129 to 141 (water) | 5 wide at the far end, 7 at the shore |
| Water lily pad | about 0.4 m | 133 to 136 (water) | 2 to 3 (a bit big, so they show) |
| Sydney ferry | about 35 m long | 104 (water, near the far shore) | 8 |
| River | about 30 m wide | 126 to 140 (far bank to shore) | 14 deep |
| Field (far rows) | 200 m wide, a hedge every 150 m | 100 to 111 | 22 to 144 wide; the near field from y 111 down is one field |
| Hedge tree | about 7 m tall | 103 to 111 (the hedges) | 2 to 8 |
| Farm house (pictures, 4 sizes) | about 14 m with the gable, 8 m tall with the roof | 103 to 111 | 5 x 3 to 18.5 x 11.5 |
| Barn (pictures, 4 sizes) | about 19 m with the gable, 10 m tall with the roof | 103 to 111 | 7.5 x 4 to 22.5 x 12 |
| Silo (American farms) | about 4 m wide, 12 m tall | 103 to 111 | 1 x 4.5 to 3 x 14.5 |
| Road (in front of the first hedge) | 5 m wide | 111 | a fine pixel deep |
| Straw bale | 1.5 m across | 114 to 130 (the near field) | 2 to 5 |
| Hot-air balloon | about 25 m tall, 18 m wide | 101.5 to 105 (over the far land) | 4 to 14 tall (they fly at a height on the screen, not in meters, so all show above the mountains) |

The sky has no ground, so the birds, the gulls and the boat at the horizon keep the size that reads well.

## Roadmap: one connected world

The four seasons are one world, in this order: summer, autumn, winter, spring, and back to summer. Later the weather comes in, and a city search slides to that city's season and weather.

- Each phase gives a working app, so we can stop after any phase.
- Why it fits the code: all scenes share the horizon line (`HORIZON_Y`), the sky and the layout (mountains, water, far shore, ground). The still parts are cached, so two scenes side by side during a slide are cheap.

### Phase 1: the slide and a tour mode

- [x] The camera slides to a new season the short way around, 2.5 seconds per season. Only the ground slides. The sky, sun, moon, stars and clouds stay. (`camera.js`)
- [x] Each season, each join and the sky are drawn on their own layer, 12 times per second. While the camera moves, the layers are put together in every screen frame (about 60 per second), so the slide is smooth.
- [x] Tour mode: `?tour=slow`, `?tour=fast` or `?tour=paused`, and the Tour row in the demo panel.
- [x] 2026-11-21: while the camera moves, the layers are drawn 60 times per second, so the reflection stays under the sun or moon. Before, it moved with the scene and jumped back 12 times per second. The join strips are also put together only where they have a drawing.

- [ ] **The sky changes with the slide** (Alp, 2026-11-25: "it should transition to it like how the bottom part does"). Now a season button changes the sky at once: from summer, a click on Winter shows the northern lights while the camera still slides over summer and autumn. The sky must follow the camera: its colors, the stars, the aurora and the other season effects fade from the old season to the new one over the slide, in step with the ground. The same in the tour.

### Phase 2: joins between the seasons

- [x] Mixed strips between the seasons (`joins.js`). Each season's mountains, water and ground go on into the strip from its own side. The mountains use the world x, so they line up everywhere.
- [x] The ground edge is one line through a join. Each season gives its edge (`getGroundTopY` in `season.js`), and the join bends from one to the other.
- [x] 2 small trees in each join, one of each season. No tree covers another.
- [x] Next to summer, the land ends in a coast (`drawFarLandToSea`). Spring to summer: the mountains sink into the sea, and the far forest ends in a cape. Summer to autumn: the autumn shore starts where the island ends.
- [x] The sun's and moon's reflection shows only on water, also in the joins. Ice has none.
- [x] A slim far shore (`drawShoreForest`, `drawFarPines`). Sand only next to summer (`drawBeachNearSea`).
- [x] All 4 seasons have their shore at y 140. A season stays on the screen until its edge trees are gone.
- [x] Details in the joins (2026-11-24, `getPointsInStrip` in `drawing/landscape.js`): the grass and flowers of spring, the grass and fallen leaves of autumn, the snow drifts of winter and the sand dots of summer go on into each join, below the ground edge, and fade out with their side.
- [ ] The color bands in the ground (like the darker rows of the meadow) fade into each other, so two sets of faint rows show. Match them if they look wrong.
- [ ] If a join does not look right, replace it with a hand-made one: a rocky cape with a lighthouse (summer to autumn), the lake freezing (autumn to winter), snow melting into the meadow (winter to spring), the lake opening into the sea (spring to summer).
- [ ] Maybe parallax: the far mountains move slower than the ground.

### Phase 3: split the code by topic

- [x] The drawing code is split into one file per topic in `src/background/drawing/`. All files are under 300 lines, except `cabin.js` and `pines.js`.
- [x] All code is in `src/`, with winter's files in `seasons/winter/`.
- [x] A screenshot tool in `tools/screenshots/` proves that a change keeps the look. Each step of this phase gave the same pixels before and after.
- [x] 2026-11-21: folders by job: `src/core/`, `src/ui/`, and in `background/` the new `sky/` and `world/`. All screenshots had the same pixels before and after.

### Phase 4: each part as a model, then an edit mode

Now each season draws its parts (trees, bench, cabin) inside its own draw function, at fixed places. A model is one part as its own object: what it is, where it stands and how big it is. The edit mode needs that.

- [x] A model helper (`drawing/models.js`): a name, a box, a draw function and an offset. Autumn's bench and 4 trees are models now. Same pixels before and after.
- [x] Edit mode (`edit.js`): the Edit button, key E or `?edit`. It shows each model's box, and you can drag a model while the camera stands on a season. The screenshot tool can drag too (`?drag=`).
- [x] Edit bar at the top: the name and the place of the picked model, Export (the edits as JSON) and Reset (all back to the first place, no copies).
- [x] Duplicate adds a copy of the picked model, and Delete removes a copy. A copy draws the same picture as the model it copies.
- [x] The browser saves the edits (localStorage): the moved places and the copies. The screenshot tool clears them first. The tool can also click buttons (`?click=`), and the Reset shot must match the untouched shot.
- [x] Every single part is a model, also in the background: each far tree, each far pine, the cabin, its path, the island, the lighthouse and the palm. The mountains stay fixed, because they run on into the joins. Same pixels before and after, in all 4 seasons.
- [x] Edit mode shows only 2 boxes: the part under the mouse and the picked part. All boxes at once were too many.
- [x] A copied tree or pine gets its own leaves or branches (`makeVariant`). The copy number is the variant, so a saved copy looks the same after a reload.
- [x] More front trees (2026-11-21): a small yellow and a small red tree in autumn, 2 small cherry trees in spring, a small pine in winter. The middle stays clear for the clock and the lake.
- [x] The Christmas tree is a pine like the other big ones: the same colors and snow, with its lights and star.
- [x] Alp's layout from the edit mode is now in the code (2026-11-21): the small Christmas tree by the cabin, 2 pines on the right where the Christmas tree was, the small palm at the left edge, and the coconuts at the bottom.
- [x] The picked part is drawn on top of everything (`drawPickedModel`), so it never hides behind another part.
- [x] An Add list in the edit bar (2026-11-24): it lists the kinds of parts in the season in view, and Add puts a new one in the middle of the view. It is saved like a copy.
- [x] Add parts from other seasons, like a cherry tree in autumn. They need the colors of their own season. Done 2026-11-24: the Add list has the kinds of all seasons, like "small cherry tree (spring)". Such a part draws with the colors of its own season, tinted like the scene it stands in (`getSeasonColorsLike` in `season.js`). The saved edits keep its season (`fromSeason`).
- [x] Summer (2026-11-21): at dusk and night the lighthouse beam sweeps around, and each flash throws a streak of light on the sea. A small sailboat (`boat.js`) waits at the lighthouse, sails along the horizon to a pier on the cape in the join between spring and summer, waits there and sails back. Each piece draws it at its world place, behind its trees. A small, young palm stands next to the palm. Like a cartoon palm, 4 coconuts sit in a bunch where the fronds meet, and a whole and a cracked coconut lie at the foot of the trunk. A whole and a cracked coconut lie on the sand. 2 tiny cottages stand on the cape by the pier, with windows that glow at night.
- [x] The mountains are about 25% taller.
- [x] Night mountains: the helper colors for light, shade and shaded snow (`MOUNTAIN_HELPER_COLORS`) are in each season's colors now, so the night tint darkens them too. Before, the night snow looked grey and flat. Daytime pixels stayed the same.
- [x] Mountain snow catches the moonlight: the tint darkens the snow colors only 70% as much (`MOONLIT_COLOR_NAMES` in `colors.js`), so the shaded snow at night is not as dark as the rock.
- [ ] A paint tool: draw on the scene one grid step at a time, so the drawing is pixel art too.
- [x] People walk across the front of each season (2026-11-24, `life/people.js`): 3 adults and 3 kids in 3 groups, with 2 pictures each for the steps. Coats in winter, and they stay home in the rain. They are not models yet, so they cannot be dragged.
- [x] People drawn in code at their real size (2026-11-24, evening): 4 adults and 3 kids in 4 groups, seen from the side, with legs and arms that swing at the pace they walk. Coats and hats in winter, umbrellas in the rain. The couple walks a black dog on a red leash.
- [ ] More people: models in the edit mode, more looks, and people that fit the searched city. Later, people that fit the searched city (phase 6), for example in local folk dress. Use our own characters: famous people and film characters are risky, because their name and look are often protected.

### Phase 5: real weather (merge `1-portfolio/weather-app`)

Both apps are plain HTML, CSS and JavaScript. The weather app uses the free Open-Meteo API (no key). The weather is separate from the season: a winter day can be clear, windy or rainy. So each kind of weather is its own effect, on top of any season.

- [x] The API code came over from the weather app (Open-Meteo, no key). Its city search comes in phase 6.
- [x] After a failed weather request, ask again after a minute, not 15 minutes later (2026-11-24).
- [x] Get the weather for the visitor's location every 15 minutes: the weather code, the wind and the temperature (2026-11-21). The location comes from the browser, or it is Oslo. Later maybe roughly from the IP address.
- [x] One file per effect, in `src/background/weather/`:
  - [x] `weather.js`: gets the weather, turns the weather code into a kind (clear, cloudy, overcast, rain, snow, storm), and lets the demo pick one (`?weather=rain`, and the Sky row in the demo panel).
  - [x] `wind.js`: pines sway more, clouds drift faster, falling things blow further, rain slants more. Calm and light wind keep the normal look. Not yet: the palm and the leafy trees.
  - [x] `rain.js`: rain streaks, slanted by the wind.
  - [x] Rain: rings on the lakes and the sea, and darker, wet ground.
  - [x] `snow.js`: falling snow, in any season. Winter's falling snow moved here, so a clear winter day has none.
  - [x] `fog.js`: a haze, thickest at the horizon, that hides the far mountains and the far shore.
  - [x] Cloud cover (in `weather.js`): more clouds, a greyer sky and greyer ground. Fog counts as overcast until `fog.js` exists.
  - [x] `thunder.js`: a lightning bolt and a white flash every 7 seconds in a storm.
  - [x] `ui/weather-icon.js`: a pixel icon next to the temperature: sun or moon, cloud, fog, rain, snow or storm.
- [x] The real moon phase (idea from Alp, 2026-11-21, done 2026-11-23, `sky/moon.js`): new moon, crescent, half, gibbous and full, worked out from the date. The moon's shape follows it, and a fuller moon makes a brighter clear night and a stronger reflection on the water. A new moon shows no moon and no reflection.
- [x] The moon in the weather icon follows the moon phase too (2026-11-24). Its dark part shows in faint grey, so a new moon still has an icon.
- [x] The sun and the moon meet the weather (idea from Alp, 2026-11-21, done 2026-11-24): a partly cloudy sky dims them a bit (less glow, a weaker reflection, slightly darker ground), fog makes them a pale disc with no reflection, and a full cover hides them (done). Dawn and dusk colors get weaker under clouds.
- [x] A cloud that drifts in front of the sun or the moon dims it while it passes (2026-11-24, `dimLightBehindClouds` in `sky/sky.js`): its reflection gets weaker by how much of the disc the cloud covers.
- [x] Cloud shadows drift over the ground (2026-11-24, `weather/cloud-shadows.js`): a faint oval under each cloud, only in sunlight.
- [x] On an overcast day, the sun, the moon, their reflection and the stars are hidden.
- [x] The temperature shows under the clock, once the weather is known.
- [x] Wind for the palm (2026-11-24): its fronds flap wider in a strong wind. The wind strength, in quarter steps, is part of the cache name of the crown.
- [x] Wind for the leafy trees (2026-11-24, `drawSwayingStrokeTree` in `drawing/trees.js`). In calm or light wind they stay in the cached land. In a strong wind, the cached land leaves them out, and each tree is drawn from its own cached picture in strips that bend more toward the top. A frame of autumn in a storm takes 3.5 ms, 2.1 ms when calm.
- [x] The weather-app repo is archived on GitHub (2026-11-23). Its live demo still works, and the devlog shows how it looked. Its city search is the start of phase 6.
- Weather that makes sense (Alp, 2026-11-23): each effect must come from where it comes from in real life.
  - [x] Lightning comes down from a storm cloud and strikes the far land at the horizon, behind the mountains. The flash stays in front of everything.
  - [x] Rain rings in the water of the joins too. They fade out toward the frozen winter lake, like the reflection.
  - [x] Birds stay away in rain, snow and storms.
  - [x] The boat stays at the lighthouse dock in a storm or in wind of 40 km/h or more.
  - [x] The chimney smoke follows the wind: further and flatter in a strong wind.
  - [x] Snow settles (2026-11-24, `addSettledSnow` in `weather/snow.js`): in a long snowfall, the ground colors of spring, summer and autumn turn toward white, up to 70% after 30 minutes. The trees keep their colors.
- [x] The widget under the clock shows the weather in words and the wind, like the old weather app: "Rain, wind 20 km/h" (2026-11-24).
- [ ] **More kinds of weather, where they really happen** (Alp, 2026-11-25). Hail: Open-Meteo gives it as a thunderstorm with hail (WMO codes 96 and 99), small white balls that bounce on the ground. Maybe also sleet (rain and snow together) and freezing rain, and a sandstorm in deserts. Each one only where it happens (see "The weather row follows the place" in phase 7).

### Phase 6: city search

- [x] Click the weather widget to open a search box (2026-11-24, `ui/city-search.js`). The Open-Meteo geocoding API finds the city. Typing does not trigger the demo keys. The widget has a tooltip, and works from the keyboard: Tab, then Enter or Space.
- [x] The camera slides to that city's season (south of the equator the seasons switch around), with its real weather and local time. The geocoding answer gives the time zone, like "Australia/Sydney", and the browser works out its offset, also in summer time (`setShownTimeZone` in `core/time.js`).
- [x] Show the name of the place the clock shows (Alp, 2026-11-23): "Oslo" by default, and the city from the search, like "Sydney, Australia: Rain, wind 19 km/h".
- [x] The name of the visitor's own place (2026-11-24, `core/geocoding.js`). BigDataCloud's free client-side API gives the name from the coordinates (no key, free for calls from the visitor's browser, fair use policy). Then Open-Meteo gives the city by that name, with its population. The coordinates are rounded to about 1 km before they are sent.
- [x] A clearer search (2026-11-24): the place name above the clock is the button, with a magnifier and a dark box on hover. The box opens right under it. While you type, it lists up to 5 matching cities with their region and country. A click picks one, Enter picks the first.
- [x] `?city=Tokyo` in the address opens a city (2026-11-24). A search does not go into the address (Alp, 2026-11-24), so a reload goes back to the own place. A search or "Back to my place" takes a ?city= from a link out of the address.
- [x] A "My place" button goes back to the visitor's own place and time zone. Since 2026-11-25 it is a house next to the place name, outside the search, shown only while a searched city shows.
- [x] Up and Down mark a city in the search list, and Enter opens the marked one (2026-11-25). Esc closes the search.
- [x] South of the equator, the moon is lit on the other side: a growing moon on the left (`isMoonLitOnRight` in `sky/moon.js`), in the sky and in the icon.

### Phase 7: city versions of the scenes

Alp, 2026-11-25: every place should look like itself, not like one loop for all places. Bergen has its rows of colorful wooden houses, Ankara has Anıtkabir, and the buildings of Ankara do not look like the buildings of Paris. See the rule "Every place looks like itself" in `CLAUDE.md`.

- [x] A place with more than about 100 000 people (from Open-Meteo's geocoding answer) gets a city look in the same season (2026-11-24, `places/skyline.js`): buildings along the far shore, in front of the far forest, with windows that glow at night. Summer keeps its open sea. Smaller places keep the nature look.
- [x] Street lights along the far shore of a big city at night (2026-11-24).
- [x] **What we know about a place.** Keep the country code, the region and the feature code of the geocoding answer with the place (Open-Meteo gives `country_code`, `admin1` and `feature_code`; "PPLC" is a capital). The start place needs the same (BigDataCloud gives the country code). Add a unit test. Done 2026-11-25: `place.city` already holds the whole answer, and the start place Oslo has these fields too. `places/place-style.js` reads them (`getCountryCode`, `getRegion`, `isCapital`) and has the one rule `pickPlaceStyle`: the city's style, then the country's, then the region's, then the general one. Tested in `tests/place-style.test.js`.
- [x] **A style for each place.** A table of building styles, picked by city, then by country, then by region, then a general style. Each style sets the wall and roof colors, the roof shapes, the window pattern, the heights and the details. First styles: Norway (wooden houses with gable roofs, white and in red, yellow and ochre), Bergen (the colorful wooden rows of Bryggen on the water), Paris (cream stone with grey roofs and balconies), Turkey (apartment blocks with balconies and red tile roofs, minarets between them), the United States (glass and stone towers), Japan (dense towers and low houses). Then more countries. Done 2026-11-25 (`places/building-styles.js`): Oslo, Bergen, Norway, France, Italy, Britain, Turkey, the United States and Japan, the regions (Nordic, the west, south and east of Europe, the Middle East, East Asia, North America) and a general style with cranes.
- [x] **Buildings with the same detail as the landmarks.** Draw the buildings in fine pixels, in the colors of their style, with roofs, ledges, balconies and windows, lit from the left. Windows that light up and go dark at night one by one. A crane or an antenna now and then. Check the speed (`npm run speed`), because the buildings are cached. Done 2026-11-25 (`places/building-pictures.js`): 7 kinds of building in fine pixels, with roofs, ledges, balconies, shutters, chimney pots, lit signs, masts with a red light and cranes. The speed is the same as before.
- [ ] **Overhead wires in Japan** (Alp, 2026-11-25): utility poles with many power lines along the streets, a well-known look of Tokyo and other Japanese cities. Part of the Japan style (`places/building-styles.js`).
- [ ] Windows that light up and go dark one by one at night. Now each window is on or off all night, because the buildings are cached.
- [ ] **Small places look like themselves too.** A small place has no skyline, but its houses can follow the country style, for example a few wooden houses on the far shore in Norway.
- [ ] **Every kind of landscape** (Alp, 2026-11-25: "we probably should make every kind of landscape for different places, we would need them eventually"). A scene for each kind of land, so the land rule below has a scene to pick: a sea coast (the beach, cliffs, the harbour), a lake (the scenes now), a river, fields and farms, a forest with no water, mountains and a valley, a desert, a savanna, a steppe and the tundra. Each one in the seasons the place has.
- [ ] **Trees that live through the year** (Alp, 2026-11-25). The trees change slowly with the real date, so in real time they change through the season: in spring the buds open, the leaves grow and the blossoms (pink, white and the other colors) open and then fall; in autumn the leaves turn and fall, fewer each week, until the trees are bare; in winter they stay bare or under snow. The date at the place and its climate set how far each step is. Each tree a bit early or late, so they do not change all at once.
- [ ] **The land fits the place too** (Alp, 2026-11-24 and 2026-11-25). Started 2026-11-25 on the branch `land-facts` (see HANDOFF.md): a grid of land facts for every 0.05 degree cell, built offline by `tools/land/build-land.py`, read by `world/land.js`. Not only the buildings: the trees, the mountains, the lake and the sea follow the place. Ås has no river and no beach, but the scene shows a sea and a beach. For example: no sea far from the coast, a lake or fields in its place, mountains only where there are mountains, palms only where palms grow, birches and pines in the north, and no gulls far from water. First find out what free data can tell this from the coordinates (near the coast, height, land cover, climate), and what it costs. Then use the same rule as the buildings (`pickPlaceStyle`).
  - [x] The land facts of the whole world (2026-11-25): for each cell of 0.05 degrees, the distance to the sea, a lake and a big river, the relief and the height, from Natural Earth, HydroLAKES and NOAA ETOPO 2022. One PNG for each block of 10 x 10 degrees in `public/land/`, read by `getLandAt` in `world/land.js`. No outside service, no login. Alp chose (2026-11-25) to skip the MODIS land cover: desert, steppe, savanna and tundra come from the climate (Köppen rules) instead.
  - [x] The mountains fit the land (2026-11-25, `getMountainShare` in `land.js`): low hills on flat land (40 m of relief or less), the full mountains from 300 m. Low hills have no snow. `?land=flat`, `hills` or `steep` for testing.
  - [x] The data credits behind an i button in the demo panel: Open-Meteo, BigDataCloud, Natural Earth, HydroLAKES, NOAA ETOPO.
  - [x] The sea beach only where the sea is 5 km away or less (2026-11-25, `isNearTheSea` in `season.js`). Inland, the summer lake in its place (`seasons/summer-lake.js`): a meadow, leafy trees, the bench, a wooden jetty and water lilies.
  - [x] Fields in summer for a place with no water near (2026-11-25, see the next item). A forest with no water is still open (see "Every kind of landscape").
  - [x] **Scene versions for every season** (Alp, 2026-11-25: "the lake doesnt show in between"). Now spring, autumn and winter all stand by a lake, so a place with no lake near still shows one in those seasons, and in the joins. Each season needs versions by the land, picked by one rule from `getLandAt`, like the summer scenes by place: by the sea (a shore, no beach outside summer), by a lake (the scenes now), by a river, and with no water (fields, a meadow or a forest up to the far mountains). The joins must work between any two versions, so the water ends in a shore where a version without water comes next. Done 2026-11-25 (`drawing/water-kinds.js`, `getWaterKind` in `land.js`): one rule picks the water of the place (the sea within 5 km, a lake within 2 km, a big river within 2 km, or none), and spring, the summer lake, autumn, the frozen lake and the park follow it. By the sea: a bay with the far shore, rocks and seaweed, open water in a snowy winter. By a river: fields, then the river. No water: fields with hedges, a road, farms and straw bales, on the size scale. Joins match the water edge too. `?land=river` for testing.
  - [ ] **Real roads and bridges** (Alp, 2026-11-25: "the background and the front should connect from time to time", "as close to the real thing as possible"). Roads between the fields with small houses along them, and where a road crosses the river or the lake, a bridge that joins the land in front to the land behind. From OpenStreetMap (free, ODbL, credited in the i panel), asked like the water near the place (`world/osm-water.js`), or built offline like the land facts. Google Maps does not allow its map data to be copied.
  - [ ] **A tractor on the farm road** (Alp, 2026-11-25), driving slowly, in the seasons when farmers work: spring, summer and autumn. It moves, so it is drawn in every frame, after the cached land.
  - [ ] A fjord or an open coast: the sea version now always shows a bay with a far shore. The sea cells around the place could tell an open coast (like Lisbon), which then shows the open sea in every season, like the beach.
  - [ ] A summer-only place with no water near still gets the bay and the harbour. Pick the more summer scenes by the water of the place too.
  - [ ] Far mountains from a wider view: the relief now looks about 9 km around the place, so Denver (140 m) gets low hills, but the Rockies stand 30 km away. Idea: a sixth layer with the highest land within about 50 km.
  - [ ] Low hills in a snowy winter: now they are bare grey rock, because they stay under the snow line. Real low hills there are white with dark forest.
- [ ] **Seasons that fit the place's climate** (Alp, 2026-11-25: "some places dont get winter, or summer"). Now the season comes only from the month (flipped south of the equator), so Singapore gets a snowy winter. Proposal: ask Open-Meteo's free climate data once per place for the mean temperature of each month, and pick the scene from it: below about 0 °C the snowy winter, above about 18 °C summer, and between them spring while it warms up and autumn while it cools down. Then Singapore is summer all year, Istanbul and Los Angeles get no snow scene, and Tromsø gets a long winter. Decided (Alp, 2026-11-25): a place shows only the seasons it really has. The Sahara has no snowy winter, not in the tour and not in the panel: the season buttons of the panel follow the shown place too. Later: a wet season and a dry season for the tropics.
  - Rule (2026-11-25, `world/climate.js`): summer is the 3 warmest months in a row, plus the months next to them at 20 °C or more. The snowy winter shows only where the coldest month is below 3 °C: the 3 coldest months, plus the months next to them below 0 °C. Between them autumn while it cools down and spring while it warms up. The 10-year means (2010-2019) come from the Open-Meteo climate API, once per place, saved in the browser. Until then the calendar rule. The fixed rule (0 °C and 18 °C) was tried on real data: Oslo, Bergen and London got no summer.
  - [x] The season of each month from the climate of the place, with tests.
  - [x] The world ring has only the seasons of the place (Alp chose new joins over a tour that goes back and forth). A place without winter: summer, autumn, spring. The join from autumn to spring is made by the shared join code, like the others (2026-11-25). Alp checked it in the tour: it works (`?climate=mild&tour=fast`).
  - [x] **Buttons stay seasons** (Alp, 2026-11-25: "summer 1 summer 2 breaks the whole like that buttons are for seasons"). Alp chose: one Summer button, and more summer scenes in the world, as other parts of the place. Done 2026-11-25: the world ring holds scenes, not seasons (`getPlaceSceneRing` in `season.js`, `getSceneRing` in `layout.js`), and each scene in `SCENES` says its season. A place with summer all year gets the beach and the bay (`seasons/bay.js`): calm water, green hills with no snow, the far forest with the skyline, a lawn with flower beds, leafy trees and a palm. The camera rests on the beach, and the tour shows the bay too. The joins with the beach work like any join next to summer.
  - [x] Slide dots for the scenes of a season (Alp, 2026-11-25: "summer 1 summer 2 didnt sound good"). Done 2026-11-25: a season button with more than one scene has a dot for each scene under it, filled for the scene in view, also during the tour. A click on a dot, or on the shown season's button or key again, slides to that scene (`?scene=`, `getRestIndex` in `camera.js`). The tooltip and the status line name the scene: "summer, bay, day".
  - [x] Near the equator, summer all year until the climate is known (2026-11-25, `getKnownOrGuessedSeasons` in `season.js`). Found when the climate API answered "429 Too Many Requests" and Singapore got the calendar's 4 seasons. Within 15 degrees of the equator the guess is summer all year. A high place there, like Quito, gets its real seasons when the answer comes.
  - [x] The harbour, a third summer scene (2026-11-25, `seasons/harbour.js`): a stone quay with coping stones and paving, a blue fishing boat and a red motor boat that bob at the edge, tied to iron bollards, crates, a coil of rope and a harbour lamp that glows at night. Across the water: hazy green hills, the far forest and the skyline. A summer-only place now has the beach, the bay and the harbour.
  - [x] The rainforest bay, a fourth summer scene (2026-11-25, `seasons/rainforest.js`): deep green jungle hills with mist on them, green water, a jungle floor with a red earth path, a big jungle tree, banana plants with broad split leaves (filled across the leaf, so a leaf that points up is as wide as one to the side), ferns and red heliconia flowers. A summer-only place now has 4 scenes, like a place with 4 seasons.
  - [x] **Green trees for the default spring** (Alp, 2026-11-25: "the pink leaves are prob better suiting for like japan"). Alp likes the plain green leafy trees of the bay. The default spring gets them in place of the cherry trees, in a lighter, fresh spring green, so spring and summer still look different. The pink cherry blossoms stay for places known for them: Japan, Korea, Washington DC (the place style picks them, see `pickPlaceStyle`). Alp, 2026-11-25: also a version of the blossom tree with cream-white flowers ("itd be cute"), where it really grows: the bird cherry ("hegg") in Norway and the rest of the Nordic countries, which blooms in clusters of cream-white flowers in late May, apple blossom (white with a hint of pink) in Hardanger, and white plum blossom in China and Korea. So the spring trees come from the place: green trees by default, cream-white bird cherry in the Nordic countries, pink cherry in Japan. Done 2026-11-25 (`SPRING_TREE_STYLES` in `seasons/spring.js`, by `pickPlaceStyle`): green trees with no petals, bird cherry in the Nordic region, cherry in Japan.
  - [ ] **More blossom trees by place:** pink cherry in Korea and Washington DC, apple blossom in Hardanger, white plum blossom in China and Korea.
  - [x] **A mild winter scene** (Alp, 2026-11-25: "or at least a mild winter scene u know"). The winter scene has deep snow and a frozen lake, which fits Oslo, but not London, Vancouver or Istanbul, where snow falls a few days a month and melts. A mild winter: open water, a thin layer of snow that melts in spots, bare trees, grey and wet. The place picks it from its climate, for example where the coldest month is above 0 °C. Done 2026-11-25 on the branch `mild-winter`: a park by open grey water with ducks, bare trees (`drawing/bare-trees.js`), a holly bush, the bench and puddles on the path. On a clear, cold night and morning, frost turns the grass white, and it melts by 11:00 (`weather/frost.js`, Alp: frost in place of snow patches). The park has no house (Alp). The rule: the coldest month above 0 °C. Test with `?climate=wet&season=winter`.
  - [ ] Credit Open-Meteo on the page too (CC BY 4.0, free only for non-commercial use), when the page goes online. The README has the credit.
  - [x] Pick the summer scenes by place (Alp, 2026-11-25: "adjust it based on the place"): for example the harbour only for a big city, and the rainforest only in a wet tropical climate. Done 2026-11-25 (`MORE_SUMMER_SCENES` in `season.js`): the harbour only in a big city, the rainforest only where every month is warm and wet (Köppen Af and Am, from the monthly rain, now part of the climate request). A dry tropical place like Niamey gets the beach and the bay.
  - [ ] A dry tropical scene (a savanna or a desert coast) for a hot place with a long dry season, like Niamey or Darwin, in place of the rainforest (see "Every kind of landscape").
  - [ ] Later maybe a 4th scene for a place with 3 seasons, like Istanbul.
  - [ ] A place with winter all year keeps one scene, and the camera stands still. Only inner Antarctica and Greenland have that, with no city.
  - [x] **Accurate for the whole world** (Alp, 2026-11-25: "i want it all of the world to be accurate"). Done 2026-11-25: the page asks ERA5 from the historical API, 2010-2019, with the place at 2 decimals (`climate.js`). Findings of 2026-11-25:
    - The climate API (`climate-api.open-meteo.com`, model `EC_Earth3P_HR`) is a climate model, a simulation, not measurements. It is often 1-2 °C off: Oslo's November is 0.2 °C in the model and 2.5 °C in ERA5.
    - ERA5 (weather data rebuilt from real measurements) is in Open-Meteo's historical API (`archive-api.open-meteo.com/v1/archive`, `daily=temperature_2m_mean,snowfall_sum`). Istanbul in January: ERA5 6.0 °C, model 6.5 °C, the Kireçburnu station 5.9 °C (1991-2020, Wikipedia "Climate of Istanbul").
    - Both are wrong for Tromsø: about -8.7 °C in January, the town's station -3.0 °C. The cause is the rounding of the place (see the test below).
    - 10 years of daily data is a heavy request: after about 12 such requests Open-Meteo answered "429 Too Many Requests". One request per place and the saved answer are fine for visitors, but a test of many cities must go slowly.
    - Test of 2026-11-25: 22 cities against station normals 1991-2020 (Wikipedia climate boxes, from the national weather office or NOAA). Sources, all 2010-2019, at the place rounded to 0.1 degree like the page: A the climate API (`EC_Earth3P_HR`), B ERA5 (`models=era5`), C ERA5-Land (`era5_land`), D the archive API with no model (best match). The numbers are the mean error of the 12 months in °C. The last column names the sources where `pickSeasonOfEachMonth` gives other seasons than on the station means.

      | City | Station | A | B | C | D | Other seasons |
      | --- | --- | --- | --- | --- | --- | --- |
      | Oslo | Blindern, Met Norway | 1.7 | 0.5 | 1.1 | 0.9 | A, C |
      | Tromsø | Tromsø, Met Norway | 6.3 | 4.1 | 6.0 | 5.8 | A, B, C, D |
      | Reykjavik | Reykjavík, IMO | 0.8 | 1.0 | 0.6 | 0.5 | A |
      | Moscow | VDNKh, Pogoda.ru.net | 0.9 | 0.7 | 1.0 | 1.0 | B, D |
      | London | Greenwich Park, Met Office | 1.4 | 0.7 | 1.1 | 1.1 | A |
      | Istanbul | Kireçburnu, TSMS | 1.0 | 1.5 | 1.0 | 0.9 | - |
      | Ankara | Keçiören, TSMS | 0.5 | 0.8 | 0.5 | 0.4 | B, C, D |
      | New York | Central Park, NOAA | 1.1 | 0.5 | 1.0 | 1.0 | - |
      | Vancouver | Airport, ECCC | 0.9 | 0.8 | 0.6 | 0.4 | A, C, D |
      | Tokyo | Kitanomaru, JMA | 1.1 | 0.5 | 0.8 | 0.8 | - |
      | Singapore | Changi, NEA | 0.6 | 0.3 | 0.7 | 0.7 | - |
      | Mumbai | Colaba, IMD | 1.2 | 1.2 | 1.3 | 1.3 | - |
      | Nairobi | Airport (1615 m), DWD | 1.1 | 0.7 | 1.1 | 1.1 | A, B, C, D |
      | Quito | Old airport, WMO | 1.4 | 0.4 | 1.5 | 1.5 | - |
      | Denver | Central Park, NOAA | 1.5 | 0.6 | 1.7 | 1.6 | - |
      | Riyadh | Riyadh Old, NOAA | 0.9 | 0.3 | 0.7 | 0.6 | - |
      | Dubai | Airport, NOAA | 0.4 | 0.4 | 0.3 | 0.4 | B |
      | Lima | Campo de Marte, SENAMHI | 1.2 | 1.1 | 0.8 | 0.5 | A, B |
      | Sydney | Observatory Hill, BoM | 0.9 | 0.8 | 0.6 | 0.8 | A, C, D |
      | Buenos Aires | Central Observatory, SMN | 1.0 | 0.5 | 0.6 | 0.6 | A |
      | Cape Town | Airport, NOAA | 0.2 | 0.2 | 0.1 | 0.1 | A |
      | Nuuk | Nuuk, DMI | 2.6 | 1.7 | 3.3 | 2.9 | A, B, C, D |
      | **Mean** (without Tromsø) | | 1.30 (1.06) | **0.88 (0.72)** | 1.20 (0.97) | 1.14 (0.92) | A 11, B 7, C 7, D 7 cities |

    - ERA5 (B) is the best. It has the smallest mean error, and almost no bias (-0.03 °C without Tromsø). A, C and D are about 0.6-0.7 °C too cold on average. C and D are good on flat coasts (Cape Town, Vancouver, Lima), but 1-2 °C too cold in mountain cities (Quito, Denver, Nairobi).
    - Tromsø is wrong because of the rounding, not the data. 69.6, 19.0 is on the mountain east of the town, at 699 m, and Open-Meteo corrects the temperature to the height of the point. With 2 decimals (69.65, 18.96, 9 m), ERA5 is 1.3 °C off and gives the station's seasons. Nairobi also gets the station's seasons with 2 decimals (0.3 °C off). Other cities change by 0.5 °C or less.
    - Most other changed seasons are months within 0.5 °C of a limit of the rule: Ankara September 19.6 °C (summer from 20 °C), Dubai January 19.9 °C, Moscow November -0.5 °C, Nuuk October 0.2 °C. No source fixes these. Still off with every source: Nuuk (ERA5 3.9 °C too cold in May) and Mumbai (1.2 °C too cold).
    - Recommendation: ERA5. `archive-api.open-meteo.com/v1/archive`, `models=era5`, `daily=temperature_2m_mean,snowfall_sum`, 2010-2019, with the place at 2 decimals (request and saved key). The request is 3,652 days x 2 variables, about 70 KB before compression. Open-Meteo counts it as 52 calls (78 since 2026-11-25, when the rain was added for the rainforest rule). The free limit is 600 calls a minute, 5,000 an hour and 10,000 a day for each visitor's IP, so about 90 new places an hour. No API key. Free only for non-commercial use, with credit to Open-Meteo (CC BY 4.0) and Copernicus for ERA5. A portfolio is non-commercial. 5 years (2015-2019) halve the cost if needed.
  - [x] **Snow makes winter** (Alp, 2026-11-25: "if a place gets snow then its winter for sure"). Done 2026-11-25 (`markSnowWinter` in `climate.js`): a day with 0.2 cm of snow or more is a snow day, snow you can see fall. A month with 1 snow day or more on average is winter, for every place (Alp: "if snow litterally falling from the air i think its unfair to not show like snow"). Winter starts from the snowiest month, takes the months between it and the coldest month, and grows to the snowy or freezing months next to it, but never touches summer. Result for the 22 cities: Istanbul, London, Ankara and Vancouver December to February, Tokyo January and February, Oslo November to March, New York November to March, Denver, Moscow, Reykjavik, Tromsø and Nuuk October to April, the warm cities none. A stricter rule, snow in that month in most years, gave Vancouver no winter, so it was dropped. Istanbul gets snow most years, but its coldest month is 6.5 °C, so the rule gives it no winter now. Ask the climate API for the snowfall too (`snowfall_sum`, in the same request), and make the months with real snow winter. Then Istanbul gets a short winter. First check real data for a few places (Istanbul, London, Rome, Los Angeles, Tokyo): how much snow in a month counts. Then look at the whole season rule again, so it is one clear idea: winter where snow falls, summer in the warmest months, spring and autumn between them. First numbers (ERA5, 2010-2019, mean days a month with 1 cm of snow or more): Istanbul Jan 4.0, Feb 1.9, Mar 0.4, Dec 1.3. London Jan 1.3, Feb 0.9, Dec 0.6. Oslo Jan 7.0, Feb 4.3, Mar 1.8, Nov 1.0, Dec 2.6. Tromsø Oct 2.4 to Apr 5.0. Rome, Los Angeles and Singapore none. A first idea: a month with 1 snow day or more on average is winter. It gives Istanbul December to February (what Alp found online), but London only January. Decide it with Alp.
    - All 22 test cities (2026-11-25, ERA5, 2010-2019, mean days a month with 1 cm of snow or more). 1 or more: Oslo November to March (January 7.7), Reykjavik October to April, Moscow October to April, Denver October to April, New York December to March, Nuuk October to May, Tromsø October to May (but the point is at 699 m), Istanbul December to February, London only January (1.1), Ankara only January (1.5), Tokyo only February (1.9). Below 1 in every month: Vancouver (February 0.9). No snow: Singapore, Mumbai, Nairobi, Quito, Riyadh, Dubai, Lima, Sydney, Buenos Aires, Cape Town.
    - Against the stations: ERA5's days with 1 cm match New York's station days with 0.25 cm (January 3.1 and 3.7, February 3.9 and 3.2, December 2.2 and 2.1). ERA5 gives fewer days than the stations in Istanbul (March 0.4, station 2.9 with 0.1 cm), Vancouver and Denver. Most stations count any snow, so their numbers are higher (Moscow January 25, Reykjavik January 12).
    - Ankara's temperature already gives winter from December to February, but snow only in January. So snow must add winter months, never take them away.
    - Take the snow from ERA5. ERA5-Land has no snowfall in Open-Meteo, and best match gives too much snow where it is too cold (Vancouver 4-6 days a month from December to March).
  - [x] **The weather row follows the place** (Alp, 2026-11-25: "in singapore does it snow?"). Done 2026-11-25 (`isWeatherPossibleWith` in `climate.js`). The panel shows only the weather that can happen there: no Snow button where the coldest month is 10 °C or warmer (Singapore, Sydney, Cairo), and no Rain or Storm where no month thaws. A test weather from the address that cannot happen there shows the real weather, and a picked one goes back to Real after a search. The page now keeps the month means of the place, not only the seasons.
    - [x] The Snow button follows the real snow days (2026-11-25): snow shows where it falls once in the 10 years or more. The 10 °C rule stays only for the test climates.
  - [x] The season buttons of the panel follow the place (2026-11-25). A season the place does not have has no button, and its key does nothing. A season button moves the date to the middle month of that season at the place. A picked season that a new place does not have goes back to the real season.
  - [ ] Check the climate on the real page with a few searched cities (the screenshot tool has no network).
- [ ] **Every known place has a few houses at least.** Alp, 2026-11-25: a place that the geocoding API knows has people, so it gets a few tiny houses, like the ones by the lighthouse and the pier. More people, more houses: a village gets a small group, a town gets more, and a city over 100 000 gets the skyline. The houses use the style of the place (`pickPlaceStyle`). Only a place with no name (only the coordinates) keeps the plain nature look. Alp, 2026-11-25: for a place under 100 000 people, the little houses stand on the far shore and in front too, for a village feel. This is not the mild winter park, which has no house.

### Phase 8: landmarks for famous places

- [x] A small drawing for each city on a short list (2026-11-24, `LANDMARKS` in `places/skyline.js`): the Eiffel Tower in Paris, the Opera House in Sydney, the Opera House in Oslo and a mosque in Istanbul. All drawn in code, in our own style. They stand right of the lake, with no other building on their spot.
- [x] 4 more landmarks (2026-11-24): Big Ben in London, the Empire State Building in New York, Tokyo Tower and the Colosseum in Rome.
- [x] More detail in the 8 landmarks (2026-11-25): fine pixels, their own colors, light from the left.
- [x] A ferry in Sydney (2026-11-25, `world/ferry.js`): it sails along the far shore in front of the Opera House and back. Only on open water (spring and autumn).
- [ ] **A landmark for every capital.** The full list, with what is done, is in [docs/places.md](docs/places.md) (Alp, 2026-11-25: one landmark for most places, a few for the most famous, not too many). Also easter eggs there, like a mirage in the Sahara. First the capitals of Norway and Turkey (Oslo is done, Ankara is done: Anıtkabir with a Turkish flag, 2026-11-25), then the capitals of Europe, then the rest. The capital comes from the feature code (phase 7).
- [ ] **Landmarks for the best-known places**, also when they are not capitals: Bergen (Bryggen) and the most visited cities.
- [x] Cappadocia (2026-11-25): every place in the province of Nevşehir, also a small town like Göreme, gets the rock chimneys (`AREA_LANDMARKS` in `places/skyline.js`). Hot-air balloons fly over them at sunrise, only in calm, dry weather with few clouds, like the real flights (`places/balloons.js`). They rise from behind the land, drift with the wind and land behind it again, about 1.5 hours after sunrise.
- [ ] **Famous bridges** (Alp, 2026-11-25). A bridge spans the water, so it can cross the lake or the sea in the scene, with the water and the reflection under it. First: the Golden Gate Bridge in San Francisco (red, with 2 tall towers and long cables), and the 3 bridges over the Bosphorus in Istanbul (the 15 July Martyrs Bridge, the Fatih Sultan Mehmet Bridge and the Yavuz Sultan Selim Bridge), with lights on the cables at night. Then more: Tower Bridge in London, the Sydney Harbour Bridge next to the Opera House, and the Brooklyn Bridge in New York. Check how it looks in each season: over the ice in winter and over the open sea in summer.
- [x] **A place can have more than one landmark** (Alp, 2026-11-25), to show the soul of the city: 1, 2 for a well-known city, up to 3 for a city like Paris (`PLACE_LANDMARKS` in `places/skyline.js`). They stand left to right from the first spot, with the city between them. First: Atakule next to Anıtkabir in Ankara.
- [ ] **Landmarks where they really stand** (Alp, 2026-11-25). Now the landmarks of a place stand side by side from one spot. Put each one where it is on the real map, seen from one view: apart, some further back or on a hill. Example: Atakule stands on the Çankaya hill, south of Anıtkabir, not next to it. Check the real map for each place before drawing it.
- [x] Mosques, churches and temples come only as a landmark, not in the streets of a style (Alp, 2026-11-25), so a city is not full of them.
- [ ] A landmark can be more than one building: a row of houses (Bergen), things in the sky (balloons) or on the water (the ferry). Let a landmark have parts that move, drawn in each frame, and parts that stay still, cached.

### Phase 9: run on every screen

One web app works on all screens, so the shared base comes first.

- Shared base:
  - [x] Online on GitHub Pages (2026-12-02): [alp-isik.github.io/pixel-window](https://alp-isik.github.io/pixel-window/). `.github/workflows/deploy-pages.yml` builds it in one job and publishes it in a second job, on each push to `main` (2 jobs since 2026-12-04, because the deploy sometimes found no files when both ran in one job).
  - [x] A web app manifest (a small file with the app's name, icon and full-screen mode) and the Apple meta tags, so a browser can install the clock as an app (2026-11-24, `public/manifest.webmanifest`). The icons were a square of the winter night at first. Now they are a pixel picture (see "A symbol for the website").
  - [x] Fit any screen shape (2026-11-21): wide screens show the whole scene as before. A screen held upright shows the middle (clock, lake and moon), with a small "Rotate for the full view" hint that can be closed. The clock, the demo panel and the edit bar fit on a phone and a tablet. Screenshot cases for an upright phone, an upright tablet and a phone on its side.
  - [x] Keep the screen on with the Screen Wake Lock API (2026-11-24, `ui/wake-lock.js`), only when the clock runs as an installed app, so a normal tab does not stop the computer from sleeping.
  - [x] Check the speed on slow devices (2026-11-24): `npm run speed -- --slow` runs the processor 4 times slower. A still season takes 10 to 21 ms per frame, fine at 12 frames per second (83 ms each). A join takes 30 to 53 ms, too slow for 60 frames per second in a slide, so on a slow device a slide draws 30 frames per second (`SLOW_DRAWING_MS` in `main.js`).
  - [ ] Check the battery use on a real phone or tablet.
  - [ ] **The panel hides by itself** (Alp, 2026-11-25), so the clock works as a widget or a wallpaper and the panel does not block it. Every visitor still sees the panel in a normal tab, to tinker. It hides when the page runs as an installed app (full screen, no browser bars), or after a few seconds with no mouse or touch, and comes back on a move or a tap. `?panel=off` and the H key stay.
- [ ] iPad: "Add to Home Screen" in Safari opens it full screen. iPadOS cannot use a web page as the wallpaper or as a widget.
- [ ] PC: install it as an app from Chrome or Edge, in a small window with no browser bars. Keep it on top with PowerToys "Always On Top", or use it as the wallpaper with Lively Wallpaper (a free Windows app that shows a web page as the wallpaper).
- [ ] A small screen-only device: a Raspberry Pi with a small screen, or an old phone, that opens the clock full screen when it starts (kiosk mode).

## Small items

- [ ] **A tree swing** (Alp, 2026-12-02). A swing that hangs from a strong branch of a leafy tree. Open: which season and scene, and whether a kid uses it.

- [ ] **A shorter plan and a split devlog** (Alp, 2026-11-30). This plan is 72 KB and the devlog is 61 KB, too long to read in one go. Take the done items out of the plan (check first that the devlog has them), and move the old devlog entries to their own files in `devlog/`.
- [x] **The demo panel for every visitor** (Alp, 2026-11-25: "i think we could make the current demo to be the actual page"). The panel shows without `?demo`. Hide is remembered in the browser, and Demo in the corner brings it back. The Edit button and the E key work only with `?edit`. `?panel=off` leaves it out for the tools.
- [ ] **Time and units in the visitor's own style** (Alp, 2026-11-25). Now the clock is 24 hours, and the weather line is °C and km/h, like en-GB, for everyone. Follow the visitor's own browser language (`navigator.language`, with `Intl.DateTimeFormat` for 12 or 24 hours): a visitor from the US gets 3:45 PM, °F and mph, and a visitor from Norway gets 15:45, °C and km/h. It follows the visitor, not the searched city: a person in the US who looks at Oslo still reads °F. Maybe a small switch in the panel later. Check that 12-hour time with AM and PM fits the pixel clock.
- [x] Speed (2026-11-21): a frame took 11 to 18 ms, now about 2 to 4 ms (`tools/speed/time-frames.js`). The 2 joins beside a season were drawn while off the screen, and their margins never show. The palm's crown is cached at 48 moments of its sway loop.
- [x] Winter pines in a pixel-art style: narrow cone, sloped strokes with light patches and dark tips, a spire, bark lines, and snow in its own colors.
- [x] Far pines in the same style as the big ones.
- [ ] Pines: get closer to the reference picture. It has more light teal, and its strokes are less regular. Compare side by side (`devlog/images/09-pines-compare.png`).
- [x] Pines: the 3 greens, with the teal of the picture as one of them (2026-11-23, from a review of the winter trees). The teal test is gone.
- [x] Far pines: smaller (7 to 16 steps), slimmer, a bit further apart, snow on about half the tiers, and a slimmer, softer shore band.
- [x] Front pines: light branch tips, a smaller dark core, fewer and bigger snow lumps, and pines further back a little paler.
- Next from the review of the winter trees (2026-11-23):
  - [x] Vary the space between the tiers (3 to 5 steps) and the branch lengths, so a pine does not look like stacked plates (`getPineTiers`, 2026-11-24).
  - [x] Trunks in browns near the cabin logs, not the pinkish brown (2026-11-24).
  - [x] A blue snow shadow at the foot of each big pine (2026-11-24, `drawPineFootShadow`).
  - [x] Wider pines (branches 0.38 to 0.40 of the height, now 0.32) and 3 different heights for the big pines on the right. This changes Alp's layout, so ask him first. Done 2026-11-25 (Alp: try it): branches 0.39 of the height, and big pines 5 and 6 are 50 and 66 steps tall (were 56 and 58). The compare picture is in the devlog (entry 28).
- [x] A better autumn bench (2026-11-21): 2 wooden slats with a light top edge, the seat's edge, dark iron ends with armrests and feet, and a few fallen leaves.
- [x] By the lighthouse: a keeper's cottage with a window that glows at night, and a small dock where the boat moors.
- [x] CI (2026-11-24, `.github/workflows/test.yml`): GitHub runs the unit tests and the build on every push.
- [x] Unit tests with Vitest (MIT) in jsdom (MIT), 2026-11-24: `npm test` checks the moon phase, the shown time zone (also summer time and half hours), sunrise and sunset in Oslo, the season north and south, settled snow, the weather retry and the join details. 17 tests.
- [x] The screenshot tool freezes the date too (2026-11-23): 2026-11-21, or `?date=` for a case. Before, the date was the real date, so the moon phase and the sun times of the join shots changed from day to day.
- [x] Speed: a frame of a join takes 7 to 9 ms, a season 2 to 4 ms (`tools/speed/time-frames.js`, 2026-11-23). Found out why (2026-11-24, with Chrome's profiler): about 70% of a join frame is `drawImage`, the copies of layers onto other canvases. A join view copies the sky, 2 parts of seasons and the join, and the join is put together from 2 faded layers in each frame. The tools run Chrome without the graphics card, so all copies run on the processor. Copying only the part of a layer that shows gave no gain, because the browser already skips what is off the screen. In a normal browser with a graphics card, the copies are much cheaper, so this is fine for now.
- [x] The screenshot tool uses Playwright (`playwright-core`, Apache 2.0) since 2026-11-24. It takes 12 seconds, not 39.
- [x] The screenshot tool is steady (2026-11-24): 3 runs in a row gave the same pixels in all 54 shots. 3 causes: the first frame could come before the camera moved, the graphics card drew the faded joins a bit differently each time, and the join trees took their random leaves at their first drawing.
- [x] The speed tool uses Playwright and Vite too, through the same helper as the screenshot tool (`tools/test-browser.js`).
- [x] The code is ES modules, run with Vite (2026-11-24): `npm start`, `npm run build`, and VS Code tasks. All 54 screenshots had the same pixels before and after the move.
- [x] The page is black behind the scene, so a broken or slow page is not white.
- [x] Live Server ignores the screenshot folder, so the screenshot tool does not reload an open page 54 times.
- [x] `tools/resize-chrome-max-detail.ps1` makes the page in the open Chrome window as big as the screen allows, sharp, in the middle of the screen.
- [x] A short GIF at the top of the README (2026-11-24): 10 seconds once around the world (`media/tour.gif`, 2.7 MB). `npm run gif` makes it again: `tools/gif/take-gif-frames.js` takes the frames from the frozen test page, and `tools/gif/make-gif.py` puts them together with Pillow, so no ffmpeg is needed.
- [x] A pixel font for the time and the temperature (2026-11-24, `ui/pixel-font.js`): bold 5 x 7 digits drawn in code, with the hard shadow. The clock has one canvas pixel per grid step, the temperature one per fine pixel.
- [ ] Pixel art for the rest of the indicators (idea from Alp, 2026-11-21). The time, the place and the weather use the pixel font now (2026-11-24). Pixel frames for the demo panel, the edit bar and the city search (2026-11-24): stepped corners and a light line one fine pixel wide inside (`--pixel-corners` in `styles.css`). Still open: maybe pixel buttons, and the pixel font in the panels.
- [ ] A plane in the colors of the local flag carrier (the country's main airline), for example SAS in Norway. Only the colors, in our own drawing, no logo. Wait until the look of the scenes is right.

## Parked ideas

- [ ] **ASCII mode** (Alp, 2026-11-30): a switch in the demo panel that shows the whole scene as text characters. Draw the scene as now, then turn the finished frame into characters as the last step, so no season, tree or landmark changes. Each character takes the color and the brightness of its spot. Build the converter as its own module with no Pixel Window code in it, so other apps can reuse the switch ("ASCII switch" in `context/project-ideas.md` in claude-config). The clock stays in the pixel font, so it stays easy to read. First step: one still scene, to pick the size of the characters. Check `npm run speed` before and after.
- [ ] **Better effects with pixelfx** (Alp, 2026-11-30; [patch-gg/pixelfx](https://github.com/patch-gg/pixelfx), MIT): 244 pixel art effects in plain JavaScript, with weather and nature in the list. Use it to see how a good effect moves, for the rain, the snow, the thunder, the leaves, the butterflies and the puddles. Try one first: the thunder. The style must still match ours. If its code is copied, keep its MIT license text with it.
- [ ] **2.5D** (Alp, 2026-12-04: "maybe make pixel window 2.5D?"). Open: what 2.5D means here, for example layers that move at different speeds (parallax) or sprite stacking (flat slices stacked to look 3D). Risk: it touches every drawing. First step: one test scene.
- [ ] **Pixel-verse** (Alp, 2026-12-07: "a pixel world, even a pixel universe"): zoom out from the scene to the whole Earth, then the solar system, the galaxy and black holes, all in pixel art. Later maybe a timelapse of the universe. Inspiration: a reel by ccucarol on Instagram ("Human Surplus Value | On Math"): Earth at night from space, glowing orange city dots, thin orbit lines, and a pixel font timeline of years. Take the mood, not the art. Open: a mode of Pixel Window or its own app, and if it can earn money (Google Earth shows the real Earth, but it is no art piece and no simulation). Risk: very big scope. First step: one zoom out from the scene to a pixel Earth at night, with the real day and night line.
- [ ] **Turn it into a game** (Alp, 2026-12-07). Open: what the player does and what the goal is. Note: it is a web page already (GitHub Pages), so no port is needed. Engine (2026-12-07): stay in plain JavaScript and canvas until the game is defined. Why: a 320 x 180 pixel world is light for a browser, a game engine means a full rewrite in a new language, and JavaScript fits the full-stack job goal. Look again if the game needs heavy physics or 3D: then Phaser (MIT, JavaScript, web) or Godot (MIT, exports to the web).
- [x] A shooting star every 23 seconds on clear nights (2026-11-24, `drawShootingStar` in `sky/sky.js`).
- [x] Northern lights on clear winter nights (2026-11-24, `sky/northern-lights.js`). Clouds hide them like the stars.
- [x] Little animals (2026-11-24, `life/animals.js`): a mother duck and 2 ducklings swim across the autumn lake, and fireflies blink over the summer beach at night.
- [x] A deer in the winter snow (2026-11-24, `makeDeerModel` in `life/animals.js`). It grazes, and lifts its head for 3 seconds in every 12. It is a model, so it can be dragged in the edit mode.

## Decisions

- 2x detail, not 3x: at 3x the leaf dabs get too small and the trees look smooth, not painted. To try again, change `PIXELS_PER_STEP` and make the leaf dabs bigger.
- If pixel art stops working for the look, the fallback is a painted style at screen size (no pixels).
- The stack is plain HTML, CSS and JavaScript with a canvas (2026-11-18). When the files got long, the fix was to split them by topic, not a new stack. 2026-11-24: Vite (MIT): a dev server (`npm run dev`) and `import`/`export` between the files, in place of 40 script tags in a fixed order. No React: it does not help with drawing on a canvas. The cost: the page no longer opens as a file. A `.vscode` task can start the dev server.
- 2026-11-25: every place looks like itself. One rule picks the style: the city, then the country, then the region, then a general style (`pickPlaceStyle`). Religious buildings only as landmarks.
- 2026-11-25: the page stays in English only (Alp). More languages would be a lot of work for little gain. The time and the units still follow the visitor (see "Small items").
- 2026-11-18: cut-outs of paintings in the scene were tried. They clashed with the drawn pixel scene, so everything is drawn in code.

## Inspiration

- The beach at the end of Katana Zero: the mood for the summer scene. Own art, not a copy.
- Tree drawings by an artist on Instagram: the stroke style for trees, pines, palms, clouds and grass. The scene no longer looks like their work.
- The reference pictures are not in the repo or its git history, because they are someone else's art. `.gitignore` keeps the `inspo/` folder out of git, so it is only on the PC where it was saved (the desktop or the laptop, from 2026-12-07). In it: 241 tree and plant pictures from the Instagram artist (from `inspo.zip`, also in a chat on claude.ai), `reels/` (the ccucarol reel for Pixel-verse, with sound), and `wild-n-chill/` (10 Steam screenshots and 2 trailers with sound; links in `sources.txt` and `trailers.txt`).
