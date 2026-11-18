# Devlog

Progress log for the digital clock. Oldest entry first. A new entry goes at the bottom. Each entry lists what changed, with screenshots when the look changed.

| # | Date | Entry |
| --- | --- | --- |
| 1 | 2026-02-05 | [First clock](#1-first-clock) |
| 2 | 2026-10-02 | [README](#2-readme) |
| 3 | 2026-11-18 | [Pixel beach](#3-pixel-beach) |
| 4 | 2026-11-18 | [Four seasons and the real sun](#4-four-seasons-and-the-real-sun) |
| 5 | 2026-11-18 | [Marker style](#5-marker-style) |
| 6 | 2026-11-18 | [Lakes, mountains and speed](#6-lakes-mountains-and-speed) |
| 7 | 2026-11-18 | [Wind and small details](#7-wind-and-small-details) |
| 8 | 2026-11-18 | [One world with a camera](#8-one-world-with-a-camera) |
| 9 | 2026-11-18 | [One world, polished](#9-one-world-polished) |
| 10 | 2026-11-18 | [Code tidy-up](#10-code-tidy-up) |

## 1. First clock

2026-02-05

![The first version: a white clock over a looping beach video](images/01-video-clock.png)

- Added: a white `HH:MM:SS` clock over a looping beach video.
- Problem: the video was about 87 MB, and the scene was the same loop forever.

## 2. README

2026-10-02

- Added: the first README.

## 3. Pixel beach

2026-11-18

![The pixel beach: a palm tree, a sun with a reflection, and waves](images/02-pixel-beach.png)

- Changed: the video is gone. The scene is drawn in code on a small canvas: a few kilobytes of JavaScript in place of an 87 MB video.
- Added: a sky in color bands, a sun with a reflection on the water, waves, a moving tide, a palm tree and a bird.
- Inspiration: the mood of the beach at the end of the game Katana Zero, in my own art.

## 4. Four seasons and the real sun

2026-11-18

![Spring: green hills and cherry trees](images/03-seasons-spring.png)
![Winter: pines, a cabin and a Christmas tree](images/03-seasons-winter.png)

- Added: a scene for each season: spring hills, the summer beach, an autumn lake and a winter forest.
- Added: real sunrise and sunset for your location. A northern winter day is short, and its sun stays low.
- Added: the colors fade over 1 hour from dawn to day to dusk to night.
- Added: the first leaf strokes on the trees, inspired by tree drawings on Instagram.
- Added: a demo panel (`?demo`): pick a season, jump to a time of day, drag a slider through the day, and run the time up to 3600 times faster.

## 5. Marker style

2026-11-18

![Summer: a palm with separate fronds, painted in layered strokes](images/04-marker-summer.png)
![Autumn: birch trees with white bark](images/04-marker-autumn.png)

- Changed: the palm, in 4 tries:
  1. More leaves on the old shape. Fuller, but still the wrong shape.
  2. A fan of fronds. Closer, but stiff.
  3. Cut-outs of real paintings. They clashed with the pixel style, and they were someone else's art. Removed.
  4. Separate fronds in a dome, with dense dark strokes and lighter strokes on top. Kept.
- Changed: the trunks have 3 tones, a taper and limbs that grow up into the crown.
- Changed: the far forests are rows of round tree tops.
- Learned: shape first. More detail on the wrong shape does not help.

## 6. Lakes, mountains and speed

2026-11-18

![Spring with mountains, a lake and a far forest](images/05-lakes-spring.png)
![Winter with a frozen lake, a dense pine forest and a log cabin](images/05-lakes-winter.png)

- Added: the same layout in every season: mountains, a lake, a forest on the far shore and the ground in front. Winter has a frozen lake.
- Added: snow that runs down the mountain gullies, and strokes that follow the slopes.
- Fixed: speed. A frame took up to 92 ms, at 12 frames per second. Now the parts that do not move are drawn once on a hidden canvas and then only copied. A frame takes about 4 ms.
- Changed: a more compact demo panel.
- Learned: draw the still parts once and copy them. That made the page about 20 times faster.

## 7. Wind and small details

2026-11-18

![Spring today](images/06-now-spring.png)
![Summer at dusk](images/06-now-summer-dusk.png)
![Autumn today](images/06-now-autumn.png)
![Winter at night, with window light on the snow](images/06-now-winter-night.png)

- Added: the pines bend in the wind. Each tier of branches is cached on its own, and the tips move in gusts that never repeat the same way.
- Added: birds cross the sky in groups: 1, 2 or 3 birds, or a flock in a V.
- Added: an island with a small lighthouse on the summer horizon.
- Changed: the cabin is seen at an angle, with round logs, a path through the snow, a lantern, smoke, and window light on the snow at night.

![The demo panel: season, time of day, a slider in sky colors, and speed](images/06-now-demo.png)

- Changed: the hour slider in the demo panel shows the colors of the sky over the day.

## 8. One world with a camera

2026-11-18

- Added: the 4 seasons stand side by side in one world: summer, autumn, winter, spring, and back to summer.
- Added: when the season changes, the camera slides there the short way, 2.5 seconds per season. The sky stays, the ground slides.
- Added: tour mode (`?tour=slow` or `?tour=fast`). The camera glides around the world on its own.
- Added: joins: a strip between 2 seasons, where one fades into the next.
- Problem: the joins showed 2 shores at different heights, see-through hills over the sea, and trees on top of each other. Fixed in entry 9.

## 9. One world, polished

2026-11-18

![From spring to summer: the mountains sink into the sea, and the far forest ends in a cape](images/07-join-spring-summer.png)
![From summer to autumn at night: the island runs on into the autumn shore, and the moon shines on the water](images/07-join-summer-autumn.png)

- Fixed: the joins looked like two pictures that fade into each other. Now they look like real land.
- Fixed: all seasons have their shore at the same height (y 140), so it stays level through the joins. The summer tide fades out near the edges.
- Added: real coasts next to summer. The mountains sink into the sea, the far forest ends in a cape, and the island's beach runs on into the autumn shore. Only these 2 joins have sand.
- Fixed: the sun and moon shine only on water. Not on land, and not on the winter ice.
- Fixed: a season stays drawn until its edge trees are off the screen.

![The winter cottage at dusk: brown logs, an arched door, shuttered windows and a stone chimney](images/07-winter-cottage.png)

- Changed: the winter cabin is now a log cottage in the shape of an English cottage: a stone base, an arched door with a wreath, green shutters, window boxes, a stone chimney and snow on the roof like icing.
- Added: a winding flagstone path with kerbs, stone steps and 2 holly bushes.
- Changed: the winter pines use 3 greens, like the autumn forest.
- Tried: a red Norwegian house with white trim. I kept the brown logs.

![The demo panel with separate rows for the day and the tour](images/07-demo-panel.png)

- Changed: the demo panel has separate Day and Tour rows, so the tour can run while the day stands still.
- Changed: a season button moves the date to a day in that season, so the sun times match.
- Changed: the 950-line drawing file is now 9 files by topic. Screenshots before and after: same pixels.
- Learned: where two scenes meet, a fade is not enough. The land must make sense: a coast, a cape, a beach that runs on.
- Learned: screenshots before and after, with the time and the random numbers frozen, show exactly what changed.

## 10. Code tidy-up

2026-11-18

- Changed: all code moved into `src/`. The winter files (`winter.js`, `cabin.js`, `cabin-path.js`) moved into `seasons/winter/`.
- Changed: `main.js` now only runs the frame loop. The season table and the season picking moved to `season.js`.
- Changed: helpers moved to the file they belong in: reading the address to `test-values.js`, `getCurrentHour` to `time.js`, `easeInOut` and `toRadians` to `drawing/math.js`, `drawFlagstone` to `cabin.js`.
- Changed: one helper for the stroke tree colors, in place of the same object in 4 places.
- Changed: this devlog is now a log, oldest entry first, and the plan is a checklist.
- Changed: the rules for the look and the notes on the code moved from the plan to `CLAUDE.md`.
- Added: a screenshot tool (`tools/screenshots/`). It freezes the time and the random numbers, takes 28 screenshots, and compares 2 runs byte for byte.
- Checked: 28 screenshots (4 seasons at 4 times of day, the 4 joins by day and night, the demo panel with key presses), before and after. Same pixels.

## Next: merge the weather app

![My weather app: Oslo, 1.1 °C, clear sky](images/08-weather-app.png)

- My [weather app](https://github.com/alp-isik/weather-app) shows the weather for any city with the free Open-Meteo API.
- Same stack as the clock: plain HTML, CSS and JavaScript.
- Plan: the scene shows the real weather (rain, snow, clouds, wind), and the temperature shows under the clock.
