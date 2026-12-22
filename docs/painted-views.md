# How to make a painted view

A painted view is one landscape, painted once, that lives through every hour, season and weather. There are 2 kinds:

|                             | One whole painting                                                                                                                                                                                                                                        | Many pieces                                |
| --------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------ |
| **Views**                   | The fjord, the forest, the beach, the harbour, the valley, the savanna, the rice steps, the dry hills, the rainforest, the oasis, the steppe, the high dry land, the tundra, London from the Thames and from Primrose Hill. **The way for every new one** | The lake park                              |
| **The art**                 | One painting of the still land, as it is, and masks that say what each pixel is                                                                                                                                                                           | Pieces on green, in color numbers          |
| **The light**               | Worked out for each pixel on the graphics card                                                                                                                                                                                                            | One color for each number, 64 for a group  |
| **Sharpness**               | Every pixel of the painting shows: 1536 x 864                                                                                                                                                                                                             | 1280 x 720, in fewer colors                |
| **The engine**              | `src/painted/whole/`                                                                                                                                                                                                                                      | `src/painted/engine/`                      |
| **Without a graphics card** | The lake park or a drawn scene shows                                                                                                                                                                                                                      | It has a slower way, in the coarse quality |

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
- **Leafy trees** need a second painting: the same picture with bare trees. Every trunk stays where it is, because the view goes from one to the other pixel by pixel. Snow, autumn colors and dry grass come from code.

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

- **`view.js`**: if it has a second painting (`hasBare`) and the shared people (`hasWalkers`), the water (`SEA` from above, `STREAM_WATER`, `SURF` on a beach, `HARBOUR` for calm water and wet stones that mirror, `WATERFALL` for a stream with a fall over it, `POND` for still water that mirrors the sky and dries up, `FOUNTAIN` for a jet that falls into a basin, `ICE_SEA` for a sea that freezes, `RIVER` for a big river in a city, with a tide), the row of the horizon, the air, the lamps, a lighthouse, where a big city stands (`city`, see step 4), if the year follows the rain (`followsRain`), if the winter is the green time (`hasGreenWinter`), if a river follows the rain (`followsRiver`), if no leaf falls and nothing freezes in any season (`isWarmAllYear`), and if the year is the one of the steppe (`isSteppe`) of the high dry land (`isHighLand`) or of the tundra (`isTundra`). Every field has its comment in `views/fjord/view.js`.
- **`life.js`**: who lives there. `draw` adds sprites to the `stage` for one moment and gives the values and the sounds of the view. It follows from the clock alone, so a moment always looks the same.

| In `src/painted/whole/`                                                                        | What it gives                                                                                                                                                                                |
| ---------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `stage.js`                                                                                     | Draws a sprite, a slice of one, a line or a light at a place, a size and a distance                                                                                                          |
| `floor.js`                                                                                     | The level floor: from a row to a distance, and back                                                                                                                                          |
| `strolls.js`                                                                                   | Who walks where and when. A route can go away from us, or over a bridge                                                                                                                      |
| `walkers.js`                                                                                   | The people and the dog from the side, in any size, with a shadow and a mirror image                                                                                                          |
| `journey.js`                                                                                   | Somebody who comes on a way, stops at some places and goes on                                                                                                                                |
| `standing.js`                                                                                  | Painted animals and people on the floor, as big as their place makes them, with a shadow, their feet in the grass or a mirror image in the water                                             |
| `gulls.js`, `boats.js`                                                                         | Gulls that fly and land, boats that come and go with their wake                                                                                                                              |
| `smoke.js`, `dust.js`, `butterflies.js`, `swallows.js`, `circling.js`, `percher.js`, `kite.js` | Smoke over a chimney, dust behind wheels and as a whirl, butterflies from flower to flower, swallows, big birds in the warm air, a bird that flies from perch to perch, a kite on its string |
| `flyby.js`                                                                                     | A group of birds that crosses the picture                                                                                                                                                    |
| `clouds.js`, `shower.js`, `blowing-snow.js`, `leaves.js`, `big-wave.js`, `lighthouse.js`       | What their names say                                                                                                                                                                         |

## 4. Put it in the world

`src/painted/painted-scenes.js` picks the view of a place:

- **The scene gives the season**, and the land and the climate give the view: the fjord on a steep coast with cool summers, the beach on every other coast, the harbour in a town by the sea with 10,000 people or more (in summer it shows its beach), the valley between high mountains with no lake, the forest far from any water where leafy forests grow, the savanna in the dry and warm parts of Africa away from the sea, the rice steps in the warm and wet hills of Asia, the dry hills where olive trees grow, the rainforest where every month is warm and wet, the oasis in a hot desert, the steppe where the winter is cold and there is too little rain for trees, the high dry land over the last tree in the Andes and in Tibet, the tundra near both poles, the lake park in the rest.
- **A big city keeps the lake park**, because that view has a skyline. In summer it goes to the sea. The savanna, the dry hills, the rainforest, the oasis, the steppe and the high dry land have a skyline too. The rice steps have none yet, and show also in a big city: a park with spruces is not true there.
- **A city belongs to the land** (`city` in `view.js`): `x` and `row` are the middle of its foot, `scale` how big it is, `away` how far, and `haze` how much air lies before it. It stands before all land that is farther away, nearer land hides its foot, and clouds pass behind it. Put it low, in a dip or on the plain, never on a ridge. Its landmark stands a bit right of its middle: keep that spot free.
- **The season** comes from the climate and the date of the place (`season-stage.js`): the first yellow leaves, bare trees, the first snow, deep snow. The stages are numbers from 0 (spring) to 4 (deep winter), and each pixel has the moment when it turns white, falls or freezes.
- **Where it is warm all year**, the rain of each month gives a wet and a dry season (`getDryness` in `season-stage.js`): 0 is green, 1 is months after the last rain. The dry hills use it too, together with `getGreenWinterStage`: young grass in January, ripe in May. `now.yearMonth` tells `life.js` the time of the year, the same in the north and in the south. A river follows the rain of the 3 months before (`getLowWater`): 0 is high water, 1 is low water with sandbanks.
- **The steppe** has a year of its own (`getSteppeYear`): it gets green in the first warm month with rain enough, dries out from month to month, and stays gold until the next spring. The rain and snow of its frozen months say how deep the snow gets, and the frost how much ice there is.
- **The high dry land** (`getHighLandYear`) gets green with the rain of a month and of the one before it, freezes with the frost, and has little snow. Places in the rain shadow of the Himalaya stay bare: the climate grid has too much rain there.
- **The tundra** (`getTundraYear`): snow under 1.5 °C, red leaves when the warmest month is over, and ice that grows with the frost of the sea or of a lake, and goes months later. A short list says where a current keeps the sea open or brings ice.
- **One painting for 2 lands** works when it holds only what both have. What belongs to one of them (the house, the animals, the flags) is a sprite, and `getLand` in `life.js` says which one a place gets.
- **A change** of season, place or weather comes over the picture pixel by pixel. So does the change between a painted and a drawn scene.
- **The art loads when the view is needed**, and only when the land and the climate of the place are read: before that the view is a guess. While it is on its way, only the sky shows. When it does not load, the drawn scene does, and the view tries again after 4 seconds, then 8, 16 and so on.
- **3 views stay ready** (`MOST_READY` in `painted-pictures.js`), the most that a tour has. A view holds about 50 MB of the graphics card, so an older one gives it back.

## 5. A city with views of its own

`src/painted/cities/cities.js` has the cities that are painted, as data: the outline of each one on the map, and its views. A new city is one more entry there, with 1 view or more.

- **Each view says when it is at its best**, by the light (`morning`, `day`, `evening`, `night`) and the weather. The first one that fits shows, and the last one is for all the rest. London shows the Thames in rain, fog, under a grey sky, in the evening and at night, and Primrose Hill on clear days, in snow and in the mist of the morning.
- **It changes at most once an hour** (`city-rule.js`), and never for less than an hour, so a short gap in the clouds changes nothing. A visitor who moves the clock or picks a weather sees the other view at once. The old view stays until the art of the new one is there.
- **Plan it on a map first.** Take the real place, the real height and the direction of the view, and work out where each tower stands in the picture and how big it is. Then nothing is a mix of postcards.
- **`compass`** in `view.js` says which way the view looks. Then the sun stands where it really is: behind Parliament on a winter evening, next to the Shard on a December morning.
- **At night** each window has a moment of its own (`more` of the mask, `uLitWindows`), and some stone gets light from below (`uFloodLight`).
- **The tide** (`uTide`): paint the river at low water. The shader lets it rise over all that stands in it.
- **Something that passes behind a pier or under an arch** needs its own depth there: each arch is as far away as its pier, and its inside a bit farther.

## 6. Check it

- `node tools/screenshots/take-screenshots.js after painted-fjord` takes the pictures of a view, always the same to the pixel. Add a new view to `getPaintedCases` in the tool.
- `npm run speed -- --painted --slow --only=fjord` prints the time of a frame on a slow processor.
- `?view=fjord` in the address shows a view at every place.
- Look at 4 hours, all seasons, rain, fog and snow, an upright phone, and one display mode. Zoom in 2 times: feet on the ground, hard lines in the mist, light from one side.

# Many pieces

How the lake park is made. The art holds no colors but **color numbers**, and code gives each number its color for the hour, the season and the weather. "pixel" has 1 pixel for a unit, "fine" has 2 (1280 x 720). It is made for flat water behind flat ground, with a city on the far shore.

## Paint the sheets

- **Noon light from the upper left**, no sunset colors, on one flat pure green (`#00ff00`), with some room around every piece.
- The full-width strips are 1536 pixels wide. Everything else in the same scale: **an adult is 41 units tall on the path**, about 100 pixels on a sheet of 1536.
- One sheet for the far strips, one for the near things, one for what is bare or dry. The lake needed 6 sheets, with the animals and the sky.

| Layer, from far to near | In the lake                        | What to watch                                                                                   |
| ----------------------- | ---------------------------------- | ----------------------------------------------------------------------------------------------- |
| Mountains               | `mountains`, 640 x 104 units       | A strip from edge to edge. The skyline of the city stands in front of it.                       |
| Far shore               | `shore`, 640 x 73                  | A strip. It mirrors in the water. Leafy trees are found by their light greens, and turn yellow. |
| Water                   | `water`, 640 x 85                  | Only the ripples count. The color comes from the sky.                                           |
| Ground                  | `bank`, 640 x 113                  | A strip with the path. Its upper edge is the near shore.                                        |
| Things                  | trees, bench, lamp, jetty and boat | Each one alone. A boat may lie beside its jetty: `isBoat` tells them apart.                     |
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
- **The city**: `city.row` is the row that the buildings stand on, behind the far shore.
- **The title** (time, place, weather) stands in the lower left corner of every view, about 190 x 60 units. Nothing important belongs there.
- **People**: `path` has the 2 rows of their feet. `places` has the spots where they stop, each with a way to it from the path. `horizon` makes far people smaller.
- **Light**: `lamps` (the light in the air and on the ground), `windows`, and `lampPaths` for the light on the water.
- **Life**: `chimney`, `owl`, `squirrel`, `frog`, `ducks`, `crowns` (where leaves fall). What a view leaves out does not come.
- **`resident`**: somebody who lives there, with fixed spots by hour: `{ name, spots: [{ hours: [7, 11], x, foot, side, pose }] }`. The name is a figure of `life/figures.js`. The lake has none yet.
