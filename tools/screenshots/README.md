# Screenshot tool

Checks that a code change keeps the look of the clock. It freezes the time and the random numbers, so the same code always gives the same pixels.

It needs Node and Chrome. If Chrome is not in the usual place on Windows, set `CHROME_PATH`.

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

"0 different" means the look did not change. A screenshot that differs is listed. Open both copies and look at them. When the change should change the look, check that only the expected screenshots differ.

`before` and `after` are only names. Use any name for a run.

Each run takes about 2.5 MB. When a new run starts, the tool deletes the old runs and keeps only the 3 newest. To try a change more than once, run `after` again: it writes over the old `after`, and `before` stays.

## What it takes

28 screenshots, in `tools/screenshots/out/<run name>/` (not in git):

- the 4 seasons at dawn, day, dusk and night
- the 4 joins between the seasons, by day and by night
- the demo panel, also after key presses

`take-screenshots.js` also reports any script error on the page.

## Files

| File | What it does |
| --- | --- |
| `take-screenshots.js` | Makes a test copy of `index.html` and takes the screenshots with Chrome |
| `compare-screenshots.js` | Compares two runs, file by file |
| `freeze.js` | Loads before the clock's scripts: freezes the time, the random numbers and the location |
| `after-load.js` | Loads after them: moves the camera (`?cam=`) and presses keys (`?keys=`) |
