# How to make a painted view

A painted view is one landscape, painted once, that lives through every hour, season and weather. The lake park (`src/painted/views/lake/`) is the first one, and the example for the next. This guide says what to paint, how to cut it, and what to write down.

## How it works

The art holds no colors but **color numbers**. Code gives each number its color for the hour, the season and the weather, so one painting is enough for a whole year. The same goes for the snow, the ice, the yellow leaves, the shadows and the lamp light: they are other colors for the same numbers.

| Folder                          | What it holds                                                                   |
| ------------------------------- | ------------------------------------------------------------------------------- |
| `src/painted/views/<view>/`     | One view: `view.js` says what stands where, `fine/` and `pixel/` hold its art   |
| `src/painted/shared/`           | The art for all views: the people and the dog, the clouds, the gulls            |
| `src/painted/engine/`           | The engine: colors, seasons, water, shadows, the program for the graphics card  |
| `src/painted/life/`             | Who lives in a view: people, birds, ducks, small animals, smoke, a resident     |
| `src/painted/painted-scenes.js` | Which scenes of the world are painted, and with which view                      |
| `src/painted/painted-state.js`  | What a view gets from the real world: sun, moon, weather, date, northern lights |
| `tools/painted/`                | The tool that cuts the paintings into art                                       |

Places are in **units**: a view is always 640 units wide and 360 high. "pixel" has 1 pixel for a unit, "fine" has 2 (1280 x 720). x counts from the left edge, and `foot` is the row that a thing stands on.

## 1. Paint the sheets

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

## 2. Cut them

Write a list like [`tools/painted/lake_sheets.py`](../tools/painted/lake_sheets.py): the box of each piece on its sheet, how many sheet pixels make one unit, and its group. Each group gets a palette of its own, up to 63 colors. Then:

```
python tools/painted/cut-view.py <view> <folder with the sheets>
```

It writes `art.webp` and `art.json` for both qualities. The same sheets always give the same files. The picture is WebP without loss, because each grey value is a number. The sheets stay outside this repo. So does the tool that lets the painted people walk: it made `shared/*/people.webp`, and every view uses that one.

## 3. Write view.js

Copy the one of the lake. Every field has its comment there. The main ones:

- **`groups`**: how each group stands in the light (`look`, see `LOOKS` in `engine/colors.js`), what the wind does with it (`kind`), and its autumn colors.
- **`mountains`, `shore`, `water`, `ground`, `things`, `frontPlants`**: the pieces and their places. A tree names its bare one as `winter`.
- **The city**: `cityRow` is the row that the buildings stand on, behind the far shore.
- **The title** (time, place, weather) stands in the lower left corner of every view, about 190 x 60 units. Nothing important belongs there.
- **People**: `path` has the 2 rows of their feet. `places` has the spots where they stop, each with a way to it from the path. `horizon` makes far people smaller.
- **Light**: `lamps` (the light in the air and on the ground), `windows`, and `lampPaths` for the light on the water.
- **Life**: `chimney`, `owl`, `squirrel`, `frog`, `ducks`, `crowns` (where leaves fall). What a view leaves out does not come.
- **`resident`**: somebody who lives there, with fixed spots by hour: `{ name, spots: [{ hours: [7, 11], x, foot, side, pose }] }`. The name is a figure of `life/figures.js`. The lake has none yet.

## 4. Put it in the world

Add the scenes that the view shows to `src/painted/painted-scenes.js`, each with its season. The rest follows by itself:

- **The season** comes from the climate and the date of the place (`season-stage.js`): the first yellow leaves, bare trees, the first snow, deep snow. The stages are numbers from 0 (spring) to 4 (deep winter), and each pixel has the moment when it turns white, falls or freezes (`engine/season.js`).
- **A change** of season, place or weather comes over the picture pixel by pixel. So does the change between a painted and a drawn scene.
- **The art loads when the view is needed.** While it is on its way, only the sky shows. When it does not load, the drawn scene does.

## 5. Check it

- `node tools/screenshots/take-screenshots.js after painted` takes the pictures of every season and weather, always the same to the pixel. Add the new view to `getPaintedCases` in the tool.
- `npm run speed -- --painted` prints the time of a frame, also with a slow processor.
- Look at 4 hours (7, 13, 20 and 23), all seasons, rain and snow, an upright phone, and one display mode.

## What the engine cannot do yet

The lake is flat water behind flat ground. Other landscapes need more, and that is work in the engine, not only in the view:

- Ground that runs away from us as one floor (a beach, a quay), where each row moves by its depth.
- A view with no water, or with no far shore.
- People much bigger or smaller than in the lake (24 to 80 units).
- A second title spot, for a view where the lower left corner matters.
