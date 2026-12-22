# How the code works

A guide to `src/`. Read the first part, then only the part you work on. The comment at the top of each file says what the file does, and the values and their reasons stand next to the code.

## The folders

| Folder         | What it holds                                                                                                                  |
| -------------- | ------------------------------------------------------------------------------------------------------------------------------ |
| `src/core/`    | Helpers that know nothing about the picture: the page time, the browser storage, the test values in the address, math          |
| `src/place/`   | The facts of the shown place: its name, climate, land and water                                                                |
| `src/world/`   | Everything drawn on the canvas behind the clock: the scenes, the sky, the weather, the globe                                   |
| `src/cells/`   | The display modes (Mosaic, ASCII and the others). It imports nothing from the app, so another app can use it                   |
| `src/painted/` | The painted views, like the lake park: the engine, who lives in them, and their art (see [painted-views.md](painted-views.md)) |
| `src/ui/`      | The parts on top of the canvas: the title, the city search, the menu                                                           |

`src/index.js` starts the app.

In `src/world/`:

| Where to find                                     | File or folder                                                      |
| ------------------------------------------------- | ------------------------------------------------------------------- |
| The frame loop: what is drawn, in which order     | `frame-loop.js`, and `world-view.js` for the scenes in view         |
| A whole scene, like spring or the harbour         | `scenes/`, with the table of all scenes in `scenes/scene-table.js`  |
| A tree, a pine, a palm, grass                     | `plants/`                                                           |
| The mountains, water, fields, farms, paths, bench | `land/`                                                             |
| The sun, the moon, the stars, the clouds          | `sky/`                                                              |
| Rain, snow, fog, hail, frost, wind, cloud shadows | `weather/`                                                          |
| The people, the dog, the animals, the birds       | `life/`                                                             |
| The skyline, the landmarks, the balloons          | `city/`                                                             |
| The strip between two scenes                      | `joins.js` and `join-trees.js`                                      |
| Which scenes a place gets, and which one shows    | `season.js` and `camera.js`                                         |
| The dark plants in the corners of the screen      | `foreground/`                                                       |
| The Earth from space                              | `globe/`                                                            |
| Tools that every drawing uses                     | `drawing/`: the canvas and its cache, colors, shapes, sizes, models |

## How a frame is drawn

1. `onScreenFrame` in `frame-loop.js` runs once for each frame of the screen. `frame-rate.js` says if it is time to draw: 30 times a second for a still scene, 60 while the camera moves or the day runs fast.
2. `drawScene` works out the state of the sky: the hour, the sun times, the moon phase, the colors, the weather. When the scene the camera shows is a painted one (`painted/painted-scenes.js`), `drawPaintedWorld` draws it on a canvas of its own under `#background`, and steps 3 and 4 fall away.
3. The sky goes on its own hidden canvas. Then `drawWorld` in `world-view.js` draws each scene and join that is in view on a hidden canvas of its own, and puts them side by side on the screen.
4. In front of that come the rain, the snow and the fog, then the dark foreground plants. They stand still on the screen when the camera moves.
5. In the Globe view, `drawGlobe` draws the Earth in place of the scene, or over it on the way between the two.
6. Last, `showLook` in `ui/look.js` turns the finished picture into the picked display mode, and `updateShade` in `ui/title-shade.js` puts a soft dark edge around the letters of the title.

## The painted views

- A painted view and the drawn world never show side by side. `#background` lies over the painted canvas and is empty while a painted view shows. The globe still draws on `#background`, so it fades over both.
- A change inside a painted view is soft: `painted/picture-flow.js` stands between the app and the engines. The menu, the date and the weather jump, and the flow gives the engines numbers that go there in 2 to 4 seconds (`engine/spring.js`), each part after the one that comes before it in nature. A new goal in the middle goes on from what shows.
- `fadeNumber` in the state asks an engine for a plain soft fade from its last picture (`makeShower` in `engine/graphics.js`): at another place, and for every change when the visitor asked for less motion. Another view fades with CSS (`.is-leaving`), and a drawn scene clears `#background` (`world/picture-change.js`).
- A speed that follows the wind must not be multiplied by the time: the wind changes from frame to frame, so the thing would jump. Take `windTravel`, how far the wind has blown so far.
- A painted scene has no join. So with one in the world, the tour goes in steps, and the camera slides only between two drawn scenes (`isGlidingTour` and `isPaintedOnTheWay` in `camera.js`).
- A city with paintings of its own (`painted/cities/`) picks one of its views by the light and the weather. `cities.js` is the data, `city-rule.js` the rule, and `pickCityView` in `painted-scenes.js` gives it the hour and the weather of the page.
- `painted-state.js` is the only file that reads the app for a painted view. The engine gets a plain state and knows no place, no clock and no menu.
- Motion in a painted view runs on the world clock, plus the date and hour at the start, so each day has other people. Only their number follows the hour that shows.
- `sky/` draws the sky over a place that has no true painting (`true-land.js` says where that is), in one program.
- There are 2 engines for the paintings. `engine/` draws the lake park from color numbers, and `whole/` draws a view that is one painting, like the fjord, by lighting each of its pixels. Both take the same state and give `{ draw, grid }`, so the page does not know which one it has (`painted-pictures.js`).
- The sound follows the picture (`sound/soundscape.js`): beds that never stop, small sounds on top with uneven gaps, and recordings of what lives there (`sound/recordings.js`, a file in `sound/recordings/` plays by itself). How to measure it: `tools/sound/README.md`.
- What both engines share is in `engine/`: the start of WebGL (`graphics.js`), the sky and the weather as numbers (`lights.js`) and as shader code (`shaders.js`), and the clouds (`cloud-maker.js`, `cloud-shaders.js`).
- `puppets/` bends painted parts of people and animals, `birds/` does it in 3D, and both draw on a sheet that `whole/` takes its sprites from. `resting.js` says who does not show.
- `whole/` paints in 3 steps: the land with its water (`shaders/land.js`), which also writes how far each pixel is, then every sprite from far to near (`stage.js`, `shaders/sprites.js`), then rain, snow and beams (`shaders/front.js`).
- What lives in a whole painting has no memory: every place follows from the clock (`strolls.js`, `gulls.js`, `boats.js`, `views/*/life.js`). So a frame never depends on the one before it.
- Without a graphics card (WebGL 2) the processor draws the numbers of the lake park, coarse and with less in the air (`engine/flat-screen.js`). The whole paintings need the card: without it, the lake park or a drawn scene shows.
- The drawn lake scenes (spring, summer lake, autumn, winter, mild winter) the drawn beach and the drawn harbour are the spare: they show when the art does not load, and with `?painted=off`.

## The grid and the canvas

- The screen shows 320 x 180 steps (`WIDTH`, `HEIGHT`). The canvas has 2 pixels for each step, and CSS scales it up. `FINE_PIXEL` is one canvas pixel, half a step.
- The world is 188 steps tall (`WORLD_HEIGHT`), and the screen shows it from row 8 down (`VIEW_TOP`). So y in the world is 8 more than y on the screen. The horizon is at world y 100, the shore at 140, the walk path at 175.
- Layers, caches and ground fills use `WORLD_HEIGHT`. Only what is in front of the camera uses `HEIGHT`: rain, snow, hail, fog, the flash, the foreground plants, the globe.
- `ctx` is the canvas that all drawing functions draw on. It is the screen, or a hidden canvas while a layer or a cached part is drawn (`drawWith`).

## The cache and the colors

The parts that stand still (mountains, forests, buildings, trees) take long to draw, so they are drawn once and copied in each frame.

- `drawCached(name, colors, drawPart)` keeps one picture for each name. It draws the part again only when its colors, the city or the land of the place change. Two scenes that show at once need two names.
- A part is drawn in its **day colors**. Dawn, dusk and night are a tint laid over a copy of the picture. So a fast sunset makes new copies, and does not draw every leaf again.
- So `drawPart` must use the colors it gets, never the colors from outside. Else the part gets the tint twice.
- A light that is always on uses `drawLight`, and a light only at night `drawNightLight`. A part that the night darkens less, like snow in the moonlight, uses `drawWithTintShare`.
- `makeShownColors` in `colors.js` makes the colors of a scene for now. `deriveColors` makes a set from them, like the green of one pine.
- Moving parts (water, people, smoke, a palm) are drawn in every frame, in the tinted colors.

## Scenes, models and joins

- Each scene file has the same parts: its colors, its models, and the functions `scene-table.js` describes. `land-and-models.js` draws the part that is the same in most scenes.
- A **model** (`drawing/models.js`) is one thing in a scene, like a tree or the cabin: a name, a box, and how to draw it. A moving part goes in its `drawEachFrame`. `fitsPlace` says if it grows at the shown place, like the palms.
- The scenes of a place stand in a ring, side by side, with a **join** of half a screen between each two. `getPlaceSceneRing` in `season.js` picks them: only the seasons the place really has, the desert for a hot desert, more summer scenes where it is summer all year.
- A join is made from the scenes on both sides. Each one goes on into the strip and fades out across it, and the edges of the ground and the water bend from one scene to the other. Next to the beach nothing fades: the mountains sink into the sea, and the far shore ends in a cape.
- Everything that goes on across a join (mountains, fields, buildings, paving) takes its pattern from the x in the world (`worldOffsetX`), not from the x in the scene.

## Random patterns

- `pseudoRandom(x, y)` always gives the same number for the same x and y. Use it for a pattern that must not change between frames.
- `makeRandomPoints` and `withSeededRandom` make random lists once, from a fixed seed. Give each one a seed that no other in the file uses.

## Time

- `core/time.js` holds two clocks. The **page time** is what the clock shows, and the menu can move it or speed it up. The **world clock** (`getWorldSeconds`) moves the people, the waves and the clouds. It follows the speed of the day up to 16 times, and stops with Pause. Every `time` in the drawing code is the world clock.
- The camera and the globe run on the real seconds: they are the viewer, not the world.
- Read the hour and the month only through `getCurrentHour` and `toShownTime`. They follow the time zone of the shown place.
- When the wind changes, only the speed and the way of the clouds change (`getWindTravel` in `wind.js`, `getCarried` in `painted-state.js`). Time multiplied by the wind would move them to another place at once.

## The sun, the moon and the seasons

- `sky/almanac.js` knows where the sun and the moon stand between the stars at a moment, and where that is for somebody at a latitude: the height and the direction on the compass. `sky/sun.js` works out sunrise and sunset from it. Near the poles a sunset can be after midnight, so everything counts the hours from midday.
- The colors of the sky follow only the height of the sun (`EVENING` and `MORNING` in `sky-colors.js`), at every place: blue until it is 8 degrees up, gold, red when it sets, the blue hour at -6, and all stars at -10. So a sunset is short at the equator, and a June night in Oslo stays light.
- `sky/moon.js`: the moon has its real phase, place and tilt, also by day, and lights the land only while it is up.
- The season comes from the climate of the place, not from the calendar. `place/climate.js` reads the 12 month means from the files of the page (`climate-grid.js`), corrected to the height of the place. Only where there is no file, it asks Open-Meteo once. `climate-rules.js` turns the months into seasons, and says where a desert, a rainforest, palms or snow fit. Why ERA5, and why snow makes winter: [the climate study](climate-study.md).
- `?season=` and the season buttons move the page date to a day in the middle of that season.

## The land and the water of a place

- `place/land.js` reads how far the sea, a lake and a river are, and how steep and high the land is, from the files in `public/land/`. `place/block-files.js` reads the files of the land and of the climate.
- `place/osm-water.js` then measures the water from the exact spot, with OpenStreetMap, once for each place. Until it answers, no lake or river counts: the cells of the land files are 5 km wide, too coarse for a limit of 1 or 2 km.
- `getWaterKind` gives "sea", "lake", "river" or "none", and the scenes draw their water by it (`world/land/water.js`). With a river or no water, the fields and the farms show (`far-fields.js`, `farms.js`).
- `place/waves.js` reads how open the sea is at the place, from `public/waves/`. The painted beach has the big wave only at an ocean, and small ones in a fjord, a bay or an inner sea.
- A failed request is sent again after 1 minute, then 2, 4, 8 and so on (`core/retry-wait.js`).

## Every place looks like itself

- `pickPlaceStyle` in `place/place-style.js` is the one rule: the style of the city, else of its country, else of its region, else a general one. The buildings, the farms and the spring trees use it.
- `city/skyline.js` shows the buildings from 100,000 people on, and the landmarks of a place of any size. The building pictures are made in code (`building-pictures.js`).
- The landmarks and the farms are pictures with one letter for each fine pixel. Python tools in `tools/` write them: change the pictures there.

## Sizes

- `drawing/sizes.js` has one scale: we look from a hill, 9 m up, so a thing that stands lower on the screen is closer and bigger. `metersToSteps(meters, groundY)` gives the size of a part. [The size table](sizes.md) lists them all.

## People and animals

- `walkers.js` says who walks when and where. A group walks out of one scene, through the join, into the next, and only its clothes change on the way. `clothes.js` picks the clothes by the season and the weather, and `person-figure.js` draws one person.
- The parts of a scene in front of the path are drawn again over the people (`drawPartsInFrontOfPeople`).
- `isNight`, `isFairWeather` and `isTooStormyToBeOut` say when an animal, a person or a boat stays home.

## Cloud shadows

Each cloud throws an oval on the ground. The ovals are drawn before the trees, so a tree covers them. A tree, a bench or a person that stands in one is shaded after the scene is drawn: the part is drawn again on a hidden canvas, cut to the shade, and laid over the scene.

## The foreground plants

- Each scene has a kind of frame (`foreground-frame.js`), and `frame-kinds.js` says which plants stand in its 4 corners. The plants are in `top-plants.js` and `bottom-plants.js`, their shapes in `frame-shapes.js`. The study and the reasons: [frame-study.md](frame-study.md).
- The corners sit at the edges of the part of the canvas that shows, also on an upright phone. In a join, a corner sinks out of the screen and the new one comes in.

## The Globe view

- `globe.js` holds the view and what moves it: the drag, the spin after it, the place, the time. `globe-math.js` turns a point of the Earth into a pixel and back, and `sky-bodies.js` says where the sun, the moon and the stars stand.
- `painted-globe.js` draws the Earth on the graphics card (`globe-shader.js`), on a canvas of its own over the scene: a real ball in the fine pixels of the painted views. Its maps come from `tools/globe/build-earth.py`: the painted colors, the slopes, the clouds, the city lights, and the snow and ice of each month. Until they are here, a calm blue ball shows.
- `globe-picture.js` is the coarse globe for a page without a graphics card, or when the maps do not load. It writes one `ImageData`, only when something changed.
- The camera stands still against the sun, so the line between day and night stays in place and the land turns under it.
- `globe-transition.js` is the way between the globe and a scene, as one timeline: zoom, fade, and the camera that sinks from the sky. The way out plays it backward. The way in waits until the scene of the new place is drawn once, because that first drawing is slow.

## The display modes

- `cell-view.js` shrinks the picture to one pixel for each cell, and draws each cell as a tile or a character into one `ImageData`. So the time follows the size of the picture, not the number of cells.
- The light rule: each cell gives as much light as its part of the scene. What a character does not give, the paper behind it gets.
- The brightness has one fixed scale. A scale stretched to each frame made the whole picture flicker.

## The page around the scene

- The title (`ui/title.js`) stands in the lower left corner: the time in thin lines (`hairline-time.js`), the place and the weather in the pixel font. It is drawn on a canvas, and buttons with no look of their own lie over it: the time shows its seconds, the place opens the city search.
- `title-shade.js` puts a soft dark edge around each letter, like under subtitles. It reads the picture behind the text once a second, and the edge is only as strong as the text needs for a contrast of 4.5:1.
- The time and the units follow the country of the visitor's time zone (`ui/visitor-format.js`), because a page cannot read the region setting of the computer.
- The menu is in `ui/menu/`: `menu.js` opens it and its tabs and handles the keys, and each row has its own file. All tabs lie on top of each other in one grid cell, so the menu keeps its height. It starts closed, and closes by itself (`menu-rest.js`).
- The browser asks for the location only after a click on "Go to my location" in the city search (`home-button.js`), never at load.
- Values the browser saved can be old or broken, so `core/storage.js` checks each one when it reads it.
- The test values in the address, like `?hour=23`: [usage.md](usage.md#test-values-in-the-address).
