# Plan

Work notes for the clock. What the app does now is in the README.

Last update: 2026-11-18.

## Status

- Everything is on `main`. Start a new short branch for the next feature.
- Done: a devlog with screenshots of each version (`devlog/README.md`), 4 season scenes, real sun times, fades between times of day and between seasons, the demo panel, marker-style trees, palm, pines and mountains, lakes and far forests, a frozen lake, pines that bend in the wind, a log cabin with a path, a lantern and window light at night, birds in random groups, an island with a lighthouse in summer, and a drawing cache that keeps most frames at about 4 to 14 ms.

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

## Next: one connected world

The four seasons become one world. The camera slides right from one season to the next: summer, autumn, winter, spring, and back to summer. Later the weather app joins, and a city search slides to that city's season and weather. Planned on 2026-11-18. Each phase gives a working app, so we can stop after any phase.

Why it fits the code: all scenes share the horizon line (`HORIZON_Y`), the sky and the layout (mountains, water, far shore, ground). Autumn, winter and spring have a lake at the same height, and summer has the sea there. The still parts are cached, so two scenes side by side during a slide are cheap.

1. **The slide, and a tour mode.**
   - When the season changes, draw the old and the new scene side by side (`ctx.translate`), and move the camera over about 2 seconds, with a soft blend at the cut. This replaces the season fade (`SEASON_FADE_SECONDS` in `main.js`).
   - The sky, sun, moon, stars and clouds stay in place. Only the ground slides.
   - The order is a loop: summer, autumn, winter, spring, summer. The demo season buttons slide too.
   - Tour mode (`?tour`, and a button in the demo panel): the camera keeps gliding slowly around the whole world. Good for the desktop wallpaper.
2. **Painted joins between the seasons**, so the world has no cut:
   - Beach to a rocky cape with the lighthouse, to the autumn hill.
   - The autumn lake flows into the frozen winter lake.
   - The winter snow melts into the spring meadow.
   - The spring lake opens into the summer sea.
   - Maybe parallax: the far mountains move slower than the ground.
3. **Real weather: merge my weather app** (`portfolio/weather-app`). Both are plain HTML, CSS and JavaScript, and the weather app already uses the free Open-Meteo API (no key).
   - Get the weather for my location every 15 minutes or so.
   - The weather is a layer on top of any season, not separate scenes: rain streaks and ripples on the water, more and darker clouds, falling snow, fog haze, lightning flashes.
   - The temperature shows in a small widget under the clock.
   - Polish the weather app first, then bring its API code over. Afterwards, decide what happens to the weather-app repo: keep it as the first version, or archive it. Then add a chapter about the merge to the devlog (`devlog/README.md`), with screenshots.
4. **City search.** Click the weather widget to open a small search box. The camera slides to that city's season (south of the equator the seasons switch around), with its real weather and its local time of day. Open-Meteo gives the city's time zone (`timezone=auto`). A button goes back to my own location.
5. **City versions of the scenes.** When the searched place is a city, the scene gets a city look in the same season: buildings and a skyline in place of the far forest, street lights at night. Open-Meteo's geocoding answer gives the population, so a place with more than about 100 000 people gets the city look, and smaller places keep the nature look.
6. **Landmarks for famous places.** A small list of cities, each with its own small drawing in the scene. For example, the Opera House in Sydney, the Eiffel Tower in Paris, the Opera House in Oslo, the mosques on the skyline of Istanbul. Start with 2 or 3 cities, and add more later. All drawn in code, in our own style.

This is a big project. Phases 1 to 4 come first, because 5 and 6 need the slide, the weather and the search.

Small item: speed in summer. A frame takes about 30 ms, because the palm sways and is drawn again in every frame. The other seasons take about 4 ms. Idea: cache the trunk, and draw only the fronds in every frame.

## Decisions

- 2x detail, not 3x: at 3x the leaf dabs get too small and the trees look smooth, not painted. To try again, change `PIXELS_PER_STEP` and make the leaf dabs bigger.
- If pixel art stops working for the look, the fallback is a full painted style at screen size (no pixels).
- 2026-11-18: we tried cut-outs of the paintings in the scene. They clashed with the drawn pixel scene, and moving them row by row did not look good. We draw everything ourselves. The palm that worked best: separate fronds in a dome, each one painted with dense dark strokes and lighter strokes on top.

## Inspiration

- The beach at the end of Katana Zero: the mood for the summer scene. Own art, not a copy.
- [Chụt Chít Art (@chutchitart) on Instagram](https://www.instagram.com/chutchitart/): the stroke style for trees, pines, palms, clouds and grass.
- The pictures are not in the repo any more. On the PC that has them, they are in `Downloads/chutchitart-inspiration` (240 pictures, named by subject, for example `056_tree_green-4shades.jpg`). `index.csv` links each one to its post.
- The pictures are someone else's art, so they are not in the git history either. They were removed from all commits on 2026-11-18.

## Parked ideas

Bigger ideas, in the order I would do them:

1. Northern lights on clear winter nights. They fit Oslo.
2. Little animals: ducks on the autumn lake, fireflies on summer nights, a deer by the winter forest.
3. Make it public on GitHub Pages, as a portfolio link and as my desktop wallpaper (see Lively Wallpaper below). The pictures are out of the git history, so the repo can go public.

Small ideas:

- Run the clock as my desktop wallpaper with Lively Wallpaper (a free Windows app that shows a web page as the wallpaper).
- A pixel-style font for the clock.
- A plane flies across the sky in the colors of the local flag carrier (the country's main airline), picked from the location. For example, SAS in Norway or Turkish Airlines in Turkey. Use only the colors in our own drawing, not the airline's logo. Park until the look of the scenes is right.
