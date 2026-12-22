# Screenshot tool

Checks that a code change keeps the look of the clock. It freezes the time, the date and the random numbers, so the same code always gives the same pixels.

It needs Node and Chrome. Run `npm install` once in the project folder. The tool starts the clock on the Vite dev server, and Playwright (`playwright-core`, Apache 2.0) drives the installed Chrome (see `../test-browser.js`). If Chrome is not in the usual place, set `CHROME_PATH`. `npm run screenshots -- before` and `npm run compare -- before after` do the same as the commands below.

## Use

Run these from the project folder:

1. Take screenshots before the change:
   ```
   node tools/screenshots/take-screenshots.js before
   ```
2. Make the change.
3. Take screenshots after the change:
   ```
   node tools/screenshots/take-screenshots.js after
   ```
4. Compare the two runs:
   ```
   node tools/screenshots/compare-screenshots.js before after
   ```

"0 different" means the look did not change. A screenshot that differs is listed. When the change should change the look, check that only the expected screenshots differ.

`before` and `after` are only names. Use any name for a run.

For a small change, take only the cases it touches: give a part of their names, or several parts with commas. For example `node tools/screenshots/take-screenshots.js after landmark,style-bergen`. The compare tool compares the screenshots that are in both runs, so `before` can be a full run.

Each run takes about 5 MB. When a new run starts, the tool deletes the old runs and keeps only the 3 newest. To try a change more than once, run `after` again: it writes over the old `after`, and `before` stays.

## What it takes

Screenshots of 1920 x 1080 (a full HD screen), in `tools/screenshots/out/<run name>/` (not in git):

- the 4 seasons at dawn, day, dusk and night, and an autumn day without the foreground frame (`?frame=off`)
- the 4 joins between the seasons, by day and by night, and 2 joins in the rain
- the menu, also after key presses, its Globe tab (the same height as the Scene tab) and the settings tab with About open, and the long US status line of the rainforest on a laptop and a phone (the menu must not jump)
- the Globe view by day, by night and at the equinox, with the cities, on an upright phone, and on a phone on its side with the open menu
- the display modes: each mode at cell 3, ASCII at cell 1 and 2, Braille at night, and the Mode tab
- a phone and a tablet
- the boat (also in a storm), the lighthouse, the weather (also a partly cloudy day, fog at night and trees in a storm) and the 6 moon phases
- the skyline of a big city, by day, at night and at the cape, and the landmark of each city in the list
- Cappadocia: the rock chimneys in a small town, with the balloons at sunrise, and none at noon or in the rain
- the ducks, a shooting star, the hare, the fox, a jumping fish, the squirrel, and the people in the evening
- the title, with a test temperature
- `painted-...`: the painted views, the painted globe and the sky view. The lake park with every season at 4 hours, every weather, a frozen lake, a mild winter, the skyline, a display mode, the way from the globe, and a phone. The fjord, the forest and the beach (`painted-fjord-...`) with 4 hours of summer, the other seasons, rain, fog and the coarse quality. All other cases show the drawn scenes (`?painted=off`)

`take-screenshots.js` also reports any script error on the page.

## Why 2 runs give the same pixels

- `freeze.js` stops the time, the date and the random numbers.
- `after-load.js` draws one more frame after it moved the camera or pressed the keys. The frozen time stops the frame loop, so the first frame may be from before the move.
- Chrome runs without the graphics card, and `?webgl=software` lets the processor draw the painted views. With a card, faded parts like the joins can differ by a few pixels between runs.

## Files

| File                     | What it does                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                        |
| ------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `take-screenshots.js`    | Makes a test copy of `index.html` and takes the screenshots with Playwright and Chrome                                                                                                                                                                                                                                                                                                                                                                                                                              |
| `compare-screenshots.js` | Compares two runs, file by file                                                                                                                                                                                                                                                                                                                                                                                                                                                                                     |
| `freeze.js`              | Loads before the clock's scripts: freezes the time, the date (`?date=`), the random numbers, the network (only the world map of the Globe view loads, and with `?painted=on` the art and the land and climate files) and the location                                                                                                                                                                                                                                                                               |
| `after-load.js`          | A module that runs after the clock's own modules: keeps the date of `?date=` also with `?season=`, moves the camera (`?cam=`), holds the way between the globe and the scene at a point of its timeline (`?transition=`, in seconds), puts the place on the globe (`?at=-3.1,-60&zone=America/Manaus`), shows a skyline (`?skyline`, or `?skyline=Paris` with a landmark), presses keys (`?keys=`) and clicks (`?click=`), waits for the world map with `?globe` or `?transition=`, then tells the tool it is ready |
