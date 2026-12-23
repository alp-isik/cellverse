# Screenshot tool

Checks that a code change keeps the look of the page. It freezes the time, the date and the random numbers, so the same code always gives the same pixels.

It needs Node and Chrome. Run `npm install` once in the project folder. The tool starts the app on the Vite dev server, and Playwright (`playwright-core`, Apache 2.0) drives the installed Chrome (see `../test-browser.js`). If Chrome is not in the usual place, set `CHROME_PATH`. `npm run screenshots -- before` and `npm run compare -- before after` do the same as the commands below.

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

For a small change, take only the cases it touches: give a part of their names, or several parts with commas. For example `node tools/screenshots/take-screenshots.js after painted-fjord,globe`. The compare tool compares the screenshots that are in both runs, so `before` can be a full run.

A full run takes about 700 MB and 40 minutes. When a new run starts, the tool deletes the old runs and keeps only the 3 newest. To try a change more than once, run `after` again: it writes over the old `after`, and `before` stays.

## What it takes

Screenshots of 1920 x 1080 (a full HD screen), in `tools/screenshots/out/<run name>/` (not in git):

- both pages of the menu, also after key presses, with About open, and with the long US times on a laptop and a phone
- the title with a test temperature, on a desktop, a phone and a tablet
- the Globe view by day, by night, in winter and at the equinox, on a phone, and the way between the globe and a place
- the weather icons and the icons of the tab
- `no-card-...`: what a PC without a graphics card shows
- `painted-...`: every painting and the sky view, at the hours, seasons and weather that change it, and the coarse quality

`take-screenshots.js` also reports any script error on the page.

## Why 2 runs give the same pixels

- `freeze.js` stops the time, the date and the random numbers.
- `after-load.js` draws one more frame after it moved the place or pressed the keys. The frozen time stops the frame loop, so the first frame may be from before the move.
- Chrome runs without the graphics card, and `?webgl=software` lets the processor draw the painted views. With a card, faded parts can differ by a few pixels between runs.

## The pictures of a link

`node tools/screenshots/take-link-pictures.js` takes the pictures in `public/link/`: the one that a chat shows for a link to the page, and the scene of the page for a wrong address. It needs a graphics card. Take them again when the look of the Thames, the fjord or the title changes.

## The pictures of the README

`npm run readme:pictures` takes `media/oslo.jpg` and `media/places.jpg`, with test weather and fixed hours. `npm run readme:pictures -- oslo` takes only one. It needs a graphics card. Take them again when the title, the buttons or a painting in them changes.

## Files

| File                     | What it does                                                                                                                                                                                                                                                                                                                                                                                                                                                                       |
| ------------------------ | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `take-screenshots.js`    | Makes a test copy of `index.html` and takes the screenshots with Playwright and Chrome                                                                                                                                                                                                                                                                                                                                                                                             |
| `compare-screenshots.js` | Compares two runs, file by file                                                                                                                                                                                                                                                                                                                                                                                                                                                    |
| `freeze.js`              | Loads before the app's scripts: freezes the time, the date (`?date=`), the random numbers, the network (only the files of the page load) and the location                                                                                                                                                                                                                                                                                                                          |
| `after-load.js`          | A module that runs after the app's own modules: keeps the date of `?date=` also with `?season=`, holds the way between the globe and the scene at a point of its timeline (`?transition=`, in seconds), puts the place on the globe (`?at=-3.1,-60&zone=America/Manaus`), makes the place a big city (`?skyline`, or `?skyline=FR/Paris`, with `?at=` for its painted skyline), presses keys (`?keys=`) and clicks (`?click=`), waits for the art, then tells the tool it is ready |

## Other pictures made with the same Chrome

- `node tools/screenshots/take-small-pictures.js <view>` makes the small picture of a view for the menu.
- `node tools/icons/make-icons.js` makes the icons in `public/icons/` from `src/ui/icon-picture.js`.
