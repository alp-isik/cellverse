# Devlog: entries 26 to 37

Older entries of the [devlog](README.md). Oldest entry first.

## 26. Sizes, people and animals

2026-11-24

![People on their paths: the autumn bench and path lights, a dog on a leash in the winter snow, umbrellas and puddles in the rain, and the path lights in spring at night](images/26-people-and-paths.png)

![The towers: the Eiffel Tower, Big Ben, the Empire State Building and Tokyo Tower](images/26-landmarks-towers.png)

![The low landmarks: the Sydney Opera House, the Oslo Opera House, a mosque in Istanbul and the Colosseum](images/26-landmarks-low.png)

![The northern lights as one belt with thin rays](images/26-aurora-belt.png)

![The deer in fine pixels, the squirrel in autumn, and the fox at night](images/26-animals.png)

![2 spring cherry trees added to autumn at dusk, with the Add list](images/26-cherry-in-autumn.png)

- Added: one scale for all sizes (`drawing/sizes.js`). We look from a hill, 9 m up, so a thing lower on the screen is closer and bigger. The cabin door and the trees already fit it. The size table is in the plan (now [docs/sizes.md](../docs/sizes.md)).
- Changed: the people are drawn in code at their real size: an adult is 1.75 m, a kid 1.2 m. Seen from the side, their legs and arms swing at the pace they walk. They wear hats in winter, and carry umbrellas in the rain. The couple walks a black dog on a leash. They also walk in the evening and in the rain, like dog owners do. When it is below 3°C, their breath shows as a small white cloud.
- Added: puddles on the dirt paths of spring and autumn in the rain, and low path lights that throw a warm pool of light on the path at night.
- Changed: the bench is half its old size, 1.8 m wide. The deer is twice as big, in fine pixels. The ducks are smaller, and swim nearer the shore.
- Added: a path at the front of each season, where the people walk: dirt in spring and autumn, a boardwalk on the summer sand, and trodden snow in winter. It goes on into the joins, and the people walk on into the joins too.
- Fixed: the people walked in front of the big trees at the edges. Now the parts in front of the path are drawn again over them, so they walk behind the trunks and the low pine branches.
- Added: the people and the animals follow the weather and the time. In a storm everyone stays home. At night fewer people walk, and late at night no one. The ducks sleep at night.
- Added: gulls over the summer sea, a fish that jumps in the spring and autumn lakes, a squirrel in autumn, 3 butterflies in spring, and in the winter snow a hare by day and a fox at night, with tracks.
- Changed: the weather icon is as tall as a capital letter, and stands on the line of the text.
- Changed: the GIF shows the weather line, with a test temperature (`?temperature=14`).
- Changed: the 8 landmarks are drawn again, bigger and with a lit side and windows. The Eiffel Tower is bronze, so it shows on the blue mountain. The Colosseum is warm stone, with wide arches and shaded ends.
- Changed: the northern lights are one belt that bends across the sky, with thin rays that flicker slowly.
- Changed: the demo panel, the edit bar and the city search have a pixel frame: stepped corners and a thin light line inside.
- Added: the Add list in the edit mode has the parts of all seasons. A cherry tree in autumn keeps its blossoms, in the dusk or night tint of autumn.
- Tried: a white mountain hare. It is true to nature, but it does not show on the snow, so the hare is brown.
- Learned: a frame of a season takes 2.3 to 3.9 ms, about 0.3 ms more than before, and 3.5 ms for winter at night, because the aurora has twice as many strips. A join takes 7.0 to 10.1 ms, up to 1.5 ms more: it draws the people of both seasons, and the join from summer to autumn draws its path in every frame, because its tide moves.
- Learned: the colors of a season are the key of its cached land. A raw number in them, the sky's tint amount, changed a tiny bit in every frame, so winter drew its whole land again each time: 11.6 ms per frame. Rounded to 2 decimals, it is 3.5 ms again.

## 27. Small fixes, a beach towel and more birds

2026-11-25

![The boat in the water, and the towel and the beach umbrella on the summer sand](images/27-beach.png)

![The small spring trees behind the path, so the people walk free](images/27-path-free.png)

![A V of geese in autumn, and gulls with black wing tips](images/27-birds.png)

- Fixed: the boat floated 1 fine pixel above the sea. Now the lowest row of its hull lies on the water.
- Fixed: the umbrella stuck to the head. Now there is 1 fine pixel between the hair or hat and the rim.
- Fixed: the small trees in spring and autumn and a grass tuft stood on the walk path. Now they stand behind it, at y 172. Only the big trees at the edges stand in front of the path.
- Changed: the fireflies are true to nature. The common glow-worm lives in all of Europe up to about central Finland, and glows on dry nights from May to September, mostly in July. So they show in summer, 4 of them on May nights in spring, none above 64 degrees latitude, and none in rain, snow or a storm.
- Added: a beach towel and a beach umbrella on the summer sand, at real size. The towel lies at an angle, its far end to the north-west. The umbrella is open by day in good weather, and folded at night, in the rain and in a storm.
- Added: other birds in the sky. A big V flock in spring and autumn is grey-brown geese. Some small groups are white gulls with black wing tips. The rest stay black.
- Added: a test page with all weather icons, big, by day and by night (`?icons`), so the icons are easy to judge. It is in the screenshot tool too.
- Changed: on a cloudy night, the weather icon shows a moon crescent behind the cloud, not a plain cloud. Snowflakes are small crosses, not dots.
- Changed: the skyline buildings have more shape: some tall towers have a narrower top, some low buildings a roof in steps, and each building a lit left edge.
- Changed: `CLAUDE.md` is less than half its old size. The notes on each part of the code moved to `docs/code-notes.md`.
- Changed: each person walks in their own way: their own step length and arm swing. 2 kids hop a little, the older man walks with his hands in his pockets, and the father carries a shopping bag.
- Added: tests for the firefly rules and the bird kinds, and a screenshot case for a May night.
- Tried: a sunbed seen from the side. Seen from the hill, a towel at an angle looks more natural.
- Learned: no source gave a temperature for when glow-worms glow, so there is no temperature rule.

## 28. A window icon, wider pines and the winter path

2026-11-25

![The new icon: a pixel window, day on the left and night on the right](images/28-window-icon.png)

![The pines now (top), wider (middle), and wider with 3 heights on the right (bottom, chosen)](images/28-pines-compare.png)

![The cottage path ends on the trodden-snow walk path](images/28-winter-path.png)

- Changed: the icon is a pixel window. A wooden frame with a cross looks out on the scene: the sun and day in the left panes, the moon and night in the right panes, land and sea below. The time is gone: at 16 pixels it could not be read. The tab icon still follows the season and day or night.
- Changed: the pines are wider (branches 0.39 of the height, were 0.32), and the big pines on the right have 3 heights.
- Fixed: the cottage path ran across the walk path to the bottom of the screen. Now it ends on the walk path, and the trodden snow is a bit darker, so the walk path shows.
- Changed: the towel lies straight toward the sea. Tried at 20 and 45 degrees: the stripes get stair steps at this size.
- Changed: the cloudy icons are 11 pixels wide, with a bigger sun, or a round moon at night, half behind the cloud. The icon sheet (`?icons`) shows the icons 6 times their size, so they fit the screen.
- Fixed: the rule "no tree covers another" in `CLAUDE.md` is for the joins only, as it was.
- Learned: a season button pans the camera through the seasons between, for a few seconds. With a searched city (Tokyo, Berlin) the test browser showed no errors and kept 60 frames per second.

## 29. Free paths, a real towel and a favicon page

2026-11-25

![All trees stand behind the walk paths, in each season and in 2 joins](images/29-free-paths.png)

![2 towels that point to the sea, one on each side of the umbrella](images/29-towel.png)

![The pines before (left), and with closer tiers, no dark band and the new snow (right)](images/29-pines-tiers.png)

![The favicon page: each season by day, by night and split, big and at its real sizes](images/29-favicon-sheet.png)

- Changed: no tree stands on a walk path, like in a planned park. The big trees, the big pines at the edges and the 2 palms stand behind the path, at y 172, a bit smaller to fit the size scale. The people walk in front of them.
- Changed: 2 towels point out to the sea, one on each side of the umbrella, with stripes across them (blue, white and yellow, and teal, white and coral) and a fringe at both ends. Their far end is a bit narrower, and they are a bit longer than strict perspective gives, so they look like towels, not boxes.
- Tried: a towel at an angle (stair steps in the stripes), one lying along the beach (Alp did not like it), and a short one toward the sea (it looked like a box).
- Changed: the branch tiers of the big winter pines are closer, so more branches cover the dark core. Before, it showed as a triangle between the tiers.
- Fixed: the dark core of the pines went down to the trunk, wider than the lowest branches, so a dark band showed under them. Now it ends at the lowest branches.
- Changed: the snow on the big pines lies in one cap on the outer end of each branch, where the tier above does not cover it. Before, short lumps sat in the middle of the branches, so only loose white specks showed between the tiers.
- Fixed: after a city search the scene froze, while the clock and the panel went on. One drawing stopped on an error, and the frame loop asked for the next frame only after a drawing, so no frame came again. Now it asks for the next frame first. The error itself came from the dev server and the page getting out of step while files changed. A restart of `npm start` fixed it, and it did not show again in the test browser.
- Added: a test page with the favicon of each season, big, by day, by night and split, with its real sizes of 32 and 16 pixels under it (`?favicon`). The 2 test pages are in one file, `ui/test-sheets.js`. It is in the screenshot tool too.

## 30. New landmarks, a Sydney ferry and search keys

2026-11-25

![The 8 landmarks in the scene, drawn again in fine pixels](images/30-landmarks.png)

![A big pine before (left) and after (right): no snow gap on top of the trunk](images/30-pine-trunk.png)

![The Sydney ferry in front of the Opera House, by day and at night](images/30-sydney-ferry.png)

- Changed: the 8 landmarks are drawn again, in fine pixels, so they have 2 times the detail at the same size. Each one has its own real colors, with the light from the left, and keeps 85% of its colors (15% is the far mountain color). Before, they were 1 grid step per pixel, mostly grey and mixed a lot with the mountains, so Sydney looked like stripes and Rome like an office block.
- Added: a ferry in Sydney, green and cream with a yellow funnel, 8 steps long. It waits at a quay right of the Opera House, sails left along the far shore and comes back. Only in spring and autumn (winter has ice), and it stays at the quay in a storm. At night its windows light up.
- Added: Up and Down mark a city in the search list, and Enter opens the marked one.
- Fixed: the big winter pines had a gap between the trunk top and the lowest branches. The ground snow showed in it and looked like snow on the trunk. Now the trunk goes up under the lowest branches.
- Fixed: a new import line landed inside another import in `spring.js`, so `npm start` stopped. Learned: run `npm run build` after each change to the imports, not only `node --check`.
- Learned: the screenshot start place is Oslo, a big city, so every default scene shows the Oslo landmark. A change to it changes most screenshots.
- Learned: copying the pixels of the reference picture cannot work. The landmark is about 4 times smaller than the picture, so it must be drawn again anyway. The picture is someone else's art, so it is only a guide.

## 31. Every place looks like itself: building styles

2026-11-25

![Building styles by day: Bergen, Ankara, Lyon (top), Chicago, Osaka, Oslo in winter (bottom)](images/31-building-styles.png)

![Bergen and Chicago at night](images/31-building-styles-night.png)

- Added: a building style for each place, picked by one rule: the city's own style, else its country's, else its region's, else a general style (`places/place-style.js`, `places/building-styles.js`). Styles for Oslo, Bergen, Norway, France, Italy, Britain, Turkey, the United States and Japan, for 7 regions, and a general one.
- Changed: the skyline buildings are drawn in fine pixels, like the landmarks, with their own real colors and the light from the left (`places/building-pictures.js`). 7 kinds: wooden houses with white trim, stone blocks with mansard or hip roofs, balconies and shutters, blocks of flats with stacks of balconies, glass towers, old stone towers, low Japanese houses, and cranes. Before, they were grey blocks.
- Added: lit signs in Japan, red lights on masts and cranes, shop windows and chimney pots. At night the buildings go dark and the windows glow.
- Changed: the landmarks are keyed by country and city, like `FR/Paris`, so a London in Canada does not get Big Ben. `?skyline=NO/Bergen` shows a city's style in the screenshot tool.
- Tried: minarets and mosques between the Turkish blocks. Alp: no streets full of religious buildings. They come only as a landmark now.
- Learned: drawing runs of the same color as one box keeps the detailed buildings as fast as the old blocks.
- Changed: the plan is tidier. The done feedback items moved out, and the open ones are in one section.

## 32. Ankara, Cappadocia and a panel for everyone

2026-11-25

![Cappadocia at sunrise: balloons over the rock chimneys](images/32-cappadocia.png)

![Ankara: Anıtkabir and Atakule](images/32-ankara.png)

- Added: Anıtkabir in Ankara, with a Turkish flag, and Atakule next to it. A place can show a few landmarks now (`PLACE_LANDMARKS`).
- Added: the rock chimneys of Cappadocia for every place in Nevşehir Province, also a small town like Göreme (`AREA_LANDMARKS`). A landmark shows in a small place too, without the city buildings.
- Added: hot-air balloons over Cappadocia at sunrise, only in calm, dry weather, like the real flights (`places/balloons.js`).
- Added: a house next to the place name goes back to your own place. It replaces the button in the search.
- Fixed: the search put Goreme in Bulgaria before Göreme. Places with the typed name come first now, the biggest first.
- Changed: the panel under the clock is for every visitor. Hide is remembered, and Edit needs `?edit`.
- Changed: the files are tidier: `places/` holds the skyline and the landmarks, `life/` the people and the animals, and `tools/landmarks/` draws the landmark pictures.
- Added: `docs/places.md`, the landmarks of every capital and famous place, and easter eggs.
- Tried: a star pointing at the crescent on the flag. Alp: a plain upright star, small.
- Changed: Anıtkabir drawn again from Alp's photos: no raised hall on top, a thick plain roof band, tall square pillars and warm limestone.
- Learned: the geocoding API calls the province "Nevşehir Province". Check the real answer before writing a key.

## 33. Seasons that fit the place

2026-11-25

![A place with summer all year: the beach, the bay, the harbour and the rainforest](images/33-summer-scenes.png)

![A place with no snowy winter: autumn runs on into spring](images/33-join-autumn-spring.png)

- Added: the seasons come from the place's climate: 10 years of ERA5 data (weather rebuilt from real measurements) from Open-Meteo, asked once per place and saved in the browser. The world, the tour and the season buttons show only the seasons the place has.
- Added: where snow falls, it is winter. A month with 1 snow day or more on average is winter: Istanbul, London and Vancouver get December to February, Oslo November to March, and Singapore no winter.
- Added: a place with summer all year gets 4 summer scenes: the beach, a green bay with the skyline, a harbour with moored boats, and a misty rainforest bay with banana plants. One Summer button, with dots under it like a photo slider.
- Added: the weather row shows only the weather that can happen at the place: no Snow button in Singapore.
- Added: near the equator the page guesses summer all year until the climate answer comes.
- Added: a place with winter all year (only inner Antarctica and Greenland) keeps one scene, and the camera stands still.
- Changed: the world holds scenes, not seasons. Each scene says its season, so the buttons stay seasons.
- Fixed: a test season in Sydney gave a winter sun. It uses the middle month of that season at the place now.
- Tried: 4 climate sources against the station normals of 22 cities. ERA5 was the closest, about 0.9 °C off on average. The old climate model was 1.3 °C off and too cold everywhere.
- Tried: "snow in that month in most years" as the winter rule. It gave Vancouver no winter, so the rule counts the snow days instead.
- Learned: Tromsø was wrong because of the rounding, not the data. At a tenth of a degree, its point lay on a 699 m mountain. The place goes at 2 decimals now, like the weather.
- Learned: 10 years of daily data counts as about 52 requests at Open-Meteo, and the limit is 5,000 an hour. A test of many cities must go slowly.

## 34. A mild winter

2026-11-25

![The mild winter park on a clear day](images/34-mild-winter.png)

![Frost on a clear night, and the join from autumn](images/34-frost-and-join.png)

- Added: a mild winter scene for places where the coldest month stays above 0 °C, like London, Istanbul and Vancouver. A park by a lake that does not freeze: grey water with ducks, bare trees, a holly bush, the bench and puddles on the path. Oslo and Tromsø keep the frozen lake.
- Added: bare trees. Big limbs fork up to 5 times, the thin branches get short side twigs, and a fine haze sits at the twig ends.
- Added: frost on the grass of the park on clear, cold nights. It melts in the morning and is gone by 11:00. Clouds, rain, snow or air above 3 °C give no frost.
- Added: `?climate=wet`, a test climate with Istanbul's temperatures and snow days.
- Tried: thin snow patches on the grass. Alp chose frost in their place.

## 35. Scenes by place, and the land

2026-11-25

![Summer at Ås: the lake with a jetty, in place of the beach](images/35-summer-lake.png)

![Flat land like Berlin gets low hills, steep land like Bergen the full mountains](images/35-mountains-by-land.png)

- Added: spring trees by place: fresh green by default, cream-white bird cherry in the Nordic countries, pink cherry in Japan.
- Added: the summer scenes by place: the harbour only in a big city, the rainforest only where every month is warm and wet.
- Added: the same brown park bench in every season, tulips by it in spring, fallen leaves under the autumn trees and petals under the trees in bloom.
- Added: the land facts of the whole world, bundled with the page: for each cell of about 5 km, how far the sea, a lake and a big river are, and how steep and high the land is. Built once from Natural Earth, HydroLAKES and NOAA ETOPO 2022 (460 small PNG files, 13.6 MB). No outside service, no login.
- Added: the mountains fit the land: low hills on flat land, the full mountains where the land is steep. Low hills have no snow.
- Added: the summer lake, in place of the beach where the sea is more than 5 km away: a meadow with summer flowers, leafy trees, the bench, a wooden jetty and water lilies.
- Added: the data credits behind an i button in the bottom right corner of the panel.
- Added: `?land=flat`, `hills` or `steep` for testing.
- Tried: NASA MODIS land cover for deserts and grassland. It needs a login, so Alp chose to keep the app independent: the land type will come from the climate instead.
- Learned: a coastal city can read as inland when the middle of its cell is on land. The build takes the nearest the sea comes anywhere in the cell, so Oslo is 2 km from the sea, and Ås 8 km.

## 36. The water of the place: sea, lake, river or fields

2026-11-25

![Spring by the sea and by a river, summer and winter with no water near](images/36-land-versions.png)

![Joins: a bay ends at the fields, a river freezes, the sea meets the beach, a river at night](images/36-joins.png)

![The farm styles by place, in 4 sizes: Nordic, western, southern, eastern, American, East Asian and general](images/36-farm-styles.png)

- Added: one rule picks the water of the place from the land facts: the sea within 5 km, else a lake within 2 km, else a big river within 2 km, else none. Every lake scene follows it: spring, the summer lake, autumn, the frozen lake and the park.
- Added: by the sea, the scenes look across a bay to the far shore, so the mountains and the skyline stay. Sea colors, white caps, and rocks with seaweed along the shore. In a snowy winter the sea stays open, with snow on the rocks.
- Added: by a river, fields from the horizon down to the far bank, then the river, with light lines that float to the right. In a snowy winter it freezes.
- Added: with no water near, fields from the horizon down to the hill in front: hedges with trees, a gravel road, farms with a house and a red barn, and straw bales in summer and autumn. The farm windows glow at night. Snowy fields in winter.
- Added: the fields follow the size scale. The ground at the shore is about 60 m away, so the near field is one big field, and the rows get thinner toward the horizon.
- Added: a join matches where the water starts, too. A lake narrows into a river, and the water ends in a shore where the next scene has fields.
- Added: the farm buildings are pictures now, like the landmarks: seen at an angle, with a lit gable end, and drawn on whole cells, mirrored around the middle, so no gable or window is lopsided. 4 sizes for the rows of fields.
- Added: farms that look like the place: a white or yellow house and a red barn in the Nordic countries, slate and brick in the west, terracotta and green shutters in the south, painted wood in the east, a red gambrel barn and a silo in America, plaster and dark timber in East Asia.
- Added: women and girls among the walkers: a woman with long hair in the couple with the dog, a girl with a ponytail and a skirt in the family, and an older woman with a grey bun and a bag next to the older man.
- Added: the water near the exact place comes from OpenStreetMap: the real distance from the point to the coast, the nearest lake and the nearest river, asked once per place and saved. A small town shows a lake or a river only within 1 km, a big city within 2 km. Ås centre gets fields (Årungen is 2.75 km away), Hamar the frozen lake (Mjøsa, 0.11 km). The grid stays as the backup.
- Added: `?land=river` for testing, and "Made by Alp Işık" with a GitHub link at the top of the i panel.
- Changed: no ducks, fish, jetty or ferry where the place has no water. The water lilies grow only on a lake.
- Changed: over fields, the line under the far forest takes the color of the far fields. It was a shore line for the lake.
- Tried: farm buildings worked out from meters. Rounding them to fine pixels made some gables and windows lopsided, so they became pictures.
- Tried: fields of the same size in every row. They looked like long planks, and broke the size scale.
- Learned: the land grid keeps the closest a lake comes anywhere in a cell of about 5 km, so the centre of Ås counted as "by a lake". Only the real map can tell a town from its neighbour lake.
- Learned: the public Overpass servers can be full: an answer took 35 seconds, then they answered 502. The page gives up after 40 seconds, tries a mirror next, and waits longer after each failure.
- Learned: a road 5 m wide 200 m away is a slim line from 9 m up, but a house there is 10 steps tall. Depth shrinks much faster than height.

## 37. Trees that fit the place

2026-11-25

![The beach in a warm place, a mild place and a cold place](images/37-beach-trees.png)

- Added: the trees on the beach follow the climate of the place. Palms where the coldest month is 8 °C or warmer (Nice, Barcelona, Lisbon, Sydney, the tropics). Leafy trees where the winter is mild (London, Istanbul). A birch where the winter is cold (Oslo).
- Added: a part of a scene can grow only at some places (`fitsPlace` on a model). A part that does not fit is not drawn and cannot be picked in the edit mode.
- Changed: the coconuts on the sand show only with the palms.
- Changed: summer draws a bit faster in a cold place: 3.6 ms per frame, 4.1 ms with the palms.
- Fixed: the far end of the farm roofs slopes like the gable, so the roof reads as seen at an angle (Alp's sketch). The houses and the barns, in all styles and sizes.
- Tried: a pine next to the birch. It has the shape of a spruce, which does not grow on a beach, so it went.
- Learned: the bay needs no rule. It shows only where it is summer all year, and palms grow there.
