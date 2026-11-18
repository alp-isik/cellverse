# Plan

Work notes for the clock. What the app does now is in the README.

Last update: 2026-11-18.

## Status

- Everything is on `main`. Start a new short branch for the next feature.
- Done: 4 season scenes, real sun times, fades between times of day and between seasons, the demo panel, marker-style trees, palm, pines and mountains, lakes and far forests, a frozen lake, pines that bend in the wind, a log cabin with a path, a lantern and window light at night, and a drawing cache that keeps most frames at about 4 to 14 ms.

## How the code works

- The scene uses a 320 x 180 grid. The canvas has 2 canvas pixels per grid step (`PIXELS_PER_STEP` in `background/drawing.js`). `FINE_PIXEL` is half a step, for fine detail. Use multiples of `FINE_PIXEL` for sizes, never `0.5` or `1.5`, so the pixels stay sharp.
- Each season defines its colors once, for daytime. `tintColors` mixes them toward the sky's tint for dawn, dusk and night. Lights (Christmas lights, the cabin window) are not in the color set, so they stay bright.
- `time.js` holds the page time. The clock, the background and the demo all read it.
- `drawCached` in `drawing.js` draws the parts of a scene that do not move (mountains, forests, fields, trees) once on a hidden canvas, and copies it in each frame. It draws them again only when their colors change. Each season puts its still parts in one `draw...Land` function. Parts that move (lake, smoke, lights, falling things) are drawn in every frame. `drawSwayingPine` caches the trunk and each tier of branches of a pine on its own small canvas. In each frame it copies each tier in a few column strips, each strip moved down by the bend at its distance from the trunk. The tips move, the trunk stays still, like the palm leaves.
- Random strokes are made once at the start (`makeStrokeTree`, `makeRandomPoints`). Patterns that must not change between frames use `pseudoRandom`.

## How to test

- Open `index.html?demo` in Chrome. Use the panel or the keys: Left and Right move 1 hour, Space pauses, 0 to 4 pick a season, H hides the panel.
- Screenshot from the terminal, for example:
  `chrome.exe --headless=new --window-size=1280,720 --virtual-time-budget=3000 --screenshot=out.png "file:///.../index.html?season=winter&hour=12"`
- Check the scripts: `node --check` on each `.js` file.

## Next

1. Add a far island on the summer horizon, as in the beach paintings.
2. Speed in summer: a frame takes about 30 ms, because the palm sways and is drawn again in every frame. The other seasons take about 4 ms. Idea: cache the trunk, and draw only the fronds in every frame.

## Decisions

- 2x detail, not 3x: at 3x the leaf dabs get too small and the trees look smooth, not painted. To try again, change `PIXELS_PER_STEP` and make the leaf dabs bigger.
- If pixel art stops working for the look, the fallback is a full painted style at screen size (no pixels).
- 2026-11-18: we tried cut-outs of the paintings in the scene. They clashed with the drawn pixel scene, and moving them row by row did not look good. We draw everything ourselves. The palm that worked best: separate fronds in a dome, each one painted with dense dark strokes and lighter strokes on top.

## Inspiration

- The beach at the end of Katana Zero: the mood for the summer scene. Own art, not a copy.
- [Chụt Chít Art (@chutchitart) on Instagram](https://www.instagram.com/chutchitart/): the stroke style for trees, pines, palms, clouds and grass.
- The pictures are not in the repo any more. On the PC that has them, they are in `Downloads/chutchitart-inspiration` (240 pictures, named by subject, for example `056_tree_green-4shades.jpg`). `index.csv` links each one to its post.
- The pictures are someone else's art, and older commits still hold them. Before the repo goes public, remove them from the git history too. That rewrites the history and needs a force push, so ask first.

## Parked ideas

Bigger ideas, in the order I would do them:

1. Merge with my weather app (`portfolio/weather-app`). Both are plain HTML, CSS and JavaScript, and the weather app already uses the free Open-Meteo API (no key). The clock would show the real weather where I am: rain or snowfall in the scene, more clouds on a cloudy day, and the temperature under the clock. One app, and a real API call in my portfolio.
2. Northern lights on clear winter nights. They fit Oslo.
3. Little animals: ducks on the autumn lake, fireflies on summer nights, a deer by the winter forest.
4. Make it public on GitHub Pages, as a portfolio link and as my desktop wallpaper (see Lively Wallpaper below). The pictures are out of the git history, so the repo can go public.

Small ideas:

- Run the clock as my desktop wallpaper with Lively Wallpaper (a free Windows app that shows a web page as the wallpaper).
- A pixel-style font for the clock.
- A plane flies across the sky in the colors of the local flag carrier (the country's main airline), picked from the location. For example, SAS in Norway or Turkish Airlines in Turkey. Use only the colors in our own drawing, not the airline's logo. Park until the look of the scenes is right.
