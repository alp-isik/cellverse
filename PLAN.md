# Plan

Checklist for the clock. `[x]` is done, `[ ]` is still to do. What the app does now is in the [README](README.md). The history with screenshots is in the [devlog](devlog/README.md). The rules for the look, the notes on the code and how to test are in [CLAUDE.md](CLAUDE.md).

Last update: 2026-11-25.

## Now

Last session: 2026-11-25: the 8 landmarks drawn again in fine pixels with their own colors, a ferry in Sydney, Up and Down in the city search, and no snow gap on top of the pine trunks. Alp loved the new landmarks. All of it is committed.

- Waiting for Alp: GitHub Pages needs the repo to be public (or a paid plan). The workflow is ready.
- Next, in this order:
  1. **Every place looks like itself** (phase 7 and 8): first the place data and the style table, then buildings with the same detail as the landmarks, then Norway and Turkey (Bergen, Ankara, Cappadocia).
  2. The rest of Alp's feedback of 2026-11-24, late evening (the section below). Also "Winter trees: a bit more work".
  3. Put it online on GitHub Pages (phase 9, shared base), so the clock has a web address for the CV and the portfolio.
- `main` holds the working version. Start a short branch for each feature, and delete it after its merge.

## Feedback from Alp, 2026-11-24

Alp liked: the snow that settles on the ground, the cloud shadows, the little animals and the people, the shooting stars, and many of the other details of the session. Keep them.

- [x] **Sizes that make sense.** Many parts have sizes that do not fit each other. The people are too small next to the bench. Make a size table for the front of the scene (for example: a person, a bench, a deer, a duck, a boat, a cottage, a tree, a building), with one scale (how many grid steps is one meter at the front, and less further back), and fit every part to it. Nothing huge or tiny without a reason. Done 2026-11-24: one scale in `drawing/sizes.js` and the size table below. The people are about 2x bigger, the bench half its size, the deer 2x bigger, and the ducks smaller and nearer the shore.
- [x] **A place name at all times.** Every place has a name now (2026-11-24): Oslo, a searched city, and the visitor's own place from the reverse geocoding item in phase 6, or its coordinates without the network. It shows above the clock, also while there is no weather.
- [x] **Clock and weather layout:** the place name above the clock, the clock, and the weather under it (2026-11-24).
- [x] **One font with a clear size order.** A proper pixel font for the clock and for the text (place, temperature, weather, wind): the clock big, all the rest one smaller size. The pixel font is merged (Alp: it fits the theme, needs a bit of work). Now the temperature is bigger than the weather words, which is confusing. Done 2026-11-24: a full font drawn in code, with letters and accents. The clock is bold and big, all other text is regular, 1 font pixel per fine pixel.
- [x] **The sun or moon under the clock lines up with the text.** The icon in front of the temperature (`#weather-icon`) sits outside the line of the text, a bit lower. Put it on the same line as the letters, with the same height. Done 2026-11-24: the icons are 7 pixels tall, like a capital letter, and their top lines up with the top of the letters.
- [x] **The README GIF shows the weather line.** Done 2026-11-24: `?temperature=` gives a test temperature, and the GIF uses `?weather=clear&temperature=14`. The real app shows the weather under the clock from the start. The GIF tool has no network, so it gets no weather and the line stays hidden. Give the GIF a fixed test weather with a temperature and wind (for example `?weather=clear` and a test temperature), so the GIF looks like the real app. Then make the GIF again.
- [x] **The skyline must follow the same rule everywhere** (2026-11-24, `showSkylineForCity` in `drawing/skyline.js`: Oslo at the start, the visitor's own place and a searched city all get it at 100 000 people or more). The look comes from the place the same way at the start and after a search.
- [x] **Clearer landmarks.** Now they are hard to tell apart. Draw them bigger, cleaner and easy to know at a glance. Done 2026-11-24: all 8 are drawn again, 1 grid step per pixel, with a lit side and windows. The towers are about 1.4x taller. Big Ben has its clock face and Parliament, Tokyo Tower its red and white bands, the Sydney Opera House its white shells, and the Colosseum its tiers of arches.
- [x] Landmarks, next: the Eiffel Tower is dark on the dark mountain, and the far trees show through its legs. Give it more contrast (2026-11-24: it is bronze now).
- [x] The Colosseum could show its round shape (2026-11-24): warm stone, wide arches, and shaded ends where the wall curves away.
- [x] **Northern lights only where they are seen** (`isAuroraPlace`, 55 degrees or more from the equator). They show near the poles: high in the north (and the southern lights high in the south), not at the latitude of Paris or Sydney. Show them only at a high latitude (about 55 degrees or more from the equator), on dark clear nights.
- [x] **A real aurora belt.** Done 2026-11-24: one belt that bends across the sky, with thin rays one fine pixel wide. Each ray flickers at its own slow pace, and the folds of the ribbon are brighter. Now the northern lights are separate pieces. Make them one connected belt across the sky, like a curtain or a ribbon that bends, with thin rays going up. It flickers a little: the rays and the brightness change slowly, like the real thing. Realistic, but in pixel style on the scene's grid.
- [x] **Paths for the people:** a small path or sidewalk at the front of each season, where they walk. Done 2026-11-24 (`drawing/walk-path.js`): a dirt path in spring and autumn, a wooden boardwalk on the summer sand, and trodden snow in winter. It goes on into the joins, and settled snow turns it white.
- [x] **People and animals follow the weather and the time.** Done 2026-11-24: in a storm or a wind of 40 km/h or more (`isTooStormyToBeOut` in `wind.js`), the people, the ducks, the deer, the hare and the fox stay home, like the boat. In the rain, 2 groups walk, with umbrellas. By day 4 groups walk, from 20:00 and before 07:00 only 1, and from 23:00 to 05:00 no one. The ducks sleep at night, the butterflies and the gulls fly only on dry days, and at night a fox walks the snow in place of the hare. Now the people stay home in the rain and the fireflies hide, but the ducks and the deer stay out in any weather, and the people walk at night like by day. In a storm, snowstorm or heavy rain, everyone goes away: the people, the ducks, the deer and the birds. At night, fewer people walk, and late at night almost none. Night animals can show instead, like the fireflies (true to nature).
- [x] **More little animals.** Ideas: gulls over the summer sea, a squirrel in autumn, a fox or a hare and their tracks in winter, more butterflies in spring, a fish that jumps in the lake. Done 2026-11-24: 3 gulls, a fish that jumps in the spring and autumn lakes, a brown hare by day and a red fox at night with tracks in the snow, and 3 butterflies in spring. And a squirrel in autumn.
- [x] A squirrel in autumn (2026-11-24): it runs along the hill between 2 birches, sits up and looks around, and runs back. By day, when it is dry.
- [ ] Later: the squirrel runs up a birch.
- [x] The deer is drawn again in fine pixels at its real size (2026-11-24), with a darker back, an eye and dark hooves.
- [x] People walk in front of the big front trees at the edges (base at y 182), because the camera draws them after the scene. Draw them between the ground and the front trees. Done 2026-11-24 (`drawPartsInFrontOfPeople` in `people.js`): the parts that stand below the path are drawn again over the people, in a strip from head height down. A flat part, like the cabin path, has `isFlat`, so the people walk over it.
- [x] People walk only in the seasons, so in a slide or the tour they vanish at a season's edge. Let them walk on into the joins ("Nothing vanishes in view"). Done 2026-11-24: each join draws the people of both its seasons. A person still goes out of view where the join meets the next season, behind its ground.
- [x] New idea (2026-11-24): puddles on the dirt paths of spring and autumn in the rain (`drawPuddles` in `walk-path.js`).
- [x] New idea (2026-11-24): the people's breath shows as a small white cloud when it is below 3 degrees C (in winter when the temperature is not known).
- [x] New idea: low path lights along the paths of spring and autumn, about 0.8 m tall, that glow at night. True to nature for a park. Done 2026-11-24 (`drawPathLights` in `walk-path.js`): 6 posts, a warm lamp and a pool of light on the path at night.
- [x] **The screen size that shows everything** (2026-11-24): `tools/resize-chrome-max-detail.ps1` makes the page as big as the screen allows, with a whole number of real pixels per canvas pixel: 3200 x 1800 on Alp's 4K screen, 5 per canvas pixel, with the window taller by the browser bars. F11 gives 6. The scene is 16:9 (320 x 180 steps), so a 16:9 page shows all of it. A window with tabs and an address bar is wider than 16:9 and cuts off the top and the bottom, so F11 or this script.
- [ ] **Winter trees:** a bit more work. They are getting better. 2026-11-25 (Alp: the dark triangles behind the branches do not look nice): the branch tiers of the big pines are closer (2 to 3.5 steps apart, were 3 to 5), so more branches cover the dark core. The dark core also ends at the lowest branches now (`getPineCrownBottomY`), so its wide flat bottom no longer shows under them. The snow is remade (Alp: it looked illogical): one cap on the outer end of each branch, where the tier above does not cover it, white on the lit left and light blue on the right, with some branches bare. 2026-11-25: the trunk goes up under the lowest branches, so the ground snow no longer shows in a gap on top of the trunk (Alp: it looked like snow on the trunk). Alp: check if they need more.
- [x] **A new name for the project** (2026-11-24): Pixel Window (`pixel-window`). It is more than a digital clock now: a pixel-art world with the real time, season, sky and weather of any city. The repo, the folder, the README, the page title, the app manifest and the layout file in claude-config have the new name. The saved edits and the rotate hint keep their old keys in the browser storage, so nothing saved is lost.
- [x] **A symbol for the website** (2026-11-24): a 32 x 32 pixel picture drawn in code (`ui/icon-picture.js`): a time in the pixel font over a sky, land and sea. The app icon is summer at "12:00", day on the left and night on the right (`tools/icons/make-icons.js`). The tab icon (`ui/tab-icon.js`) shows the time, the season and day or night of the page, and changes with them. In winter the sea is ice, with no light on it. Changed 2026-11-25 (Alp: no detail, hard to tell what it is): a pixel window. A wooden frame with a cross looks out on the scene: the sun in the left panes and the moon in the right panes, land and sea below. No time: it is too small to read at 16 pixels. The tab icon shows the season and day or night.

## Feedback from Alp, 2026-11-24, late evening

Alp liked: the new sizes and the people, the skyline buildings, the aurora belt, the far birds with a white body and black wing tips, the fireflies and the umbrellas. Keep them.

- [x] **Very obvious landmarks.** Make every landmark very, very easy to know at a glance: bigger where it fits, a strong outline, the one shape that everyone knows (the shells, the clock tower, the arches), and a clear contrast with the far land and the sky. Alp's style reference: a pixel-art Sydney Opera House in Alp's screenshots folder (`Pictures/Screenshots/Screenshot 2026-11-24 234450.png`): a black outline one pixel wide, big cream shells with a dark brown inner side, a sandstone base with steps and a few dark windows, and only 4 or 5 colors. Use it for the style only. It is someone else's picture, so do not copy it, and do not put it in the repo. Done 2026-11-25: all 8 are drawn again in fine pixels, 2 times the detail at the same size, each in its own real colors with the light from the left (Alp: "i love the landmarks now"). They keep 85% of their colors, 15% is the far mountain color.
- [ ] **People that are less copy-paste.** Each person walks in their own way: another step length and pace, a small bounce, arms that swing more or less, some with hands in pockets or a bag. Maybe a person stops for a moment, looks at the lake or sits on the bench. 2026-11-25, a first step (`WALKS` in `people.js`): each person has their own step length (so their own pace), arm swing, 2 kids hop, the older man keeps his hands in his pockets, and the father carries a shopping bag. Still open: a stop at the lake or on the bench.
- [ ] **More detail in the background buildings.** The skyline needs a bit more: roof shapes, a few towers of other heights, lit and dark windows that change at night, maybe a crane or an antenna. 2026-11-25, a first step (`getRoofKind`, `drawBuilding` in `skyline.js`): tall towers with a narrower top, low buildings with a roof in steps, and a lit left edge. Still open: windows that change at night, a crane. Alp, 2026-11-25: the buildings still look like grey blocks. They need the same detail as the new landmarks. This is now part of phase 7 ("Every place looks like itself").
- [x] **Winter path:** a tiny bit more work. Check it in a crop first. Done 2026-11-25 (Alp: the path the people walk on, and its join with the cottage path): the flagstones end 1 step onto the walk path, like a garden path that meets a sidewalk. The trodden snow is a bit darker, so the walk path shows. The lower lantern moved up, off the walk path.
- [x] **Other birds at the front.** The front birds are only black. Add other kinds, like the far ones: a white body with black wing tips (gulls), and maybe a few brown or grey ones. Each kind in the season and place where it lives. Done 2026-11-25 (`getBirdKind` in `sky.js`): a big flock in a V (5 or more) in spring and autumn is grey-brown geese, on their way north or south. 4 in 10 small groups (1 to 3) are gulls, all year, because each scene has a lake or the sea. The rest stay black. The sky's tint darkens them at dusk and night. Later, with "Scenes that fit the place": no gulls far from water.
- [x] **Trees do not block the path.** No tree stands on the walk path or covers the people in the middle of a season. Move the trees so the path is free and the scene makes sense: trees behind the path, or at the edges in front of it. Keep "Trees in joins" true. Done 2026-11-25: the 2 small cherry trees, a grass tuft, and the small yellow and red autumn trees stand at y 172, behind the path (it starts at y 175). The joins were already free. Changed the same day (Alp: like city planning, no tree in the middle of a sidewalk): the big edge trees, the big pines at the edges and the 2 palms stand behind the path too, at y 172, a bit smaller to fit the size scale. The coconuts lie behind the boardwalk.
- [x] **Fireflies true to nature.** In Europe, fireflies (glow-worms) glow on warm summer nights, mostly June to August, and a few in late spring. Keep them in summer, and maybe add a few at the end of spring on warm nights. Check the real facts first, and that they live at the place. Done 2026-11-25: the common glow-worm lives in all of Europe up to about central Finland, and glows from May to September, mostly in July, on dry nights. So: 14 in summer, 4 on spring nights in May (November south of the equator), none above 64 degrees latitude, and none in rain, snow or a storm (`isFireflyPlace`, `isLateSpring` in `animals.js`). No temperature rule: no source gave one. Screenshot case `fireflies-late-spring`.
- [x] **A sunbed and a beach umbrella** on the summer beach, at a real size (see "Sizes that make sense"). Only by day in good weather, or folded at night and in the rain. Done 2026-11-25 (`makeBeachTowelModel` in `summer.js`): a red and white umbrella with its shade on the sand, right of the middle, behind the boardwalk. A sunbed seen from the side was tried first. Alp asked for it at an angle or a towel, so it became a towel. After 3 tries (at an angle, straight to the sea), the 2 towels point out to the sea (Alp's choice): stripes across them (blue, white and yellow, and teal, white and coral), a fringe at both ends, a narrower far end, and the umbrella between them. They are a bit longer than strict perspective gives, so they look like towels, not boxes. The umbrella is folded at night, in rain or snow and in a storm. It is one model in the edit mode.
- [ ] **Scenes that fit the place.** Ås has no river and no beach, but the scene shows a sea and a beach. Let the scene react to the place: for example no sea far from the coast, a lake or fields in its place, and mountains only where there are mountains. First find out what free data can tell this from coordinates (near the coast, height, land cover), and what it costs. This is part of phase 7.
- [x] **The boat floats 1 pixel above the water.** Put its hull in the water, with the waterline on the sea. Done 2026-11-25: the boat is 1 step lower, so the lowest row of its hull lies on the sea.
- [x] **Weather icons that anyone understands.** The icons look nice, but it is hard to tell what they show. Use the symbols everyone knows: a sun, a cloud, a cloud with the sun or the moon behind it, rain drops, snowflakes, a lightning bolt, fog lines. Give them more pixels where it helps them read. Each kind has a day and a night look (the moon at night). 2026-11-25, a first step at the same size (9 x 7): a moon crescent behind the cloud on a cloudy night (it was a plain cloud), and snowflakes as small crosses (they were dots). Alp liked them, and said the cloudy icons need a bit more work. Done the same day: the cloudy icons are 11 pixels wide, with a bigger sun (or a round moon at night) at the top right, half behind the cloud. The icon canvas is 11 wide, so the text moved 2 fine pixels right.
- [x] **A test page with all weather icons, big** (`?icons`), so Alp can see and judge them: each kind of weather by day and by night, scaled up with sharp pixels. Add it to the screenshot tool. Done 2026-11-25 (`ui/test-sheets.js`): the 7 kinds, 6 times their size, with a full moon for a clear night. Screenshot case `weather-icons`. It shows that a cloudy night has no moon behind the cloud yet.
- [x] **A gap between a person and the umbrella** (Alp decided): 1 fine pixel between the head and the umbrella, so it does not stick to the body. Done 2026-11-25: 1 fine pixel between the hair (or hat) and the rim.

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
| Deer | 1.8 m long, 1.5 m tall | 160 | 12 x 10 |
| Hare | 0.5 m long | 166 | 4 |
| Fox | 0.75 m long | 166 | 5.5 |
| Beach towel (2) | 0.9 x 1.8 m, pointing to the sea | 168 | 6.5 x 9.5 (a bit long, so it reads as a towel) |
| Beach umbrella | 2.1 m tall, 1.8 m wide | 163 | 15 x 12.5 |
| Duck | 0.6 m long | 133 (water) | 3 (a bit big, so it shows) |
| Sydney ferry | about 35 m long | 104 (water, near the far shore) | 8 |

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
- [x] People walk across the front of each season (2026-11-24, `seasons/people.js`): 3 adults and 3 kids in 3 groups, with 2 pictures each for the steps. Coats in winter, and they stay home in the rain. They are not models yet, so they cannot be dragged.
- [x] People drawn in code at their real size (2026-11-24, evening): 4 adults and 3 kids in 4 groups, seen from the side, with legs and arms that swing at the pace they walk. Coats and hats in winter, umbrellas in the rain. The couple walks a black dog on a red leash.
- [ ] More people: models in the edit mode, more looks, and people that fit the searched city. Later, people that fit the searched city (phase 6), for example in local folk dress. Use our own characters: famous people and film characters are risky, because their name and look are often protected.

### Phase 5: real weather (merge `portfolio/weather-app`)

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
  - [x] `weather-icons.js`: a pixel icon next to the temperature: sun or moon, cloud, fog, rain, snow or storm.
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

### Phase 6: city search

- [x] Click the weather widget to open a search box (2026-11-24, `ui/city-search.js`). The Open-Meteo geocoding API finds the city. Typing does not trigger the demo keys. The widget has a tooltip, and works from the keyboard: Tab, then Enter or Space.
- [x] The camera slides to that city's season (south of the equator the seasons switch around), with its real weather and local time. The geocoding answer gives the time zone, like "Australia/Sydney", and the browser works out its offset, also in summer time (`setShownTimeZone` in `core/time.js`).
- [x] Show the name of the place the clock shows (Alp, 2026-11-23): "Oslo" by default, and the city from the search, like "Sydney, Australia: Rain, wind 19 km/h".
- [x] The name of the visitor's own place (2026-11-24, `core/geocoding.js`). BigDataCloud's free client-side API gives the name from the coordinates (no key, free for calls from the visitor's browser, fair use policy). Then Open-Meteo gives the city by that name, with its population. The coordinates are rounded to about 1 km before they are sent.
- [x] A clearer search (2026-11-24): the place name above the clock is the button, with a magnifier and a dark box on hover. The box opens right under it. While you type, it lists up to 5 matching cities with their region and country. A click picks one, Enter picks the first.
- [x] `?city=Tokyo` in the address opens a city (2026-11-24). A search does not go into the address (Alp, 2026-11-24), so a reload goes back to the own place. A search or "Back to my place" takes a ?city= from a link out of the address.
- [x] A "My place" button goes back to the visitor's own place and time zone.
- [x] Up and Down mark a city in the search list, and Enter opens the marked one (2026-11-25). Esc closes the search.
- [x] South of the equator, the moon is lit on the other side: a growing moon on the left (`isMoonLitOnRight` in `sky/moon.js`), in the sky and in the icon.

### Phase 7: city versions of the scenes

Alp, 2026-11-25: every place should look like itself, not like one loop for all places. Bergen has its rows of colorful wooden houses, Ankara has Anıtkabir, and the buildings of Ankara do not look like the buildings of Paris. See the rule "Every place looks like itself" in `CLAUDE.md`.

- [x] A place with more than about 100 000 people (from Open-Meteo's geocoding answer) gets a city look in the same season (2026-11-24, `drawing/skyline.js`): buildings along the far shore, in front of the far forest, with windows that glow at night. Summer keeps its open sea. Smaller places keep the nature look.
- [x] Street lights along the far shore of a big city at night (2026-11-24).
- [ ] **What we know about a place.** Keep the country code, the region and the feature code of the geocoding answer with the place (Open-Meteo gives `country_code`, `admin1` and `feature_code`; "PPLC" is a capital). The start place needs the same (BigDataCloud gives the country code). Add a unit test.
- [ ] **A style for each place.** A table of building styles, picked by city, then by country, then by region, then a general style. Each style sets the wall and roof colors, the roof shapes, the window pattern, the heights and the details. First styles: Norway (wooden houses with gable roofs, white and in red, yellow and ochre), Bergen (the colorful wooden rows of Bryggen on the water), Paris (cream stone with grey roofs and balconies), Turkey (apartment blocks with balconies and red tile roofs, minarets between them), the United States (glass and stone towers), Japan (dense towers and low houses). Then more countries.
- [ ] **Buildings with the same detail as the landmarks.** Draw the buildings in fine pixels, in the colors of their style, with roofs, ledges, balconies and windows, lit from the left. Windows that light up and go dark at night one by one. A crane or an antenna now and then. Check the speed (`npm run speed`), because the buildings are cached.
- [ ] **Small places look like themselves too.** A small place has no skyline, but its houses can follow the country style, for example a few wooden houses on the far shore in Norway.

### Phase 8: landmarks for famous places

- [x] A small drawing for each city on a short list (2026-11-24, `LANDMARKS` in `drawing/skyline.js`): the Eiffel Tower in Paris, the Opera House in Sydney, the Opera House in Oslo and a mosque in Istanbul. All drawn in code, in our own style. They stand right of the lake, with no other building on their spot.
- [x] 4 more landmarks (2026-11-24): Big Ben in London, the Empire State Building in New York, Tokyo Tower and the Colosseum in Rome.
- [x] More detail in the 8 landmarks (2026-11-25): fine pixels, their own colors, light from the left.
- [x] A ferry in Sydney (2026-11-25, `world/ferry.js`): it sails along the far shore in front of the Opera House and back. Only on open water (spring and autumn).
- [ ] **A landmark for every capital.** First the capitals of Norway and Turkey (Oslo is done, Ankara: Anıtkabir), then the capitals of Europe, then the rest. The capital comes from the feature code (phase 7).
- [ ] **Landmarks for the best-known places**, also when they are not capitals: Bergen (Bryggen), Cappadocia (hot-air balloons in the sky, only at sunrise and in calm, clear weather, like the real flights, over the rock chimneys), and the most visited cities.
- [ ] A landmark can be more than one building: a row of houses (Bergen), things in the sky (balloons) or on the water (the ferry). Let a landmark have parts that move, drawn in each frame, and parts that stay still, cached.

### Phase 9: run on every screen

One web app works on all screens, so the shared base comes first.

- Shared base:
  - [ ] Put it online on GitHub Pages, so each device can open it by a web address. The workflow is ready (2026-11-24, `.github/workflows/deploy-pages.yml`): it builds the page and publishes it, when started by hand. First the repo must be public (or on a paid plan), and Settings > Pages must use "GitHub Actions". Alp decides.
  - [x] A web app manifest (a small file with the app's name, icon and full-screen mode) and the Apple meta tags, so a browser can install the clock as an app (2026-11-24, `public/manifest.webmanifest`). The icons were a square of the winter night at first. Now they are a pixel picture (see "A symbol for the website").
  - [x] Fit any screen shape (2026-11-21): wide screens show the whole scene as before. A screen held upright shows the middle (clock, lake and moon), with a small "Rotate for the full view" hint that can be closed. The clock, the demo panel and the edit bar fit on a phone and a tablet. Screenshot cases for an upright phone, an upright tablet and a phone on its side.
  - [x] Keep the screen on with the Screen Wake Lock API (2026-11-24, `ui/wake-lock.js`), only when the clock runs as an installed app, so a normal tab does not stop the computer from sleeping.
  - [x] Check the speed on slow devices (2026-11-24): `npm run speed -- --slow` runs the processor 4 times slower. A still season takes 10 to 21 ms per frame, fine at 12 frames per second (83 ms each). A join takes 30 to 53 ms, too slow for 60 frames per second in a slide, so on a slow device a slide draws 30 frames per second (`SLOW_DRAWING_MS` in `main.js`).
  - [ ] Check the battery use on a real phone or tablet.
- [ ] iPad: "Add to Home Screen" in Safari opens it full screen. iPadOS cannot use a web page as the wallpaper or as a widget.
- [ ] PC: install it as an app from Chrome or Edge, in a small window with no browser bars. Keep it on top with PowerToys "Always On Top", or use it as the wallpaper with Lively Wallpaper (a free Windows app that shows a web page as the wallpaper).
- [ ] A small screen-only device: a Raspberry Pi with a small screen, or an old phone, that opens the clock full screen when it starts (kiosk mode).

## Small items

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

- [x] A shooting star every 23 seconds on clear nights (2026-11-24, `drawShootingStar` in `sky/sky.js`).
- [x] Northern lights on clear winter nights (2026-11-24, `sky/northern-lights.js`). Clouds hide them like the stars.
- [x] Little animals (2026-11-24, `seasons/animals.js`): a mother duck and 2 ducklings swim across the autumn lake, and fireflies blink over the summer beach at night.
- [x] A deer in the winter snow (2026-11-24, `makeDeerModel` in `seasons/animals.js`). It grazes, and lifts its head for 3 seconds in every 12. It is a model, so it can be dragged in the edit mode.

## Decisions

- 2x detail, not 3x: at 3x the leaf dabs get too small and the trees look smooth, not painted. To try again, change `PIXELS_PER_STEP` and make the leaf dabs bigger.
- If pixel art stops working for the look, the fallback is a painted style at screen size (no pixels).
- 2026-11-18: the stack stays plain HTML, CSS and JavaScript with a canvas. A framework like React does not help with drawing on a canvas, and the page still opens as a file, with no build step. When the files got long, the fix was to split them by topic, not a new stack. If the weather merge adds many more files, think about Vite with ES modules (`import` and `export`), so the order of the script tags no longer matters. The cost: the page then needs `npm run dev` or a build.
- 2026-11-24, done the same day: Vite (MIT): a dev server (`npm run dev`) and `import`/`export` between the files, in place of 40 script tags in a fixed order. No React: it does not help with drawing on a canvas. The cost: the page no longer opens as a file. A `.vscode` task can start the dev server.
- 2026-11-18: cut-outs of paintings in the scene were tried. They clashed with the drawn pixel scene, so everything is drawn in code.

## Inspiration

- The beach at the end of Katana Zero: the mood for the summer scene. Own art, not a copy.
- Tree drawings by an artist on Instagram: the stroke style for trees, pines, palms, clouds and grass. The scene no longer looks like their work.
- The reference pictures are not in the repo or its git history, because they are someone else's art. Alp keeps them in a chat on claude.ai, and downloads them from there when needed. `.gitignore` keeps an `inspo/` folder out of git.
