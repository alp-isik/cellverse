# How to make a painted view

A painted view is one landscape, painted once, that lives through every hour, season and weather. There are 2 kinds:

|                             | One whole painting                                                                                                                                                                                                                                                       | Many pieces                                |
| --------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | ------------------------------------------ |
| **Views**                   | The fjord, the forest, the beach, the harbour, the valley, the savanna, the rice steps, the dry hills, the rainforest, the oasis, the steppe, the high dry land, the tundra, London from the Thames and from Primrose Hill, the 9 of Oslo. **The way for every new one** | The lake park                              |
| **The art**                 | One painting of the still land, as it is, and masks that say what each pixel is                                                                                                                                                                                          | Pieces on green, in color numbers          |
| **The light**               | Worked out for each pixel on the graphics card                                                                                                                                                                                                                           | One color for each number, 64 for a group  |
| **Sharpness**               | Every pixel of the painting shows: 1536 x 864                                                                                                                                                                                                                            | 1280 x 720, in fewer colors                |
| **The engine**              | `src/painted/whole/`                                                                                                                                                                                                                                                     | `src/painted/engine/`                      |
| **Without a graphics card** | The lake park or a drawn scene shows                                                                                                                                                                                                                                     | It has a slower way, in the coarse quality |

Both use the same hours, seasons, wind and weather (`engine/colors.js`, `season.js`, `wind.js`). Places are in **units**: a view is always 640 units wide and 360 high. x counts from the left edge, and `foot` is the row that a thing stands on.

# One whole painting

## 1. Paint it

The picture has 16:9, 1536 x 864. Sheets are 1536 x 1024, so the painting has a black bar of 80 pixels at the top and at the bottom.

- **Noon light from the upper left.** No mist, no rays of light, no sunset: they come from code, and a painted one would show at every hour.
- **Empty.** Nothing that moves or changes is in it: no people, animals, boats, clouds, birds, waves, or a bridge that swings. The sky is one flat light blue with a hard edge to the land.
- **Calm water**, in its own colors: deep, shallow, paler toward the horizon. White surf at rocks is fine: the tool takes it out, and the shader lets it come and go.
- **The lower left corner** (190 x 60 units) has the title on it. Nothing important belongs there.
- **What moves** comes on sheets of its own, on flat pure green (`#00ff00`), with some room around each piece. A figure keeps its size, clothes and colors in every pose.
- **A wave** is cut by the border of its cell where the picture cuts it, and its foot runs out into loose streaks. A foot on a straight line of foam looks like a sticker.
- **People come and go, they do not fade.** They come over the edge of the picture, out of a door, or from behind something. Who sits down with a rug or a table changes behind something big that passes, like the truck of the oasis.
- **A figure that walks away from us** needs 2 poses for each direction: a stride, and both feet side by side. Code turns them over for the other foot.
- **Green plants** come on flat pink (`#ff00ff`): the tool sees it by the first pixel of the sheet.
- **A wet and a dry season** need a second painting too: give the first one as the model, and say that every shape stays on its pixels. Paint the green season first. Where the 2 still differ next to the sky, `fix_bare` in the list keeps the first one.
- **Flowers that are not there all year** may be in the painting. The mask calls them `flower`, and out of their season each one shows the grass beside it (`uBloom`, see the dry hills).
- **Blue ice before the sky** has the color of the sky. `flood` takes only what hangs together with the top of the picture.
- **A tree before the open sky** has the sky under its leaves, not the blue of the bare painting. The mask calls such a pixel `crown` (see the steppe).
- **A far coast or an iceberg** can be a sprite of its own, with a level foot at its water line. Then one bay is right for many coasts. `uMirrorOnWater` keeps its mirror image off the land.
- **Leafy trees** need a second painting: the same picture with bare trees. Every trunk stays where it is, because the view goes from one to the other pixel by pixel. Snow, autumn colors and dry grass come from code. A view with only some trees can do without: in winter code gives their leaves the color of twigs.

## 2. Write its list

Copy [`tools/painted/fjord_painting.py`](../tools/painted/fjord_painting.py). `describe` says what each part of the painting is, by its color and by rough shapes around it:

| The mask says          | For what                                                                                                                                                                                                                                                                                      |
| ---------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| What it is (`set`)     | Its season, its snow, its wind, its light: `rock`, `grass`, `leaf`, `needle`, `water` ...                                                                                                                                                                                                     |
| How far away (`away`)  | Haze, fog, mist, the light of a lighthouse, and who walks behind it. 1 is the floor at the lower edge, 60 the horizon. `lay_floor` is for the sea, a beach and also a slope (its horizon then lies higher, see `skyRow` in `views/valley/view.js`), `stand_on_floor` for a cliff in the water |
| How it moves (`sway`)  | How far the wind moves it, from 0 to 1. For water: how far the shore is, or in a harbour how far the foot of the thing is that mirrors in it (`measure_mirror`)                                                                                                                               |
| When it falls (`turn`) | For leaves, and for all that the dry season changes: from 0 (first) to 1 (never). For water: where the painter put foam                                                                                                                                                                       |
| When snow covers it    | Worked out: ledges and tops first, steep rock never. `snow_late` moves it for a part                                                                                                                                                                                                          |

Then:

```
python tools/painted/make-whole.py <view> <folder with the paintings>
```

It writes `src/painted/views/<view>/fine` and `pixel`. The paintings stay outside this repo.

**Check the masks before you go on.** A wrong one shows as a hard line in the fog or in the evening light. Look at noon, sunset, night, deep snow and fog.

## 3. Write view.js and life.js

- **`view.js`**: if it has a second painting (`hasBare`) and the shared people (`hasWalkers`), the water (`SEA` from above, `STREAM_WATER`, `SURF` on a beach, `HARBOUR` for calm water and wet stones that mirror, `WATERFALL` for a stream with a fall over it, `POND` for still water that mirrors the sky and dries up, `FOUNTAIN` for a jet that falls into a basin, `ICE_SEA` for a sea that freezes, `RIVER` for a big river in a city, with a tide; a view can also build its own water from `RIVER_PARTS`, like `views/sognsvann/water.js`), if its water is fresh and freezes though the sea is near (`isFreshWater`), the row of the horizon, the air, the lamps, a lighthouse, where a big city stands (`city`, see step 4), if the year follows the rain (`followsRain`), if the winter is the green time (`hasGreenWinter`), if a river follows the rain (`followsRiver`), if no leaf falls and nothing freezes in any season (`isWarmAllYear`), and if the year is the one of the steppe (`isSteppe`) of the high dry land (`isHighLand`) or of the tundra (`isTundra`). Every field has its comment in `views/fjord/view.js`.
- **`life.js`**: who lives there. `draw` adds sprites to the `stage` for one moment and gives the values and the sounds of the view. It follows from the clock alone, so a moment always looks the same.

| In `src/painted/whole/`                                                                        | What it gives                                                                                                                                                                                |
| ---------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `stage.js`                                                                                     | Draws a sprite, a slice of one, a line or a light at a place, a size and a distance                                                                                                          |
| `floor.js`                                                                                     | The level floor: from a row to a distance, and back                                                                                                                                          |
| `strolls.js`                                                                                   | Who walks where and when. A route can go away from us, or over a bridge                                                                                                                      |
| `walkers.js`                                                                                   | The people and the dog from the side, in any size, with a shadow and a mirror image                                                                                                          |
| `journey.js`                                                                                   | Somebody who comes on a way, stops at some places and goes on                                                                                                                                |
| `standing.js`                                                                                  | Painted animals and people on the floor, as big as their place makes them, with a shadow, their feet in the grass or a mirror image in the water                                             |
| `gulls.js`, `boats.js`                                                                         | Gulls that fly rounds, land on a perch and rest there (see Birds), boats that come and go with their wake                                                                                    |
| `smoke.js`, `dust.js`, `butterflies.js`, `swallows.js`, `circling.js`, `percher.js`, `kite.js` | Smoke over a chimney, dust behind wheels and as a whirl, butterflies from flower to flower, swallows, big birds in the warm air, a bird that flies from perch to perch, a kite on its string |
| `flyby.js`                                                                                     | A group of birds that crosses the picture                                                                                                                                                    |
| `blowing-snow.js`, `leaves.js`, `big-wave.js`, `lighthouse.js`                                 | What their names say                                                                                                                                                                         |

### Everything that moves

- **One wind** (`engine/wind.js`). It blows to the side that the real wind blows to (`getWindWay` in `world/weather/wind.js`): we look to the south, and in the southern half of the world to the north. In a shader `uWindSide` is 1 or -1, and `downwind(u.x)` turns a pattern around that drifts. `now.getWind(x)` is how strong it blows at a column now, and `now.getCarry(x, since)` how far it has carried something since a time. Smoke, leaves and spray use the second one, so nothing jumps back when a gust is over.
- **Plants** bend in the shader of the land (`windPush`): boughs slowly, twigs faster, leaves tremble, and a gust runs over the picture. `sway` of the mask says how loose a plant is, and every other plant moves a bit too.
- **Never give a place a speed of its own**, like `sin(uTime * noise(u))`. The clock counts the seconds of the day, so neighbors drift apart, and after an hour a tree is dust. Mix 2 fixed speeds (`swing`), or let a flow start again every few seconds in 2 pictures that take turns (`runDown` in `shaders/stream.js`).
- **Nothing that depends on the distance may go into a noise** near the horizon: one row there holds many meters, and it shows as thin columns. Fade it out with `near`.
- **What code adds has the pixels of a painting**: `inGrain(u)` gives the middle of the painted pixel. Snow, the sun, the moon, mist, glitter and the covered sky use it.
- **Compare with a film of the real thing**, not with a still. A wave runs up in 2 to 3 seconds and drains in 5 or more.

### People, animals and birds

- **Who rests**: `resting.js` has a list for each view. The views are empty places, so all people and nearly all animals are on it. Take a name out, and it comes back in that view. `?life=all` shows everybody.
- **People and animals** of the beach, the harbour, the dry hills and the steppe are puppets of painted parts that bend at their joints (`puppets/`, `hasPuppets`). `tools/painted/make-puppets.py` cuts the parts out of painted sheets.
- **Birds** (`birds/`, `hasBirds`) are painted parts on a small 3D body. `body.js` lays the side view on a cushion, bends the wings at the shoulder and the wrist, and spreads the tail. `poses.js` has the wing beat, the crouch before the jump, the landing with its beats against the air, the 2 steps of closing the wings, and the rest. `flight.js` is a soft line through the space of the view, and the bank and the turn come from it. `perching.js` says when a bird flies and where it sits. `kinds.js` has the numbers of each bird. `tools/painted/make-birds.py` cuts 8 birds: only the gulls fly now.

## 4. Put it in the world

`src/painted/painted-scenes.js` picks the view of a place:

- **The scene gives the season**, and the land and the climate give the view: the fjord on a steep coast with cool summers, the beach on every other coast, the harbour in a town by the sea with 10,000 people or more (in summer it shows its beach), the valley between high mountains with no lake, the forest far from any water where leafy forests grow, the savanna in the dry and warm parts of Africa away from the sea, the rice steps in the warm and wet hills of Asia, the dry hills where olive trees grow, the rainforest where every month is warm and wet, the oasis in a hot desert, the steppe where the winter is cold and there is too little rain for trees, the high dry land over the last tree in the Andes and in Tibet, the tundra near both poles, the lake park in the rest.
- **A big city keeps the lake park** until it has a painting of its own. In summer it goes to the sea. The rice steps show also in a big city: a park with spruces is not true there.
- **Only where its land is there** (`true-land.js`): each of 7 views has a rule for its trees, its mountains and its water. The lake park needs a cold winter and mountains, the olive hills the Mediterranean Sea, the oasis a desert of Africa or Asia away from the sea. Where the rule says no, like in Bangkok, Berlin or Lima, [the sky view](#the-sky-view) shows. `tests/world-views.test.js` has the list of cities.
- **A far city** (`city` in `view.js`) has one line in each view with room for it: `left` and `width` say where its strip lies, `foot` is the row of the ground, `away` how far it is, `haze` how much air lies before it, and `mirror` how clear it is in the water under it. It stands before all land that is farther away, nearer land hides its foot, and clouds pass behind it. The fjord, the forest, the valley and the rice steps have no place for one.
- **The strip of a city** is painted, like the land: `skylines/<id>.webp` with the houses at noon and nothing behind them, its lower edge is the ground, and `skylines/<id>-mask.webp`, red for a window and green for how far away a house is. `skylines.json` lists `{ id, latitude, longitude }`, and `places` when a strip needs another spot in a view. `painted-city.js` finds the strip of a place and says how many windows are lit at an hour. A place with no strip shows an empty horizon. No drawn house or landmark comes into a painting.
- **The season** comes from the climate and the date of the place (`season-stage.js`): the first yellow leaves, bare trees, the first snow, deep snow. The stages are numbers from 0 (spring) to 4 (deep winter), and each pixel has the moment when it turns white, falls or freezes.
- **The snow is the one that really lies**: the weather service says how deep it is (`snow_depth`), and 15 cm cover all. A view with `hasHighTops` keeps some on its mountains. Without an answer, or on a day that the visitor picks, it is the usual snow of the day (`getUsualSnow`): it follows the mean temperature, and melts over some weeks. In spring the grass gets green first, and the leaves come out at about 10 °C (`getWaking`). Where the coldest month is over 10 °C, the trees stay green.
- **Where it is warm all year**, the rain of each month gives a wet and a dry season (`getDryness` in `season-stage.js`): 0 is green, 1 is months after the last rain. The dry hills use it too, together with `getGreenWinterStage`: young grass in January, ripe in May. `now.yearMonth` tells `life.js` the time of the year, the same in the north and in the south. A river follows the rain of the 3 months before (`getLowWater`): 0 is high water, 1 is low water with sandbanks.
- **The steppe** has a year of its own (`getSteppeYear`): it gets green in the first warm month with rain enough, dries out from month to month, and stays gold until the next spring. The rain and snow of its frozen months say how deep the snow gets, and the frost how much ice there is.
- **The high dry land** (`getHighLandYear`) gets green with the rain of a month and of the one before it, freezes with the frost, and has little snow. Places in the rain shadow of the Himalaya stay bare: the climate grid has too much rain there.
- **The tundra** (`getTundraYear`): snow under 1.5 °C, red leaves when the warmest month is over, and ice that grows with the frost of the sea or of a lake, and goes months later. A short list says where a current keeps the sea open or brings ice.
- **One painting for 2 lands** works when it holds only what both have. What belongs to one of them (the house, the animals, the flags) is a sprite, and `getLand` in `life.js` says which one a place gets.
- **The sky is made in code, and is the same in every view.** Never add a painted cloud. A view only says where its sky ends (`skyRow` or `horizon`), and `skyStretch` shows more of a sky in a low strip.
  - Single clouds are real shapes in the air (`engine/cloud-shaders.js`): a flat foot at 1.15 km, heaps that grow with the size of the cloud, light that goes 5 steps through them. The wind carries them, and they grow and melt. Their picture has the painted pixels of the view, and is made in 10 strips over 10 frames (`engine/cloud-maker.js`), so it costs little.
  - Thin clouds high up are 2 patterns in the same picture: threads of ice, and rows of small fleecy ones.
  - A covered sky is a deck (`deckOver` in `engine/shaders.js`). `lumps` says how clear its folds are: a storm has all of them, steady rain most, a grey day some, and snow and fog nearly none.
  - `getPaintedWeather` in `painted-state.js` turns the weather into these numbers, and `getCloudValues` in `engine/lights.js` gives them to the shaders.
  - Without a graphics card the lake shows painted clouds (`engine/flat-clouds.js`).
- **A change is never a cut, and never comes in patches.** The hour, the weather and the season go softly to where they should be (`picture-flow.js`): clouds before rain, flakes before white ground, leaves turn before they fall. So everything in `life.js` must look right at every value between, also `weather.rain` 0.1. Another place fades in as a whole.
- **The art loads when the view is needed**, and only when the land and the climate of the place are read: before that the view is a guess. While it is on its way, only the sky shows. When it does not load, the drawn scene does, and the view tries again after 4 seconds, then 8, 16 and so on.
- **3 views stay ready** (`MOST_READY` in `painted-pictures.js`), the most that a tour has. A view holds about 50 MB of the graphics card, so an older one gives it back.

## 5. A city with views of its own

`src/painted/cities/cities.js` has the cities that are painted, as data: the outline of each one on the map, and its views. A new city is one more entry there, with 1 view or more.

A new city, step by step:

1. **Each view** like every other one: `tools/painted/<view>_painting.py`, then `src/painted/views/<view>/` with its art, `view.js` and `life.js`.
2. **An entry in `cities.js`**: the outline, and the views with a `name` (a screen reader says it) and `shows`. The last view has no `shows`. The order is the one of the arrows. Any number of views works.
3. **An entry in `src/place/start-city.js`**, in the same order: the city as the geocoding API gives it. A first visit from its time zone then opens on it, and every other one on `DEFAULT_CITY` there. A test says when it is missing.
4. **Cases** for the picture tool (`getPaintedCases`) and the speed tool (`tools/speed/time-frames.js`), a line in [the list of places](places.md), and the tests of the rule.
5. **Look at it** with `?city=`, from the search and from the globe, by day and at night, in rain and in snow. A far strip in `skylines/` still shows in the towns around, but not in a view of the city itself: leave out `city` in its `view.js`.

What to know:

- **Each view says when it is at its best**, by the light (`morning`, `day`, `evening`, `night`) and the weather. The first one that fits shows, and the last one is for all the rest. London shows the Thames in rain, fog, under a grey sky, in the evening and at night, and Primrose Hill on clear days and in snow.
- **It changes at most once an hour** (`city-rule.js`), and never for less than an hour, so a short gap in the clouds changes nothing. A visitor who moves the clock or picks a weather sees the other view at once. The old view stays until the art of the new one is there.
- **The visitor can choose too**, with the arrows beside the menu button or a swipe (`ui/scene-switch.js`). They come by themselves for a city with 2 views or more. The choice stays until another place comes, and the scene after the one that shows loads early.
- **Plan it on a map first.** Take the real place, the real height and the direction of the view, and work out where each tower stands in the picture and how big it is. Then nothing is a mix of postcards.
- **`compass: { middle, wide }`** in `view.js` says which way the view looks, in degrees from the north over the east (90 is the east, 180 the south), and how much of the horizon it shows. Then the sun and the moon stand where they really are: behind Parliament on a winter evening, next to the Shard on a December morning. The wind follows it too. Behind us they are not in the picture. Every painting of a real place needs it.
- **A view with no `compass`** looks to the noon sun: to the south, and in the southern half of the world to the north, so there the sun goes from right to left. It is a wide panorama (`getPlaceInPicture` in `world/sky/sun.js`): what stands beside us and behind us is pressed together at its edges, so a summer sunset in the north west is still in it.
- **At night** each window has a moment of its own (`more` of the mask, `uLitWindows`), and some stone gets light from below (`uFloodLight`).
- **Snow in a city** lies on what looks up: `keep_snow_off` in `tools/painted/city_masks.py` keeps it off the walls, and leaves a thin line on their upper edge. Give it the walls and not the roofs.
- **A painting with no bare trees** gets drawn ones: `draw_bare_trees` in `tools/painted/bare_trees.py` needs the trunk, the foot and the height of each tree, and `fill_behind` paints what stands behind them. A big tree near us needs longer last twigs (`finest`), or its crown is a brown blob. Leaves and flowers before a wall: `damstredet_winter.py` takes them away and lets the boards and bricks go on (`borrow`). Only what is green may be a plant in the mask: autumn colors all of it, also a piece of wall between 2 leaves.
- **A big lit hall** is not one flat color: paint its floors, its columns and its back wall into the glass (`light_opera` and `light_glass` in `bjorvika_painting.py`). Its light on the water is wide and soft, the one of a lamp thin.
- **The tide** (`uTide`): paint the river at low water. The shader lets it rise over all that stands in it.
- **Something that passes behind a pier or under an arch** needs its own depth there: each arch is as far away as its pier, and its inside a bit farther.
- **A single tree before a wood** needs a depth that begins with the one of the wood and never gets steep. With a hard step, the mist, the shadow of a cloud and the snow each draw a disc around it.
- **Falling water** (`tools/painted/falling_water.py`): each pixel of it says how long ago its water left the edge, and from which column. The shader moves its threads along those 2 numbers, so they go around each rock, get faster on their way and never start again.
- **Measure the first start of its shader** (`makeWholeScene`) on Windows with an empty cache. The graphics driver copies each function into every place that calls it, so `airOver` or `mirroredAt` in one more branch can cost 10 seconds. Pick the values in the branches, and call it once after them.

## 6. Check it

- `node tools/screenshots/take-screenshots.js after painted-fjord` takes the pictures of a view, always the same to the pixel. Add a new view to `getPaintedCases` in the tool.
- `npm run speed -- --painted --slow --only=fjord` prints the time of a frame on a slow processor.
- `?view=fjord` in the address shows a view at every place.
- Look at 4 hours, all seasons, rain, fog and snow, an upright phone, and one display mode. Zoom in 2 times: feet on the ground, hard lines in the mist, light from one side.

# The sky view

A place that has no true painting gets the sky view: its real sky over a low, dark, quiet line of land. It has no art at all, so it is there at once. `?view=sky` shows it at every place. `src/painted/sky/` has the scene, its shader and the stars.

- **The sky is the one of all painted views** (`SKY_PARTS` in `engine/shaders.js`): the light of the hour, the clouds, rain, snow, hail, fog and lightning. A better sky there is a better sky everywhere.
- **The stars are true, here and in every painted view** (`engine/stars.js` and `engine/star-sky.js`): about 170 bright ones where they really stand, for the latitude, the date and the hour, seen to the south, or to the north below the equator. A new star is a line in the list. The milky way lies where it is too.
- **The place makes the land** (`getSight` in `painted-state.js`): hills by its relief, trees by its rain, grass that is green, dry or under snow by the season, water that freezes, and a town with as many lights as it has people. A big town lights the air and hides the small stars.

# Many pieces

How the lake park is made. The art holds no colors but **color numbers**, and code gives each number its color for the hour, the season and the weather. "pixel" has 1 pixel for a unit, "fine" has 2 (1280 x 720). It is made for flat water behind flat ground, with a city on the far shore.

## Paint the sheets

- **Noon light from the upper left**, no sunset colors, on one flat pure green (`#00ff00`), with some room around every piece.
- The full-width strips are 1536 pixels wide. Everything else in the same scale: **an adult is 41 units tall on the path**, about 100 pixels on a sheet of 1536.
- One sheet for the far strips, one for the near things, one for what is bare or dry. The lake needed 6 sheets, with the animals and the sky.

| Layer, from far to near | In the lake                        | What to watch                                                                                   |
| ----------------------- | ---------------------------------- | ----------------------------------------------------------------------------------------------- |
| Mountains               | `mountains`, 640 x 104 units       | A strip from edge to edge. A far city stands in front of it.                                    |
| Far shore               | `shore`, 640 x 73                  | A strip. It mirrors in the water. Leafy trees are found by their light greens, and turn yellow. |
| Water                   | `water`, 640 x 85                  | Only the ripples count. The color comes from the sky.                                           |
| Ground                  | `bank`, 640 x 113                  | A strip with the path. Its upper edge is the near shore.                                        |
| Things                  | trees, bench, lamp, jetty and boat | Each one alone. A boat may lie beside its jetty: its `outline` cuts it out.                     |
| Front plants            | `plantsLeft`, `plantsRight`        | Dark, in the lower corners, 10 to 15% of the picture.                                           |

- **A tree that loses its leaves is painted twice**, with leaves and bare, on the same trunk. Front plants too: fresh and withered.
- Leaves, bark, ground and wood do not share colors, or code cannot turn only the leaves yellow.
- What moves, or can move, is a piece of its own.
- No city, no text, no people in the painting: code puts them there.

## Cut them

Write a list like [`tools/painted/lake_sheets.py`](../tools/painted/lake_sheets.py): the box of each piece on its sheet, how many sheet pixels make one unit, and its group. Each group gets a palette of its own, up to 63 colors. Then:

```
python tools/painted/cut-view.py <view> <folder with the sheets>
```

It writes `art.webp` and `art.json` for both qualities. The same sheets always give the same files. The picture is WebP without loss, because each grey value is a number. The sheets stay outside this repo. So does the tool that lets the painted people walk: it made `shared/*/people.webp`, and every view uses that one.

## Write view.js

Copy the one of the lake. Every field has its comment there. The main ones:

- **`groups`**: how each group stands in the light (`look`, see `LOOKS` in `engine/colors.js`), what the wind does with it (`kind`), and its autumn colors.
- **`mountains`, `shore`, `water`, `ground`, `things`, `frontPlants`**: the pieces and their places. A tree names its bare one as `winter`.
- **The city**: `city` says where a painted skyline stands, behind the far shore (see "A far city" above).
- **The title** (time, place, weather) stands in the lower left corner of every view, about 190 x 60 units. Nothing important belongs there.
- **People**: `path` has the 2 rows of their feet. `places` has the spots where they stop, each with a way to it from the path. `horizon` makes far people smaller.
- **Light**: `lamps` (the light in the air and on the ground), `windows`, and `lampPaths` for the light on the water.
- **Life**: `chimney`, `owl`, `squirrel`, `frog`, `ducks`, `crowns` (where leaves fall). What a view leaves out does not come.
- **`boat`**: the outline of the boat in the painting of the jetty, the point it rocks around, and its rope. It is drawn between the pixels (`boatOver` in `engine/shaders.js`). Never move a part of a thing by whole pixels alone, column by column or row by row: it looks like a picture on an old screen.
- **`resident`**: somebody who lives there, with fixed spots by hour: `{ name, spots: [{ hours: [7, 11], x, foot, side, pose }] }`. The name is a figure of `life/figures.js`. The lake has none yet.
