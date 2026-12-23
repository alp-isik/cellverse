# How to make a painted view

A painted view is one landscape, painted once, that lives through every hour, season and weather. The painting shows a summer noon. Masks say what each pixel is, and the graphics card gives it the light, the season, the water, the wind and the weather of the moment.

Places in a view are in **units**: every view is 640 wide and 360 high. x counts from the left, and `foot` is the row that a thing stands on. The engine is `src/painted/whole/`. The lake park is older and works in another way: see [The lake park](#the-lake-park).

## 1. Paint it

The painting is 1536 x 864 (16:9), on a sheet of 1536 x 1024 with a black bar of 80 pixels at the top and at the bottom. The paintings stay outside this repo.

- **A real place is planned on a map first:** the real spot, height and direction, and where each tower stands in the picture and how big it is. Else it becomes a mix of postcards.
- **Noon light from the upper left.** No mist, no rays, no sunset: code makes them.
- **Empty.** No people, animals, boats, clouds, birds, waves, or anything else that moves or changes. The sky is one flat light blue with a hard edge to the land.
- **Calm water** in its own colors: deep, shallow, paler toward the horizon. White surf at rocks is fine, the tool takes it out. A river with a tide is painted at low water.
- **Nothing important in the lower left corner** (220 x 70 units): the title stands there.
- **Leafy trees** need a second painting with bare trees, where every trunk stays on its pixels. Snow, autumn colors and dry grass come from code. With only some trees, `draw_bare_trees` in `bare_trees.py` draws them (it needs the trunk, foot and height of each), and `fill_behind` paints what stands behind. A big near tree needs longer last twigs (`finest`), or its crown is a brown blob. `damstredet_winter.py` takes leaves and flowers off a wall and lets its boards and bricks go on (`borrow`).
- **A wet and a dry season** need a second painting too. Paint the green one first, and give it as the model for the dry one. Where the 2 do not meet, `fix_bare` in the list keeps the first.
- **Flowers of one season** may be in the painting: the mask calls them `flower`, and out of their season each shows the grass beside it (`uBloom`, see the hills).
- **What moves** comes on its own sheets, on flat green (`#00ff00`), with room around each piece. Green plants come on flat pink (`#ff00ff`): the tool sees it by the first pixel.
- **A wave** ends in loose streaks. A foot on a straight line of foam looks like a sticker.
- **A far coast or an iceberg** can be a sprite with a level foot at its water line, so one bay is right for many coasts (`uMirrorOnWater` keeps its mirror image off the land).
- **One painting for 2 lands** holds only what both have. The rest (a house, flags) are sprites, and `getLand` in `life.js` picks them.

## 2. Write its list

Copy [`fjord_painting.py`](../tools/painted/fjord_painting.py) to `tools/painted/<view>_painting.py`. `describe` says what each part of the painting is, by its color and by rough shapes around it:

| The mask says          | For what                                                                                                                                                                                                              |
| ---------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| What it is (`set`)     | Its season, snow, wind and light: `rock`, `grass`, `leaf`, `needle`, `water` ...                                                                                                                                      |
| How far away (`away`)  | Haze, fog, mist, shadows of clouds. 1 is the floor at the lower edge, 60 the horizon. `lay_floor` for the sea, a beach or a slope (its horizon lies higher, see `views/valley/view.js`), `stand_on_floor` for a cliff |
| How it moves (`sway`)  | How far the wind moves it, 0 to 1. For water: how far the shore is, or how far the foot of the thing that mirrors in it (`measure_mirror`)                                                                            |
| When it falls (`turn`) | Leaves, and all that the dry season changes: 0 is first, 1 never. For water: where the foam is                                                                                                                        |
| When snow covers it    | Worked out: ledges and tops first, steep rock never. `snow_late` moves it for a part                                                                                                                                  |

```
python tools/painted/make-whole.py <view> <folder with the paintings>
```

It writes `src/painted/views/<view>/fine`, `pixel` and `first`: a small copy of the fine art, about 100 KB, that a visitor sees while the fine one is on the way (`?art=fine` skips it). Then **check the masks** at noon, sunset, night, in deep snow and in fog: a wrong one shows as a hard line.

- **Only what is green may be a plant.** Autumn colors all of it, also a piece of wall between 2 leaves.
- **A tree before the open sky** is `crown` in the mask: when its leaves fall, the real sky shows between the twigs (see the steppe). Its bare twigs over the open sky are `twig`.
- **The blue of the painted sky** is in the thin twigs and at the rim of the leaves too, and would hang in the air in the evening. `day_sky.py` takes it out of both paintings, and `make-whole.py` stops when some is left (`find_day_sky` in `check_painting.py`). Light blue hills between the twigs: say in the list where they begin (`LOWEST_SKY`, one row or one for each column).
- **A thing before a far wall** needs all of its own pixels: the shaded side of a spruce, the dead leaves of a palm, the whole rope. What is missing goes with the wall, and fog tears holes in it. A rough shape around it takes a rim of the wall along, and fog draws that shape: follow the painted edge.
- **Blue ice before the sky** has the color of the sky. `flood` takes only what hangs together with the top of the picture.
- **A single tree before a wood** needs a depth that begins with the one of the wood and is never steep. With a hard step, mist, cloud shadows and snow each draw a disc around it.
- **What passes behind a pier or under an arch** needs its own depth: each arch is as far away as its pier, its inside a bit farther.
- **A big tree near us before a wood:** toward its edge its depth goes over into the one of the wood, and only its bright leaves stay in front (`inner` in `primrose_painting.py`). Else mist draws its outline as a hard line, most of all in winter.
- **What stands behind a bare crown** has its own depth, also between the twigs. With the depth of the crown, fog leaves a dark blob in the wood. When it lies far behind a near tree, the leaves are `near_leaf`: they are as far away as `leavesAway` in `view.js` says until they fall. `make-whole.py` stops at a hard step (`find_fog_edges` in `check_painting.py`). In a view with no bare painting it looks at the summer. Boughs that code draws have the depth of their tree: put them in `p.boughs`, or the check stops at each one.
- **A window behind a crown** is `lit_leaf`: a leaf until it falls, and then a window with its light. `light_behind` in `city_windows.py` finds them. Without it, the houses go dark at night in a straight line where the summer crowns end.
- **A straight line through one thing** in fog means that a box in the list ends there. `find_fog_cuts` finds it, in summer and in winter. Look at each line. One that is the real end of a thing, such as the foot of a wall, goes into `REAL_EDGES` of the list: from then on `make-whole.py` stops at any new one. A view without `REAL_EDGES` only gets a message.
- **A gutter, a pipe, a chimney and a bracket** have the depth of their house. Never find a far thing by its color alone: gray is also the color of a near gutter, and fog then takes it off the wall. No check finds this one: look at each house in fog.
- **Snow in a city** lies on what looks up. Give `keep_snow_off` (`city_masks.py`) the walls, not the roofs. Bare trees need `frost_trees`, or a wood is one white wall.
- **What the painting has wrong or misses** can be drawn by code before the masks are made: the lamps and the pier of the Thames (`thames_lamps.py`, `thames_pier.py`), the 3 white blocks at Primrose Hill (`draw_blocks`).
- **What the painting has wrong** is put right in `<view>_repairs.py`, in both paintings, before the masks are made: a bridge that ends in the air, a path with a hole in it. `paint_over.py` lets a wall, a floor or leaves go on where a wrong thing stood.
- **A row of street lamps** is one good lamp of the painting, set again and again (`street_lamps.py`). `lights/karljohan.json` holds the roadway and each lamp: its column, the row of its foot, its size and the side of its arm. `tests/street-lamps.js` finds one on the road, or one with the wrong size for its place.
- **Follow each path, bridge, stair, rail, fence and stream from end to end** before a painting goes in: can a person or the water really go there? The end of a bridge and the lamps of a path go into `STANDS_ON` of the list: `make-whole.py` stops when one stands on the wrong thing.
- **A lamp far away** has a thin post that stands on something. `lamps.json` of the view holds each one, for the light in the app and for `far_lamps.py`, that draws the posts. Without a post, the light hangs over bare ground at night.
- **A shape around a house must not reach into the sky.** That piece stays day blue at night and in snow. `make-whole.py` stops there too (`check_painting.py`).
- **Falling water** (`falling_water.py`): each pixel says how long ago its water left the edge, and from which column. So the threads go around each rock and get faster.
- **The lights of a city** stand in `tools/painted/lights/<view>.json`: each window and lamp. After a repair of the painting, check that list too, or a light glows where nothing is.
- **A big lit hall** is not one flat color: paint its floors, columns and back wall into the glass (`light_opera` in `bjorvika_painting.py`). Its light on the water is wide and soft, the one of a lamp thin.

## 3. Write view.js and life.js

**`view.js`** says what the view has. Copy the one that is most like it: a search for a field shows who uses it, and `painted-state.js` shows what it does.

| Field                                                                                                  | What it says                                                                                                                                                                                                                           |
| ------------------------------------------------------------------------------------------------------ | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `name`                                                                                                 | What the title calls it. A real place: its real name, as people there write it ("Vøyenfallene, Akerselva"). A painting of a kind of land: what it is ("A fjord")                                                                       |
| `loadLife`                                                                                             | `() => import("./life.js")`: the page loads what lives in a view only when it shows                                                                                                                                                    |
| `isFreshWater`                                                                                         | Its water freezes near the sea too                                                                                                                                                                                                     |
| `horizon`, `skyRow`, `skyStretch`                                                                      | Where the sky ends, and how much of it a low strip shows                                                                                                                                                                               |
| `compass: { middle, wide }`                                                                            | Which way it looks, in degrees from the north over the east, and how much of the horizon it shows. Then the sun, the moon, the stars and the wind are right. **Every real place needs it.** Without it, the view looks to the noon sun |
| `focus`, `air`, `mist`, `lamps`, `lighthouse`                                                          | The column that a narrow screen shows, the haze, the lights                                                                                                                                                                            |
| `city`                                                                                                 | Where the far skyline of a big city stands (step 4)                                                                                                                                                                                    |
| `hasBare`, `hasHighTops`, `hasBirds`, `walkers`, `puppets`, `hasFurniture`                             | A second painting, mountains that keep their snow, and which shared figures it loads: the gulls, the people and animals by the names of who can show (they load only when one of them does), and furniture that always stands there    |
| `followsRain`, `followsRiver`, `hasGreenWinter`, `isWarmAllYear`, `isSteppe`, `isHighLand`, `isTundra` | Which year it follows (step 4)                                                                                                                                                                                                         |

**`life.js`** says what moves, and what water the view has: `export { SEA as WATER } from ...`. It is one of `whole/shaders/`: `SEA` (from above), `SURF` (a beach), `HARBOUR` (calm water, wet stones), `STREAM_WATER`, `WATERFALL`, `POND` (still, dries up), `FOUNTAIN`, `ICE_SEA` (freezes), `RIVER` (a city river with a tide), open water with wind on it (`makeOpenWater`), a lake that freezes (`makeLake`), or an own one from `RIVER_PARTS`. `draw` adds sprites to the `stage` for one moment, and gives the values and the sounds of the view. It follows from the clock alone, so a moment always looks the same. Only what stops and goes on from there keeps a sum, like the sails of the mill in a storm. The parts to use are in `src/painted/whole/`, each with a comment at its top: `stage.js` (draws a sprite at a place and a distance), `floor.js` (from a row to a distance), `boats.js`, `gulls.js`, `smoke.js`, `leaves.js`, `flag.js`, `clock-hands.js`, `lighthouse.js` and others.

### Rules for everything that moves

- **Compare it with a film of the real thing**, never with a still. A wave runs up in 2 to 3 seconds and drains in 5 or more. Check it late in the day too: the clock counts to 86,400 seconds, and what is right in the first minute can be noise in the evening.
- **One wind** (`engine/wind.js`). `now.getWind(x)` is how strong it blows at a column now, `now.getCarry(x, since)` how far it has carried something: smoke, leaves and spray use that one, so nothing jumps back after a gust. In a shader, `uWindSide` is 1 or -1, and `downwind(u.x)` turns a pattern around.
- **Never multiply the time by something that changes**, like the wind or the rain. The thing would jump. Take the sum until now (`windTravel`), or mix 2 waves that have one speed each (`flag.js`).
- **To the side goes with `now.windSide`**, or a flag, smoke or dust blows against the rain. `getCarry` has the side in it already.
- **A painted thing that floats** rides on `uAfloat` (`shaders/land.js`): its pixels have a `sway` of 1 in the mask, and a rope less and less up to the quay. See the ship in `harbour_painting.py`.
- **An event of `getMoments` ends with its slots** (26 seconds each). Give a boat enough of them for its whole way, or it is gone on open water.
- **Never give a place a speed of its own**, like `sin(uTime * noise(u))`. Neighbors drift apart, and after an hour a tree is dust. Mix 2 fixed speeds (`swing`), or let a flow start again in 2 pictures that take turns (`runDown` in `shaders/stream.js`).
- **No noise near the horizon that depends on the distance:** it shows as thin columns. Fade it out with `near`.
- **What code adds has the pixels of the painting:** `inGrain(u)`.
- **Nobody fades in or out.** Who comes, comes over the edge, out of a door, or from behind something.
- **A solid thing moves as one body**, never column by column.
- **Who rests** is in `resting.js`, by view. The views are empty places: people and nearly all animals rest, because they do not move like real ones yet. `?life=all` shows them. People and animals are painted parts with joints (`puppets/`, `make-puppets.py`), birds are painted parts on a small 3D body (`birds/`, `make-birds.py`). Only the gulls fly now.

## 4. Put it in the world

`painted-scenes.js` picks the view by the land and the climate, and `true-land.js` says where its land is not there: then [the sky view](#the-sky-view) shows. Add the view to both, and its cities to `tests/world-views.test.js`. `node tools/screenshots/take-small-pictures.js <name>` makes its small picture for the menu. Which land gets which view: [features](features.md#the-places).

- **The season** (`season-stage.js`) is a number from 0 (spring) to 4 (deep winter), from the climate and the date. Each pixel has the moment when it turns white, falls or freezes. In spring the grass gets green first, and the leaves come at about 10 °C (`getWaking`). Where the coldest month is over 10 °C, trees stay green.
- **The snow is the one that really lies** (`snow_depth` of the weather service): 15 cm cover all. It holds for the whole day at the place, and goes over into the usual snow of the season (`getUsualSnow`) within 3 days. Without an answer it is the usual snow.
- **Other years:** `getDryness` (the rain gives a wet and a dry season), `getLowWater` (a river follows the rain of 3 months), `getGreenWinterStage` (olive land), `getSteppeYear`, `getHighLandYear`, `getTundraYear`.
- **The sky is made in code, the same in every view.** Never add a painted cloud. A new weather is a set of numbers (`getPaintedWeather` in `painted-state.js`).
- **A change is never a cut** (`picture-flow.js`): clouds before rain, flakes before white ground. So everything in `life.js` must look right at every value between, also `weather.rain` 0.1.
- **The far skyline of a big city** is painted too: `skylines/<id>.webp` with nothing behind the houses and the ground at its lower edge, `<id>-mask.webp` (red: a window, green: how far away a house is), and a line in `skylines.json`. In `view.js`, `city` says where it stands: `left`, `width`, `foot`, `away`, `haze` and `mirror`. A place without a strip has an empty horizon. No drawn house or landmark comes into a painting.
- **At most 5 views stay loaded,** and 3 on a phone (`MOST_READY`): the art of each one holds about 40 MB of the graphics card.

## 5. A city with views of its own

1. **Each view** as above, with a `compass`, and without `city` in its `view.js`.
2. **An entry in `src/painted/cities/cities.js`**: the outline of the city, and its views with `shows` (the light and the weather when it is at its best). The first one that fits shows, so the last one has no `shows`. The order is also the one of the arrows.
3. **An entry in `src/place/start-city.js`**, in the same order. A first visit from its time zone then opens on it.
4. **Look at it** with `?city=`, from the search and from the globe, by day, at night, in rain and in snow.

- A view stays for at least an hour (`city-rule.js`), so a short gap in the clouds changes nothing. The visitor can choose with the arrows or a swipe.
- **The night is logical:** each window belongs to a home, an office or a hall, glows as a whole, and follows its hours (`more` of the mask, `uLitWindows`). Some stone gets light from below (`uFloodLight`). The open steel of the Eiffel Tower shines from inside (`uSteelShine`). Its hours are in `src/painted/cities/tower-light.js`, for this view and for the skyline of Paris.
- **The tide** (`uTide`) rises over all that stands in the river.

## 6. Check it

- A new view gets one plain case in the screenshot and the speed tool by itself. Add the hours, seasons and weather that change it to `getPaintedCases` in `tools/screenshots/take-screenshots.js`, and its slowest moment to `tools/speed/time-frames.js`.
- `node tools/screenshots/take-screenshots.js after painted-<view>` takes its pictures, and `npm run speed -- --slow --only=<view>` the time of a frame on a slow processor.
- `node tools/world-check/film.js films.json <folder>` films it and finds jumps, and `still.js` there takes one picture of a real place and moment.
- `?view=<view>` shows it at every place. Look at 4 hours, all seasons, rain, fog, snow and an upright phone. Zoom in 2 times: feet on the ground, no hard lines in the mist, light from one side.
- **Measure its first start** on Windows with an empty cache. The driver copies each shader function into every place that calls it, so one more `airOver` or `mirroredAt` in a branch can cost 10 seconds. Pick the values in the branches, and call it once after them.

## The sky view

A place with no true painting shows its real sky over a low, dark line of land. It has no painting to load, so it is there at once. `src/painted/sky/` has it, and it shares the sky of all painted views (`SKY_PARTS` in `engine/shader-sky.js`): a better sky there is better everywhere.

- **The stars** (`engine/stars.js`, `star-sky.js`) and the milky way stand where they really are. A new star is a line in the list.
- **The place makes the land** (`getSight` in `painted-state.js`): hills by its relief, trees by its rain, snow, ice, and a town with as many lights as it has people.
- **A city with a painted skyline** shows that strip in place of the lights (`views/sky/places.js`): which part stands near the middle for an upright phone, if open water lies before it, and the tower with a light of its own. The land gets level under it, and its ends sink behind the trees, so no edge shows. The season of its trees and the snow on its roofs is `uCitySeason` in `cityAt`: the other views do not send it yet.

## The lake park

The first painting works with **color numbers**: its art holds no colors, and code gives each number its color for the hour, the season and the weather (`lake-engine/`, `engine/colors.js`). Its edges are coarser, so it is on the plan to be painted again as one whole painting. New views do not work this way.

- [`lake_sheets.py`](../tools/painted/lake_sheets.py) is its list: the box of each piece, its scale and its group (up to 63 colors each). `python tools/painted/cut-view.py lake <folder with the sheets>` writes `art.webp` and `art.json`. The picture is WebP without loss, because each grey value is a number.
- [`view.js`](../src/painted/views/lake/view.js) has its pieces, their light and their places, each with a comment.
