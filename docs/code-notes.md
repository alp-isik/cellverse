# How the code works

A guide to `src/`. Read the first part, then only the part you work on. The comment at the top of each file says what it does.

## The folders

| Folder         | What it holds                                                                                                                                     |
| -------------- | ------------------------------------------------------------------------------------------------------------------------------------------------- |
| `src/core/`    | Helpers that know nothing about the picture: the time of the page, the browser storage, the values in the address, math                           |
| `src/place/`   | The facts of the shown place: its name, climate, land, water and waves                                                                            |
| `src/painted/` | The painted views: `views/` (each landscape with its art), `whole/` (the engine), `cities/`, `sky/`, `birds/`, `puppets/`, `sound/`               |
| `src/world/`   | The frame loop, the scenes and seasons of a place, the globe (`globe/`), the sun, moon and weather (`sky/`, `weather/`)                           |
| `src/ui/`      | What lies over the picture: the title, the city search, the arrows, the menu (`menu/`)                                                            |
| `public/`      | Data built once by `tools/`: climate, land and waves in blocks of 10 x 10 degrees, globe maps, icons, link pictures. And the fonts and `404.html` |

`src/index.js` starts the app.

## How a frame is drawn

1. `onScreenFrame` in `world/frame-loop.js` runs for each frame of the screen. `frame-rate.js` says if it is time to draw: 30 times a second when still, 60 while something moves fast.
2. `painted-scenes.js` says which painted view shows, from the scene (which gives the season), the land and the climate. A city with paintings of its own picks one by the light and the weather (`cities/city-rule.js`).
3. `painted-state.js` turns the app into plain numbers: the light, the weather, the wind, the season, the moon. It is the only file that reads the app for a painted view, so the engines know no place, no clock and no menu.
4. `picture-flow.js` lets those numbers go softly to where they should be. The menu and the weather jump, the picture does not.
5. The engine draws on a canvas under `#background`: one for all whole paintings, and one for each other view. Until the first painting is there, `#background` shows the plain sky of the hour over dark land (`drawPlainSky`). After that, the last picture stays until the next one is there.
6. The globe draws over both. Last, `ui/title-shade.js` reads the picture under the title, to pick the color of the letters and their shade.

## The first picture

A visitor on a slow phone waits less than 5 seconds. `node tools/speed/time-first-picture.js` measures it on the built app, and shows what waits for what.

- `src/start.js` stands in the page itself (`vite.config.mjs`). While the app loads, it asks for the files of the place, the weather and the engine, or on a first visit for the small maps of the globe.
- The view depends on the land, the climate and the weather. So the page waits for them, at most 4 seconds (the weather 2), and never shows a guess first. Without a network the wait has no end: a new place shows the plain sky until the network is back.
- The land, the climate and the waves of a place count together: inland, a page that did not wait for the waves took Berlin for a coast, and loaded the lake park first.
- The sky view needs about 4 seconds on the graphics card of a Windows PC. Most searched places get it, so it gets ready while the search is open (`ui/prepare-sky.js`).
- A small copy of the art comes first (`views/*/first/`, `public/globe/first/`), and the fine art fades in over it. A place that the visitor leaves stops loading.
- What only a painting needs must not be in the first file: `view.js` stays small, and `life.js` and the engines load when a view needs them. A small import in the wrong file can pull 50 KB in. `npm run build` lists the sizes.
- The scene under the globe loads while the page has nothing to do (`core/idle.js`).

## The next picture

A click on the arrow shows the next scene at once. `node tools/speed/time-scene-change.js` measures it.

- All whole paintings share one card (`whole/card.js`): its canvas, programs, clouds and figures are there once. The next view brings only its art. A view that comes sets every value of the programs to 0 first, or it would keep some of the last view.
- On Windows the graphics card compiles a program slowly: 4 seconds for the water of a harbour. So the land is one program for all views, and each kind of water its own. While a new water compiles, the land shows it as it is painted (`uIsWaterStill`). One more call of a big function in a shader costs seconds.
- The scenes on both sides get ready while the page has nothing to do: first the small art of both, then the fine art. With some fast clicks, the scenes between stop loading. A view asks for its fine art in each frame, so one that shows only until the next is here must say so (`isLeaving`), or it takes half of the line again.
- A test that uses `route` of Playwright turns the cache of the browser off. The speed tools that open a page twice stop the requests to other hosts with `answerOutside`.
- The pictures go to the card one by one, each in a task of its own, so the page never stops for long.

## The painted views

- `whole/` draws in 3 steps: the land with its water (`shaders/land.js`), which also writes how far each pixel is, then the sprites from far to near (`stage.js`), then rain, snow and beams (`shaders/front.js`).
- `engine/` holds what all views share (the start of WebGL, the sky, the clouds, the stars, the wind, the season). `lake-engine/` is the older engine of the lake park, with its people and animals (`lake-engine/life/`). `whole/` and `lake-engine/` take the same state and give `{ draw, grid }` (`painted-pictures.js`).
- What lives in a view has no memory: every place follows from the clock (`views/*/life.js`), so a frame never depends on the one before.
- The clouds are real shapes in the air. Their picture is made in 10 strips over 10 frames (`engine/cloud-maker.js`), so it costs little.
- The sound follows the picture (`sound/soundscape.js`). All sounds are recordings, cut by `tools/sound/make-recordings.py`. What has none is silent. A recording loads when it is first heard. `VOLUME` in `sound.js` is how loud all of it is together.
- Without a graphics card, every place shows the sky view, coarse and once a second: the processor draws it. Without WebGL 2 the plain sky stays, with a note (`ui/no-picture-note.js`), and the globe is coarse. `?webgl=software` counts the processor as a card.

How to make one: [painted-views.md](painted-views.md).

## The tests of the page

`tests/ui/` opens the app in Chrome, on GitHub without a graphics card and with 4 threads.

- 6 files run side by side (`npm run test:ui`), on GitHub 1. Each file has a dev server (on the next free port) and a Chrome of its own, and shares nothing. In one file the tests run one after the other, because they share `page`. A big new group of tests gets a new file, or the others wait for it at the end.
- A test opens only the page that it needs: `openNoonMenu` for the open menu at noon, or `openPage`.
- With `?webgl=software` the processor paints, and one frame in the fine quality takes it about 1 second. The page does nothing else in that time, so its art comes about 1 picture per frame. A test that asks which picture shows, and not how it looks, opens its page with `withPaintedViews: "small"`: each picture is 16 pixels wide, and all the rest is as for a visitor. The tests of the title over snow (`page-ui.js`) paint a whole one, because they read it, and the screenshot tool paints them all.
- A still picture is drawn 30 times a second, so after 2 frames of the screen a change can still be missing. `waitForDrawing` in `test-page.js` waits for it.
- The scenes beside the one that shows load on their own, also in the menu of the landscapes. A test that counts what is loaded or gone must not pick a neighbor.

## Time

- `core/time.js` has 2 clocks. The **page time** is what the title shows, and the menu can move it or speed it up. The **world clock** (`getWorldSeconds`) moves the water, the clouds and the boats. It follows the speed of the day up to 16 times, and stops with Pause.
- Read the hour and the month only through `getCurrentHour` and `toShownTime`: they follow the time zone of the shown place.
- The time zone of the own place comes with its city, a moment after the page opens. `setLateTimeZone` then keeps what the visitor picked in the meantime.
- The globe and the camera run on real seconds: they are the viewer, not the world.

## The sun, the moon and the seasons

- `sky/almanac.js` knows where the sun and the moon stand at a moment, for somebody at a latitude. `sun.js` works out sunrise and sunset from it. Near the poles a sunset can be after midnight, so everything counts the hours from midday.
- The colors of the sky follow only the height of the sun (`sky-colors.js`), at every place.
- `place/climate.js` reads the 12 month means of the place from `public/climate/`, corrected to its height, and `climate-rules.js` turns them into seasons. Where there is no file, it asks Open-Meteo once. Why ERA5, and why snow makes winter: [the climate tool](../tools/climate/README.md).

## The land and the water of a place

- `place/land.js` reads how far the sea, a lake and a river are, and how steep and high the land is. `waves.js` reads how open the sea is.
- `place/osm-water.js` then measures the water from the exact spot with OpenStreetMap, once for each place. The cells of the land files are 5 km wide, too coarse for a town 2 km from a lake, so no lake or river counts until the answer comes.
- A request with no answer ends after a time limit (`AbortSignal.timeout`), and counts as failed. A failed request is sent again after 1 minute, then 2, 4, 8 and so on, and art after 4 seconds, 8 and so on (`core/retry-wait.js`). What failed without a network is sent again as soon as the network is back.

## The globe

- `globe.js` holds the view and what moves it. `painted-globe.js` draws the Earth on the graphics card, from maps that `tools/globe/build-earth.py` made. `globe-picture.js` is the coarse globe for a page without one.
- The camera stands still against the sun, so the line between day and night stays and the land turns under it.
- `globe-shader.js` paints the Earth in one step: the land in its season, its light, the clouds (2 days of them that go over into each other, `clouds.js`), the night, the northern lights (their storm is the one of `sky/aurora.js`), the line of twilight and the air.
- `globe-city-buttons.js` puts the cities of `place/start-city.js` over it as real buttons, and `globe-names.js` keeps their names inside the ball and off each other. A new city there is all that the globe needs.
- What a press means is in `ui/globe-press.js`: the point of a city, the ring of the shown place, or land with no postcard yet (`empty-land.js`). It uses the place where the finger went down, because the browser of a phone moves the click to a button nearby.
- `globe-zoom.js` holds how near the camera is, and `getZoomTurn` in `globe-math.js` turns the ball so the land stays under the pointer. The ball always stands in the middle of the canvas: a zoom at a point is a turn. `ui/globe-zoom-input.js` reads the wheel, the fingers and the keys, and `ui/globe-descent.js` decides when a push goes down into a city. In a page that is zoomed with 2 fingers, the fingers belong to the page (`ui/page-zoom.js`).
- The speed of a drag and the rest before a push come from `event.timeStamp`, not from the clock of now. A busy page handles an event late, and then the hand would seem to stand still.
- The zoom ends where the maps get soft (`MOST_RADIUS` in `globe.js`). Maps of 8192 pixels would load about 2.3 MB more, for a view 2 times as near.
- Noise on the ball is `grainIn` of `onBall`, the place in space. Noise on the flat map turns into long strokes near the poles.
- `globe-transition.js` is the way between the globe and a scene, as one timeline. The way in waits until the new place is drawn once, because that first drawing is slow: do slow work before a motion starts, never in it.

## The page around the picture

- The title is text on the page (`title.js`, `styles/title.css`) in the font Jost. `scene-name.js` writes the line of the place, and for 8 seconds the name of the scene there, from the `name` in `view.js`.
- `title-extra.js` shows one more line of text at most, the one with the lowest `order`: "Not now", "You are offline", "No postcard of Berlin yet" (`no-postcard.js`), then the hours to another time zone.
- The line at the top (`top-message.js`) says why something did not come, and after 1 second of waiting what the page looks for.
- The words of the weather are in `weather-line.js`, and the icons in `weather-icon.js`: one line path for each, in the color of the text.
- `title-shade.js` picks light letters, or dark ink over snow and sand, and gives them only as much shade as a contrast of 4.5:1 needs. It runs at the end of a frame, because the canvas of the graphics card is empty after it.
- The time format and the units follow the country of the visitor's time zone (`visitor-format.js`), because a page cannot read the region setting of the computer.
- The 2 pages of the menu lie on top of each other in one grid cell, so the menu keeps its height.
- A chosen scene starts to load at the click, and the old picture stays until the new one is there (`keepUntilReady` in `painted-scenes.js`). Until then its small picture and the number between the arrows breathe.
- Values the browser saved can be old or broken, so `core/storage.js` checks each one.
- The saved values keep their old names (`pixel-window-*`, `digital-clock-*`, `cellverse-*`): a rename must move the values, or settings are lost. The browser keeps them for the host, not for the folder, so they came along to the new address.
