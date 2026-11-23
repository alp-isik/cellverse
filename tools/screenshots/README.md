# Screenshot tool

Checks that a code change keeps the look of the clock. It freezes the time, the date and the random numbers, so the same code always gives the same pixels.

It needs Node and Chrome. Playwright (`playwright-core`, Apache 2.0) drives the installed Chrome. Run `npm install` once in the project folder. If Chrome is not in the usual place, set `CHROME_PATH`.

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

Each run takes about 2.5 MB. When a new run starts, the tool deletes the old runs and keeps only the 3 newest. To try a change more than once, run `after` again: it writes over the old `after`, and `before` stays.

## What it takes

54 screenshots, in `tools/screenshots/out/<run name>/` (not in git), in about 12 seconds:

- the 4 seasons at dawn, day, dusk and night
- the 4 joins between the seasons, by day and by night, and 2 joins in the rain
- the demo panel, also after key presses
- the edit mode: a drag, a copy and Reset
- a phone and a tablet
- the boat, the lighthouse, the weather and the 6 moon phases

`take-screenshots.js` also reports any script error on the page.

## Why 2 runs give the same pixels

- `freeze.js` stops the time, the date and the random numbers.
- `after-load.js` draws one more frame after it moved the camera or pressed the keys. The frozen time stops the frame loop, so the first frame may be from before the move.
- Chrome runs without the graphics card. With it, faded parts like the joins can differ by a few pixels between runs.

## Files

| File | What it does |
| --- | --- |
| `take-screenshots.js` | Makes a test copy of `index.html` and takes the screenshots with Playwright and Chrome |
| `compare-screenshots.js` | Compares two runs, file by file |
| `freeze.js` | Loads before the clock's scripts: freezes the time, the date (`?date=`), the random numbers, the network and the location |
| `after-load.js` | Loads after them: moves the camera (`?cam=`), presses keys (`?keys=`), drags (`?drag=`) and clicks (`?click=`), then tells the tool it is ready |
