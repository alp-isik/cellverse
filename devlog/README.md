# Devlog

Progress log for Cellverse. Oldest entry first. A new entry goes at the bottom. Each entry lists what changed, with screenshots when the look changed.

| #   | Date       | Entry                                                                 |
| --- | ---------- | --------------------------------------------------------------------- |
| 1   | 2026-02-05 | [First clock](#1-first-clock)                                         |
| 2   | 2026-10-02 | [README](#2-readme)                                                   |
| 3   | 2026-11-18 | [Pixel beach](#3-pixel-beach)                                         |
| 4   | 2026-11-18 | [Four seasons and the real sun](#4-four-seasons-and-the-real-sun)     |
| 5   | 2026-11-18 | [Marker style](#5-marker-style)                                       |
| 6   | 2026-11-18 | [Lakes, mountains and speed](#6-lakes-mountains-and-speed)            |
| 7   | 2026-11-18 | [Wind and small details](#7-wind-and-small-details)                   |
| 8   | 2026-11-18 | [One world with a camera](#8-one-world-with-a-camera)                 |
| 9   | 2026-11-18 | [One world, polished](#9-one-world-polished)                          |
| 10  | 2026-11-18 | [Code tidy-up](#10-code-tidy-up)                                      |
| 11  | 2026-11-19 | [Pines like a picture](#11-pines-like-a-picture)                      |
| 12  | 2026-11-20 | [Edit mode](#12-edit-mode)                                            |
| 13  | 2026-11-21 | [Phones, speed and smooth slides](#13-phones-speed-and-smooth-slides) |
| 14  | 2026-11-21 | [Lighthouse, boat and palms](#14-lighthouse-boat-and-palms)           |
| 15  | 2026-11-21 | [Real weather, part 1](#15-real-weather-part-1)                       |
| 16  | 2026-11-21 | [Real weather, part 2](#16-real-weather-part-2)                       |
| 17  | 2026-11-23 | [The old weather app, archived](#17-the-old-weather-app-archived)     |
| 18  | 2026-11-23 | [Moon phase and lightning](#18-moon-phase-and-lightning)              |
| 19  | 2026-11-23 | [Winter pines, reviewed](#19-winter-pines-reviewed)                   |
| 20  | 2026-11-24 | [A steady screenshot tool](#20-a-steady-screenshot-tool)              |
| 21  | 2026-11-24 | [Modules and Vite](#21-modules-and-vite)                              |
| 22  | 2026-11-24 | [A city search, weather and animals](#22-a-city-search-weather-and-animals) |
| 23  | 2026-11-24 | [The name of my own place, and the pixel text](#23-the-name-of-my-own-place-and-the-pixel-text) |
| 24  | 2026-11-24 | [Pixel Window, and a live tab icon](#24-pixel-window-and-a-live-tab-icon) |
| 25  | 2026-11-24 | [Clean-up after the rename](#25-clean-up-after-the-rename) |
| 26  | 2026-11-24 | [Sizes, people and animals](#26-sizes-people-and-animals) |
| 27  | 2026-11-25 | [Small fixes, a beach towel and more birds](#27-small-fixes-a-beach-towel-and-more-birds) |
| 28  | 2026-11-25 | [A window icon, wider pines and the winter path](#28-a-window-icon-wider-pines-and-the-winter-path) |
| 29  | 2026-11-25 | [Free paths, a real towel and a favicon page](#29-free-paths-a-real-towel-and-a-favicon-page) |
| 30  | 2026-11-25 | [New landmarks, a Sydney ferry and search keys](#30-new-landmarks-a-sydney-ferry-and-search-keys) |
| 31  | 2026-11-25 | [Every place looks like itself: building styles](#31-every-place-looks-like-itself-building-styles) |
| 32  | 2026-11-25 | [Ankara, Cappadocia and a panel for everyone](#32-ankara-cappadocia-and-a-panel-for-everyone) |
| 33  | 2026-11-25 | [Seasons that fit the place](#33-seasons-that-fit-the-place) |
| 34  | 2026-11-25 | [A mild winter](#34-a-mild-winter) |
| 35  | 2026-11-25 | [Scenes by place, and the land](#35-scenes-by-place-and-the-land) |
| 36  | 2026-11-25 | [The water of the place: sea, lake, river or fields](#36-the-water-of-the-place-sea-lake-river-or-fields) |
| 37  | 2026-11-25 | [Trees that fit the place](#37-trees-that-fit-the-place) |
| 38  | 2026-12-02 | [Public on GitHub, and bug fixes](#38-public-on-github-and-bug-fixes) |
| 39  | 2026-12-04 | [A steady deploy, and fewer comments](#39-a-steady-deploy-and-fewer-comments) |
| 40  | 2026-12-09 | [Pixel Window is now Cellverse](#40-pixel-window-is-now-cellverse) |
| 41  | 2026-12-09 | [Display modes and a new panel](#41-display-modes-and-a-new-panel) |
| 42  | 2026-12-09 | [The Mode tab, one cell size and UI tests](#42-the-mode-tab-one-cell-size-and-ui-tests) |
| 43  | 2026-12-09 | [The page on a phone, and the old UI parts](#43-the-page-on-a-phone-and-the-old-ui-parts) |
| 44  | 2026-12-10 | [Fixes from the plan](#44-fixes-from-the-plan) |
| 45  | 2026-12-10 | [Puddles that look like water](#45-puddles-that-look-like-water) |
| 46  | 2026-12-10 | [Real butterflies](#46-real-butterflies) |
| 47  | 2026-12-10 | [The couple sits on the bench](#47-the-couple-sits-on-the-bench) |
| 48  | 2026-12-10 | [A stone pine on the beach](#48-a-stone-pine-on-the-beach) |
| 49  | 2026-12-10 | [One clock for the whole world](#49-one-clock-for-the-whole-world) |
| 50  | 2026-12-10 | [Farms that stand free](#50-farms-that-stand-free) |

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

## 11. Pines like a picture

2026-11-19

![The picture (left) and my pine (right), at the same height](images/09-pines-compare.png)
![The new pines in the teal of the picture, without snow](images/09-pines-teal.png)
![The same pines in the 3 greens](images/09-pines-greens.png)

- Changed: the big pines, the pines in the joins and the Christmas tree now look like a pixel-art pine from a picture I found. Each tier has a long stroke to each side that slopes down, with 2 shorter fingers under it. The strokes have patches of light on top, a dark underside and dark tips, and they overlap the tiers below.
- Changed: the pines are narrower, with a thin spire on top and a wider trunk with a light edge and dark bark lines, in the 3 browns of the picture.
- Changed: the Christmas lights sit closer to the trunk, because the tree is narrower.
- Changed: the trunk looked blocky. Now it has a slightly wider foot, a shaded right side and long bark lines that wave gently.
- Changed: the star on the Christmas tree is drawn in fine pixels, with sharp points, a light side and a shaded side. It sits on the top branches.
- Tried: rows of needle strokes along each branch. It looked like stripes.
- Tried: clumps that overlap like roof tiles. Close, but the tiers stuck out like shelves.
- Tried: the teal of the picture and the 3 greens. Not picked yet.

![The winter scene with snow on the new pines, and the far pines in the same style](images/09-pines-snow.png)

- Added: snow back on the big pines, in lumps on top of the strokes. It has its own colors: white on the lit left side, light blue on the shaded right side, and a blue line under each lump. So it does not blend into the snow on the ground.
- Changed: the far pines are in the same style as the big ones: ragged tiers, light on the left, dark on the right, and snow caps in place of the white bands. All winter pines now use the same colors.
- Tried: small snow lumps on the far pines. They looked dotty. Now the snow lies on the top of each tier and runs down its upper edges, so it reads as lines.
- Tried: the same snow on every far pine. It looked like copies. Now each far pine has its own tier height, width and snow length, and every tier still gets snow.
- Fixed: on the back far pines, the snow on the edge had the same white as the snowy mountains behind, so the trees looked chewed. Now the snow stays just inside the dark outline, and the tips have no white dot.
- Changed: the snow on the far pines lies on the outer ends of the branches, like real snow. White along the lower left edge of each tier, and a tiny light blue belt on the right side of most tiers, shaped like "-'": a short dash that tips up at the edge. It hints that the snow goes around the tree (idea from Alp). More than half the tiers also get one small clump of snow inside the tree, in a shape like a tiny Tetris piece (L, J, S, Z, an upside-down T, a short bar): white on the lit half, light blue on the shaded half. Most tiers also get a small light blue "`" on the right side.
- Fixed: each far pine was split into a light half and a dark half by a straight line down its middle, so the forest looked striped. Now the split slants inside each tier and moves a bit per tier.
- Fixed: far pines of the same size next to each other had their tiers at the same rows, and the same snow length, so their snow made a grid of slashes. Now each tree's tiers start at its own offset, and each tier's snow has its own length, from a short lump to a long line. Tried: the same snow on both edges, but it looked like a white outline. Tried: only a small lump or a short line on the right, but the right side looked bare. Tried: a belt from the middle that curves up to the edge, but the snow looked wormy.
- Learned: put the picture and my drawing side by side at the same height. It shows the real differences: the shape, how much light, the slope of the strokes.

## 12. Edit mode

2026-11-20 and 2026-11-21

![Edit mode in autumn: the edit bar at the top, and a copied tree with its own leaves](images/10-edit-mode.png)

- Added: an edit mode. The Edit button or key E in the demo panel turns it on, or `?edit` in the address. Point at a part of the scene to see its box, and drag it somewhere else.
- Added: an edit bar at the top with the name and place of the picked part, and the buttons Duplicate, Delete, Export and Reset. The browser saves the moved places and the copies, so they stay after a reload.
- Added: every part of every season is a model now (`drawing/models.js`): each far tree and far pine, the big trees, the bench, the cabin and its path, the island, the lighthouse and the palm. The mountains stay fixed, because they run on into the joins.
- Added: a copied tree gets its own leaves, and a copied pine its own branches.
- Added: more front trees: a small yellow and a small red tree in autumn, 2 small cherry trees in spring, a small pine in winter. The middle stays clear for the clock.
- Changed: the picked part is drawn on top of everything, so it never hides behind another one.
- Changed: the Christmas tree uses the same colors and snow as the other pines.
- Changed: one Now button in the demo panel takes the place of the Real and Now buttons.
- Tried: a box around every part at once. With all the far trees, it was too many boxes. Now only the part under the mouse and the picked part show a box.
- Tried: copies that look exactly like the part they copy. 2 trees side by side looked like twins.

![Winter at night: taller mountains with moonlit snow](images/10-winter-night.png)

- Changed: the mountains are about 25% taller.
- Fixed: at night the mountain snow looked grey and flat, and the shaded snow was as dark as the rock. The helper colors for light and shade are now darkened by the night like the rest, and the snow catches the moonlight, so the night darkens it less.

![Autumn with the 2 new small trees](images/10-autumn-front-trees.png)

## 13. Phones, speed and smooth slides

2026-11-21

![A phone held upright: the middle of the scene, with a hint to rotate](images/11-phone-upright.png)

- Added: on a screen held upright, the scene shows its middle (the clock, the lake and the moon), with a small "Rotate for the full view" hint that can be closed.
- Added: `tools/speed/time-frames.js` times one frame in each season.
- Changed: a frame takes about 2 to 4 ms, down from 11 to 18 ms. The 2 joins beside a season were drawn even when they were off the screen, and the palm's crown is now cached at 48 moments of its sway.
- Fixed: during a slide or the tour, the reflection on the water skipped. The scene is now drawn 60 times per second while the camera moves, and 12 times per second when it stands still.
- Learned: headless Chrome keeps a page at least 512 wide, so a phone test needs a window with the phone's shape, not its size.
- Learned: time the parts of a frame before making it faster. The slow part was not the one I expected.

## 14. Lighthouse, boat and palms

2026-11-21

![Summer: the small palm at the left, coconuts at the top and at the foot, and the boat at the lighthouse dock](images/12-summer.png)
![The boat at the pier on the cape, by 2 small cottages](images/12-boat-at-pier.png)
![The lighthouse at night: its beam and the light on the sea](images/12-lighthouse-night.png)

- Added: at dusk and at night, the lighthouse beam sweeps around, and each flash throws a streak of light on the sea.
- Added: a small sailboat (`boat.js`). It waits at the lighthouse, sails along the horizon to a pier on the cape between spring and summer, waits there and sails back.
- Added: a pier and 2 tiny cottages on the cape. Their windows glow at night.
- Added: a smaller palm next to the big one, a bunch of coconuts where the fronds meet, and a whole and a cracked coconut at the foot of the trunk.
- Changed: my layout from the edit mode is now in the code for everyone. In winter, the small pine by the cabin is the Christmas tree, with the lights scaled to its size, and 2 pines stand where the Christmas tree was. In summer, the small palm stands at the left edge, in front.
![Winter at night: the small Christmas tree by the cabin, and 2 pines where it stood before](images/12-winter-christmas-tree.png)
![Autumn: the new park bench](images/12-autumn-bench.png)

- Added: a keeper's cottage next to the lighthouse, with a window that glows at night, and a small dock where the boat moors.
- Changed: the autumn bench is a park bench now: 2 wooden slats with a light top edge, dark iron ends with armrests, and a few fallen leaves on it.
- Tried: a pier on the spring lake. It hid behind a cherry tree, and the cape made more sense.
- Tried: coconuts in many places: under the fronds (hidden), hanging below the crown (looked odd), and in front of the leaves. A cartoon palm picture from Alp showed the bunch right where the fronds meet.

## 15. Real weather, part 1

2026-11-21

![Rain on an autumn day: a grey sky, more clouds, and rain streaks](images/13-weather-rain.png)
![A storm on a winter night: no moon, no stars, and rain](images/13-weather-storm-night.png)

- Added: the real weather at your place, from the free Open-Meteo API, like in my weather app. It asks again every 15 minutes.
- Added: clouds make the sky and the ground greyer, with more clouds. Under a full cover, the sun, the moon, their reflection and the stars are hidden.
- Added: rain streaks that the wind slants, and snow in any season.
- Added: the temperature under the clock, and a Sky row in the demo panel to test each weather.
- Changed: winter's falling snow is weather now, so a clear winter day has none.
- Fixed: at night the rain had the dark night tint and vanished. Now it takes only half of the tint.
- Learned: the lights (lighthouse, windows) use the darkness to know when to glow. Clouds must hide the stars without making the night less dark, or the lights go out.

## 16. Real weather, part 2

2026-11-21

![Fog in autumn: the far shore fades away](images/14-weather-fog.png)
![A storm in summer: a lightning bolt and a flash](images/14-weather-lightning.png)

- Added: fog, a haze that is thickest at the horizon, so it hides the far mountains and the far shore.
- Added: thunder in a storm, a lightning bolt and a white flash every 7 seconds.
- Added: rings on the lakes and the sea where the rain lands, and darker, wet ground in the rain.
- Added: wind. A strong wind makes the pines sway harder, the clouds drift faster, and the leaves, petals and snow blow further. Calm and light wind keep the normal look.
- Added: a small pixel icon next to the temperature: the sun or the moon, a cloud, fog, rain, snow or a storm.
- Changed: the code is in folders by job: `core/` (the address and the page time), `ui/` (clock, panels, edit mode), and in the scene `sky/` and `world/` next to `drawing/`, `seasons/` and `weather/`. All screenshots had the same pixels before and after the move.
- Learned: a shell command with a "°" sign in it broke. Writing the script to a file first worked.

## 17. The old weather app, archived

2026-11-23

This is how my weather app looked. It was my first app with the Open-Meteo API, and the clock's weather code came from it.

![My weather app: Oslo, 1.1 °C, clear sky](images/08-weather-app.png)
![The dark theme](images/15-weather-app-dark.png)
![A search for Sydney: 21.8 °C, overcast](images/15-weather-app-sydney.png)

- It had: a city search, the temperature, the weather in words with an icon, the humidity, the wind, and a light and a dark theme.
- Changed: its weather code is in the clock now, so the repo is archived on GitHub. It was deleted on 2026-12-02 (see entry 38). These screenshots are what is left of it.
- Changed: the repo is no longer in my github folder.
- Next from it: the city search comes into the clock in phase 6.

## 18. Moon phase and lightning

2026-11-23

![The moon phases, from left: new moon, growing crescent, first quarter, full moon, last quarter, shrinking crescent](images/16-moon-phases.png)

- Added: the moon follows the real moon phase, worked out from the date. A growing moon is lit on the right, a shrinking moon on the left, and a new moon does not show.
- Added: a fuller moon gives a stronger reflection on the water and a slightly brighter clear night. Under a full cloud cover, the moon does not change the night.
- Changed: the screenshot tool freezes the date too (2026-11-21), and `?date=` picks another one. 6 new screenshots show the moon phases.
- Fixed: my first try made the reflection in the joins too strong. The join fades its reflection, and my code replaced that fade. Now the 2 fades are multiplied.
- Fixed: the lightning bolt came from the top of the screen, above the clouds, and stopped in the air. Now it comes down from a storm cloud and strikes the far land at the horizon, behind the mountains.
- Added: rain rings in the water of the joins. Before, they stopped at the edge of each season. They fade out toward the frozen winter lake.
- Learned: the screenshots used today's real date, so anything that follows the date changed from day to day.

## 19. Winter pines, reviewed

2026-11-23

![Winter by day: before (top) and after (bottom)](images/17-winter-pines.png)

- Tried: a full review of the winter trees. It found that all pines used one teal, so the wish of 3 greens was broken.
- Changed: the pines use 3 greens again: the teal of the picture, a green and a blue-green. A pine further back is a little paler, so a group does not merge into one.
- Changed: the far pines are smaller, slimmer and a bit further apart, with less snow, so the forest reads as trees and the mountains show. The dark band under them is slimmer and softer.
- Changed: the front pines have light branch tips, a smaller dark core, and fewer, bigger snow lumps.
- Learned: the models are made while winter.js loads, so a constant they use must stand above the models list, or the page breaks.

## 20. A steady screenshot tool

2026-11-24

- Changed: the screenshot tool uses Playwright, a library that drives Chrome. A run takes 12 seconds, not 39. It needs `npm install` once. The clock itself still needs no packages.
- Fixed: some join screenshots changed between 2 runs of the same code. Now 3 runs in a row give the same pixels.
- Changed: the trees in the joins get their random leaves from a fixed seed, so they look the same after each page load.
- Learned: the flaky shots had 3 causes. The first frame could come before the test moved the camera, and the frozen time stopped any later frame. The graphics card drew the faded joins a bit differently each time. The join trees took their random leaves at their first drawing, so they changed with what was drawn before.

## 21. Modules and Vite

2026-11-24

- Changed: the code is ES modules. Each file imports what it uses, in place of 37 script tags that had to stay in one order.
- Added: Vite. `npm start` opens the clock, and `npm run build` makes the page for the web. VS Code tasks start the clock and make Chrome 1080p.
- Changed: the stars, flowers, lake shines and tree leaves come from fixed seeds, so they look the same after each load.
- Changed: the screenshots are 1920 x 1080, like a full HD screen.
- Changed: the page is black behind the scene, so a broken page is not a white screen.
- Fixed: Live Server reloaded my open page for every screenshot the tool wrote, so it flashed white. Now it ignores that folder.
- Learned: with modules, files can import each other in a loop. That is fine for functions, but a value a file works out while it loads must come from a file that loaded before it. A small file with the places in the world (`layout.js`) broke the last loop.
- Learned: all 54 screenshots had the same pixels before and after the move, so the look did not change.
- Changed: `styles.css` moved into `src/`, next to the rest of the app. The Chrome script is now `resize-chrome-1080p.ps1`, because it resizes the open window.
- Fixed: the screenshot test pressed its keys sometimes before the first frame and sometimes after it. Now it presses them after, like a person on a running page.

## 22. A city search, weather and animals

2026-11-24

![A search for Sydney: its local time, spring, and rain](images/18-city-search-sydney.png)
![Northern lights over the winter cottage](images/18-northern-lights.png)
![The skyline of a big city on a winter night](images/18-skyline-night.png)
![Sydney: the skyline with the Opera House](images/18-landmark-sydney.png)
![Ducks on the autumn lake](images/18-ducks.png)
![A partly cloudy day: a dimmer sun, cloud shadows, and the weather in words](images/18-partly-cloudy.png)

- Added: a city search, like in my old weather app. Click the weather under the clock and type a city. The clock shows its local time, season, sun and weather. "My place" goes back. `?city=Tokyo` in the address opens a city, so a link can show it.
- Added: a big city (over 100 000 people) gets a skyline along the far shore, with windows and street lights that glow at night. Paris, Sydney, Oslo, Istanbul, London, New York, Tokyo and Rome also get their landmark, drawn in my own style.
- Added: the place, the weather in words and the wind under the clock, like "Sydney, Australia: Rain, wind 19 km/h".
- Added: clouds dim the sun and the moon, a passing cloud weakens their reflection, fog makes them a pale disc, and clouds throw shadows on the ground.
- Added: birds stay away in bad weather, the boat stays at its dock in a storm, and the chimney smoke, the palm and the leafy trees follow the wind.
- Added: the moon in the weather icon follows the moon phase. South of the equator, the moon is lit on the other side.
- Added: in a long snowfall, the snow settles and the ground turns white, in any season.
- Added: a shooting star now and then on clear nights.
- Changed: the clock and the temperature are drawn in a bold pixel font, so they match the scene.
- Fixed: the northern lights showed in Ankara. Now they show only near the poles, 55 degrees or more from the equator.
- Changed: the Chrome script shows the page at 2560 x 1440 real pixels on my 4K screen.
- Added: an Add list in the edit bar: pick a kind of part in the season, and Add puts a new one in the middle.
- Added: northern lights on clear winter nights, ducks on the autumn lake, fireflies on summer nights, and a grazing deer in the winter snow.
- Added: little people walk across the front of each season: a family, a couple and a child. They wear coats in winter and stay home in the rain.
- Added: a GIF at the top of the README, and an app manifest with an icon, so the clock can be installed as an app. As an app, it keeps the screen on.
- Changed: the joins are less bare: the grass, flowers, fallen leaves and sand dots of each season go on into them and fade out.
- Changed: the winter pines have less even tiers, brown trunks, and a blue shadow on the snow at their foot.
- Added: unit tests with Vitest: the moon phase, the time zones of searched cities, sunrise and sunset, the seasons, settled snow and the join details. GitHub runs them and the build on every push.
- Added: a workflow that puts the clock on GitHub Pages, started by hand once the repo is public.
- Changed: on a slow device, a slide draws 30 frames per second instead of 60, so it does not stutter.
- Changed: the weather widget has a tooltip, and the keyboard can open the city search.
- Fixed: the screenshot test sometimes took the picture before the clock text showed the new time after a key press.
- Learned: the first run on GitHub failed, because the lock file made on Windows missed 2 packages that Linux needs. A clean lock file fixed it.
- Learned: a join frame is slower because it copies more layers. The tools run Chrome without the graphics card, so the copies run on the processor. Copying only the visible part gave no gain.

## 23. The name of my own place, and the pixel text

2026-11-24

![The place name, the clock and the weather in the pixel font](images/23-pixel-text.png)

- Added: the clock shows the name of my own place, like "Bergen, Norway". BigDataCloud's free API finds the name from the coordinates. Without the network, the coordinates are the name.
- Changed: one rule for the skyline at every place: the start place, my own place and a searched city. A place with 100 000 people or more gets buildings. So Oslo at the start has its skyline now, like a search for Oslo.
- Changed: Oslo shows as "Oslo, Norway", like a searched city.
- Changed: all text uses our pixel font, now with letters and accents (å, ø, ş, ı, ü and more). The clock is big and bold. The place name, the temperature, the weather and the wind are one smaller size, on the same pixel grid as the scene.
- Changed: the place name sits above the clock, and the weather under it.
- Changed: a clearer city search. The place name is the button, with a magnifier. The box opens right under it, and while I type it lists the matching cities with their region, like "Paris, Texas, United States".
- Changed: a search no longer goes into the address, so a reload goes back to my own place. A link with `?city=Tokyo` still opens Tokyo.
- Added to the plan: a real aurora belt that connects and flickers a little.
- Changed: the Chrome script is now `resize-chrome-max-detail.ps1`. It makes the page as big as the screen allows, with a whole number of real pixels per canvas pixel: 3200 x 1800 on my 4K screen.
- Learned: the old 1080p script did not ask Windows for real pixels, so at 150% scaling its window was really 2880 x 1620. That is why the 2560 x 1440 page looked smaller.
- Fixed: the script guessed the height of Chrome's bars (130 pixels), but with the bookmarks bar they are 181. The page was not 16:9, so the top and the bottom of the scene were cut off. Now the script measures the page inside the window.

## 24. Pixel Window, and a live tab icon

2026-11-24

![The app icon: summer at 12:00, day on the left and night on the right](images/24-app-icon.png)

![The tab icon in winter at night, summer and spring by day, and autumn at night](images/24-tab-icons.png)

- Changed: the project is now Pixel Window (`pixel-window`). It is a clock and a weather app at the same time, in a small pixel world.
- Added: a new icon, a 32 x 32 pixel picture drawn in code. A time in the pixel font stands over a sky, land and sea. The app icon is summer at 12:00, day on the left and night on the right.
- Added: the icon in the browser tab is live. It shows the time, the season and day or night, also in the demo and for a searched city. In spring the land has blossoms, in autumn yellow leaves, and in winter snow and ice.
- Learned: an installed app icon cannot change. The device saves it once. Only the tab icon can be live.
- Learned: the tests failed when the path started with a small `c:`. Vitest then loaded itself twice. From `C:\` they pass.

## 25. Clean-up after the rename

2026-11-24

- Changed: the VS Code task is now "Start Pixel Window". The README and this devlog use the new name too.
- Changed: the GIF at the top of the README is new. It shows the place name and the pixel text above the clock.
- Changed: the reference pictures are no longer in the project folder. I keep them in a chat on claude.ai.
- Added to the plan: the sun or moon under the clock must sit on the same line as the text. Now it sits a bit lower.
- Learned: the code has no unused files, functions or pictures. A scan checked every export and every image.
- Learned: `git pull --rebase` drops merge commits that are not pushed yet. `git pull --rebase=merges` keeps them.
- Learned: after a history rewrite, GitHub can show an old contributor on the repo page for a while.

## 26. Sizes, people and animals

2026-11-24

![People on their paths: the autumn bench and path lights, a dog on a leash in the winter snow, umbrellas and puddles in the rain, and the path lights in spring at night](images/26-people-and-paths.png)

![The towers: the Eiffel Tower, Big Ben, the Empire State Building and Tokyo Tower](images/26-landmarks-towers.png)

![The low landmarks: the Sydney Opera House, the Oslo Opera House, a mosque in Istanbul and the Colosseum](images/26-landmarks-low.png)

![The northern lights as one belt with thin rays](images/26-aurora-belt.png)

![The deer in fine pixels, the squirrel in autumn, and the fox at night](images/26-animals.png)

![2 spring cherry trees added to autumn at dusk, with the Add list](images/26-cherry-in-autumn.png)

- Added: one scale for all sizes (`drawing/sizes.js`). We look from a hill, 9 m up, so a thing lower on the screen is closer and bigger. The cabin door and the trees already fit it. The size table is in the plan.
- Changed: the people are drawn in code at their real size: an adult is 1.75 m, a kid 1.2 m. Seen from the side, their legs and arms swing at the pace they walk. They wear hats in winter, and carry umbrellas in the rain. The couple walks a black dog on a leash. They also walk in the evening and in the rain, like dog owners do. When it is below 3°C, their breath shows as a small white cloud.
- Added: puddles on the dirt paths of spring and autumn in the rain, and low path lights that throw a warm pool of light on the path at night.
- Changed: the bench is half its old size, 1.8 m wide. The deer is twice as big, in fine pixels. The ducks are smaller, and swim nearer the shore.
- Added: a path at the front of each season, where the people walk: dirt in spring and autumn, a boardwalk on the summer sand, and trodden snow in winter. It goes on into the joins, and the people walk on into the joins too.
- Fixed: the people walked in front of the big trees at the edges. Now the parts in front of the path are drawn again over them, so they walk behind the trunks and the low pine branches.
- Added: the people and the animals follow the weather and the time. In a storm everyone stays home. At night fewer people walk, and late at night no one. The ducks sleep at night.
- Added: gulls over the summer sea, a fish that jumps in the spring and autumn lakes, a squirrel in autumn, 3 butterflies in spring, and in the winter snow a hare by day and a fox at night, with tracks.
- Changed: the weather icon is as tall as a capital letter, and stands on the line of the text.
- Changed: the GIF shows the weather line, with a test temperature (`?temperature=14`).
- Changed: the 8 landmarks are drawn again, bigger and with a lit side and windows. The Eiffel Tower is bronze, so it shows on the blue mountain. The Colosseum is warm stone, with wide arches and shaded ends.
- Changed: the northern lights are one belt that bends across the sky, with thin rays that flicker slowly.
- Changed: the demo panel, the edit bar and the city search have a pixel frame: stepped corners and a thin light line inside.
- Added: the Add list in the edit mode has the parts of all seasons. A cherry tree in autumn keeps its blossoms, in the dusk or night tint of autumn.
- Tried: a white mountain hare. It is true to nature, but it does not show on the snow, so the hare is brown.
- Learned: a frame of a season takes 2.3 to 3.9 ms, about 0.3 ms more than before, and 3.5 ms for winter at night, because the aurora has twice as many strips. A join takes 7.0 to 10.1 ms, up to 1.5 ms more: it draws the people of both seasons, and the join from summer to autumn draws its path in every frame, because its tide moves.
- Learned: the colors of a season are the key of its cached land. A raw number in them, the sky's tint amount, changed a tiny bit in every frame, so winter drew its whole land again each time: 11.6 ms per frame. Rounded to 2 decimals, it is 3.5 ms again.

## 27. Small fixes, a beach towel and more birds

![The boat in the water, and the towel and the beach umbrella on the summer sand](images/27-beach.png)

![The small spring trees behind the path, so the people walk free](images/27-path-free.png)

![A V of geese in autumn, and gulls with black wing tips](images/27-birds.png)

- Fixed: the boat floated 1 fine pixel above the sea. Now the lowest row of its hull lies on the water.
- Fixed: the umbrella stuck to the head. Now there is 1 fine pixel between the hair or hat and the rim.
- Fixed: the small trees in spring and autumn and a grass tuft stood on the walk path. Now they stand behind it, at y 172. Only the big trees at the edges stand in front of the path.
- Changed: the fireflies are true to nature. The common glow-worm lives in all of Europe up to about central Finland, and glows on dry nights from May to September, mostly in July. So they show in summer, 4 of them on May nights in spring, none above 64 degrees latitude, and none in rain, snow or a storm.
- Added: a beach towel and a beach umbrella on the summer sand, at real size. The towel lies at an angle, its far end to the north-west. The umbrella is open by day in good weather, and folded at night, in the rain and in a storm.
- Added: other birds in the sky. A big V flock in spring and autumn is grey-brown geese. Some small groups are white gulls with black wing tips. The rest stay black.
- Added: a test page with all weather icons, big, by day and by night (`?icons`), so the icons are easy to judge. It is in the screenshot tool too.
- Changed: on a cloudy night, the weather icon shows a moon crescent behind the cloud, not a plain cloud. Snowflakes are small crosses, not dots.
- Changed: the skyline buildings have more shape: some tall towers have a narrower top, some low buildings a roof in steps, and each building a lit left edge.
- Changed: `CLAUDE.md` is less than half its old size. The notes on each part of the code moved to `docs/code-notes.md`.
- Changed: each person walks in their own way: their own step length and arm swing. 2 kids hop a little, the older man walks with his hands in his pockets, and the father carries a shopping bag.
- Added: tests for the firefly rules and the bird kinds, and a screenshot case for a May night.
- Tried: a sunbed seen from the side. Seen from the hill, a towel at an angle looks more natural.
- Learned: no source gave a temperature for when glow-worms glow, so there is no temperature rule.

## 28. A window icon, wider pines and the winter path

![The new icon: a pixel window, day on the left and night on the right](images/28-window-icon.png)

![The pines now (top), wider (middle), and wider with 3 heights on the right (bottom, chosen)](images/28-pines-compare.png)

![The cottage path ends on the trodden-snow walk path](images/28-winter-path.png)

- Changed: the icon is a pixel window. A wooden frame with a cross looks out on the scene: the sun and day in the left panes, the moon and night in the right panes, land and sea below. The time is gone: at 16 pixels it could not be read. The tab icon still follows the season and day or night.
- Changed: the pines are wider (branches 0.39 of the height, were 0.32), and the big pines on the right have 3 heights.
- Fixed: the cottage path ran across the walk path to the bottom of the screen. Now it ends on the walk path, and the trodden snow is a bit darker, so the walk path shows.
- Changed: the towel lies straight toward the sea. Tried at 20 and 45 degrees: the stripes get stair steps at this size.
- Changed: the cloudy icons are 11 pixels wide, with a bigger sun, or a round moon at night, half behind the cloud. The icon sheet (`?icons`) shows the icons 6 times their size, so they fit the screen.
- Fixed: the rule "no tree covers another" in `CLAUDE.md` is for the joins only, as it was.
- Learned: a season button pans the camera through the seasons between, for a few seconds. With a searched city (Tokyo, Berlin) the test browser showed no errors and kept 60 frames per second.

## 29. Free paths, a real towel and a favicon page

![All trees stand behind the walk paths, in each season and in 2 joins](images/29-free-paths.png)

![2 towels that point to the sea, one on each side of the umbrella](images/29-towel.png)

![The pines before (left), and with closer tiers, no dark band and the new snow (right)](images/29-pines-tiers.png)

![The favicon page: each season by day, by night and split, big and at its real sizes](images/29-favicon-sheet.png)

- Changed: no tree stands on a walk path, like in a planned park. The big trees, the big pines at the edges and the 2 palms stand behind the path, at y 172, a bit smaller to fit the size scale. The people walk in front of them.
- Changed: 2 towels point out to the sea, one on each side of the umbrella, with stripes across them (blue, white and yellow, and teal, white and coral) and a fringe at both ends. Their far end is a bit narrower, and they are a bit longer than strict perspective gives, so they look like towels, not boxes.
- Tried: a towel at an angle (stair steps in the stripes), one lying along the beach (Alp did not like it), and a short one toward the sea (it looked like a box).
- Changed: the branch tiers of the big winter pines are closer, so more branches cover the dark core. Before, it showed as a triangle between the tiers.
- Fixed: the dark core of the pines went down to the trunk, wider than the lowest branches, so a dark band showed under them. Now it ends at the lowest branches.
- Changed: the snow on the big pines lies in one cap on the outer end of each branch, where the tier above does not cover it. Before, short lumps sat in the middle of the branches, so only loose white specks showed between the tiers.
- Fixed: after a city search the scene froze, while the clock and the panel went on. One drawing stopped on an error, and the frame loop asked for the next frame only after a drawing, so no frame came again. Now it asks for the next frame first. The error itself came from the dev server and the page getting out of step while files changed. A restart of `npm start` fixed it, and it did not show again in the test browser.
- Added: a test page with the favicon of each season, big, by day, by night and split, with its real sizes of 32 and 16 pixels under it (`?favicon`). The 2 test pages are in one file, `ui/test-sheets.js`. It is in the screenshot tool too.

## 30. New landmarks, a Sydney ferry and search keys

![The 8 landmarks in the scene, drawn again in fine pixels](images/30-landmarks.png)

![A big pine before (left) and after (right): no snow gap on top of the trunk](images/30-pine-trunk.png)

![The Sydney ferry in front of the Opera House, by day and at night](images/30-sydney-ferry.png)

- Changed: the 8 landmarks are drawn again, in fine pixels, so they have 2 times the detail at the same size. Each one has its own real colors, with the light from the left, and keeps 85% of its colors (15% is the far mountain color). Before, they were 1 grid step per pixel, mostly grey and mixed a lot with the mountains, so Sydney looked like stripes and Rome like an office block.
- Added: a ferry in Sydney, green and cream with a yellow funnel, 8 steps long. It waits at a quay right of the Opera House, sails left along the far shore and comes back. Only in spring and autumn (winter has ice), and it stays at the quay in a storm. At night its windows light up.
- Added: Up and Down mark a city in the search list, and Enter opens the marked one.
- Fixed: the big winter pines had a gap between the trunk top and the lowest branches. The ground snow showed in it and looked like snow on the trunk. Now the trunk goes up under the lowest branches.
- Fixed: a new import line landed inside another import in `spring.js`, so `npm start` stopped. Learned: run `npm run build` after each change to the imports, not only `node --check`.
- Learned: the screenshot start place is Oslo, a big city, so every default scene shows the Oslo landmark. A change to it changes most screenshots.
- Learned: copying the pixels of the reference picture cannot work. The landmark is about 4 times smaller than the picture, so it must be drawn again anyway. The picture is someone else's art, so it is only a guide.

## 31. Every place looks like itself: building styles

![Building styles by day: Bergen, Ankara, Lyon (top), Chicago, Osaka, Oslo in winter (bottom)](images/31-building-styles.png)

![Bergen and Chicago at night](images/31-building-styles-night.png)

- Added: a building style for each place, picked by one rule: the city's own style, else its country's, else its region's, else a general style (`places/place-style.js`, `places/building-styles.js`). Styles for Oslo, Bergen, Norway, France, Italy, Britain, Turkey, the United States and Japan, for 7 regions, and a general one.
- Changed: the skyline buildings are drawn in fine pixels, like the landmarks, with their own real colors and the light from the left (`places/building-pictures.js`). 7 kinds: wooden houses with white trim, stone blocks with mansard or hip roofs, balconies and shutters, blocks of flats with stacks of balconies, glass towers, old stone towers, low Japanese houses, and cranes. Before, they were grey blocks.
- Added: lit signs in Japan, red lights on masts and cranes, shop windows and chimney pots. At night the buildings go dark and the windows glow.
- Changed: the landmarks are keyed by country and city, like `FR/Paris`, so a London in Canada does not get Big Ben. `?skyline=NO/Bergen` shows a city's style in the screenshot tool.
- Tried: minarets and mosques between the Turkish blocks. Alp: no streets full of religious buildings. They come only as a landmark now.
- Learned: drawing runs of the same color as one box keeps the detailed buildings as fast as the old blocks.
- Changed: the plan is tidier. The done feedback items moved out, and the open ones are in one section.

## 32. Ankara, Cappadocia and a panel for everyone

![Cappadocia at sunrise: balloons over the rock chimneys](images/32-cappadocia.png)

![Ankara: Anıtkabir and Atakule](images/32-ankara.png)

- Added: Anıtkabir in Ankara, with a Turkish flag, and Atakule next to it. A place can show a few landmarks now (`PLACE_LANDMARKS`).
- Added: the rock chimneys of Cappadocia for every place in Nevşehir Province, also a small town like Göreme (`AREA_LANDMARKS`). A landmark shows in a small place too, without the city buildings.
- Added: hot-air balloons over Cappadocia at sunrise, only in calm, dry weather, like the real flights (`places/balloons.js`).
- Added: a house next to the place name goes back to your own place. It replaces the button in the search.
- Fixed: the search put Goreme in Bulgaria before Göreme. Places with the typed name come first now, the biggest first.
- Changed: the panel under the clock is for every visitor. Hide is remembered, and Edit needs `?edit`.
- Changed: the files are tidier: `places/` holds the skyline and the landmarks, `life/` the people and the animals, and `tools/landmarks/` draws the landmark pictures.
- Added: `docs/places.md`, the landmarks of every capital and famous place, and easter eggs.
- Tried: a star pointing at the crescent on the flag. Alp: a plain upright star, small.
- Changed: Anıtkabir drawn again from Alp's photos: no raised hall on top, a thick plain roof band, tall square pillars and warm limestone.
- Learned: the geocoding API calls the province "Nevşehir Province". Check the real answer before writing a key.

## 33. Seasons that fit the place

![A place with summer all year: the beach, the bay, the harbour and the rainforest](images/33-summer-scenes.png)

![A place with no snowy winter: autumn runs on into spring](images/33-join-autumn-spring.png)

- Added: the seasons come from the place's climate: 10 years of ERA5 data (weather rebuilt from real measurements) from Open-Meteo, asked once per place and saved in the browser. The world, the tour and the season buttons show only the seasons the place has.
- Added: where snow falls, it is winter. A month with 1 snow day or more on average is winter: Istanbul, London and Vancouver get December to February, Oslo November to March, and Singapore no winter.
- Added: a place with summer all year gets 4 summer scenes: the beach, a green bay with the skyline, a harbour with moored boats, and a misty rainforest bay with banana plants. One Summer button, with dots under it like a photo slider.
- Added: the weather row shows only the weather that can happen at the place: no Snow button in Singapore.
- Added: near the equator the page guesses summer all year until the climate answer comes.
- Changed: the world holds scenes, not seasons. Each scene says its season, so the buttons stay seasons.
- Fixed: a test season in Sydney gave a winter sun. It uses the middle month of that season at the place now.
- Tried: 4 climate sources against the station normals of 22 cities. ERA5 was the closest, about 0.9 °C off on average. The old climate model was 1.3 °C off and too cold everywhere.
- Tried: "snow in that month in most years" as the winter rule. It gave Vancouver no winter, so the rule counts the snow days instead.
- Learned: Tromsø was wrong because of the rounding, not the data. At a tenth of a degree, its point lay on a 699 m mountain. The place goes at 2 decimals now, like the weather.
- Learned: 10 years of daily data counts as about 52 requests at Open-Meteo, and the limit is 5,000 an hour. A test of many cities must go slowly.

## 34. A mild winter

![The mild winter park on a clear day](images/34-mild-winter.png)

![Frost on a clear night, and the join from autumn](images/34-frost-and-join.png)

- Added: a mild winter scene for places where the coldest month stays above 0 °C, like London, Istanbul and Vancouver. A park by a lake that does not freeze: grey water with ducks, bare trees, a holly bush, the bench and puddles on the path. Oslo and Tromsø keep the frozen lake.
- Added: bare trees. Big limbs fork up to 5 times, the thin branches get short side twigs, and a fine haze sits at the twig ends.
- Added: frost on the grass of the park on clear, cold nights. It melts in the morning and is gone by 11:00. Clouds, rain, snow or air above 3 °C give no frost.
- Added: `?climate=wet`, a test climate with Istanbul's temperatures and snow days.
- Tried: thin snow patches on the grass. Alp chose frost in their place.

## 35. Scenes by place, and the land

![Summer at Ås: the lake with a jetty, in place of the beach](images/35-summer-lake.png)

![Flat land like Berlin gets low hills, steep land like Bergen the full mountains](images/35-mountains-by-land.png)

- Added: spring trees by place: fresh green by default, cream-white bird cherry in the Nordic countries, pink cherry in Japan.
- Added: the summer scenes by place: the harbour only in a big city, the rainforest only where every month is warm and wet.
- Added: the same brown park bench in every season, tulips by it in spring, fallen leaves under the autumn trees and petals under the trees in bloom.
- Added: the land facts of the whole world, bundled with the page: for each cell of about 5 km, how far the sea, a lake and a big river are, and how steep and high the land is. Built once from Natural Earth, HydroLAKES and NOAA ETOPO 2022 (460 small PNG files, 13.6 MB). No outside service, no login.
- Added: the mountains fit the land: low hills on flat land, the full mountains where the land is steep. Low hills have no snow.
- Added: the summer lake, in place of the beach where the sea is more than 5 km away: a meadow with summer flowers, leafy trees, the bench, a wooden jetty and water lilies.
- Added: the data credits behind an i button in the bottom right corner of the panel.
- Added: `?land=flat`, `hills` or `steep` for testing.
- Tried: NASA MODIS land cover for deserts and grassland. It needs a login, so Alp chose to keep the app independent: the land type will come from the climate instead.
- Learned: a coastal city can read as inland when the middle of its cell is on land. The build takes the nearest the sea comes anywhere in the cell, so Oslo is 2 km from the sea, and Ås 8 km.

## 36. The water of the place: sea, lake, river or fields

![Spring by the sea and by a river, summer and winter with no water near](images/36-land-versions.png)

![Joins: a bay ends at the fields, a river freezes, the sea meets the beach, a river at night](images/36-joins.png)

![The farm styles by place, in 4 sizes: Nordic, western, southern, eastern, American, East Asian and general](images/36-farm-styles.png)

- Added: one rule picks the water of the place from the land facts: the sea within 5 km, else a lake within 2 km, else a big river within 2 km, else none. Every lake scene follows it: spring, the summer lake, autumn, the frozen lake and the park.
- Added: by the sea, the scenes look across a bay to the far shore, so the mountains and the skyline stay. Sea colors, white caps, and rocks with seaweed along the shore. In a snowy winter the sea stays open, with snow on the rocks.
- Added: by a river, fields from the horizon down to the far bank, then the river, with light lines that float to the right. In a snowy winter it freezes.
- Added: with no water near, fields from the horizon down to the hill in front: hedges with trees, a gravel road, farms with a house and a red barn, and straw bales in summer and autumn. The farm windows glow at night. Snowy fields in winter.
- Added: the fields follow the size scale. The ground at the shore is about 60 m away, so the near field is one big field, and the rows get thinner toward the horizon.
- Added: a join matches where the water starts, too. A lake narrows into a river, and the water ends in a shore where the next scene has fields.
- Added: the farm buildings are pictures now, like the landmarks: seen at an angle, with a lit gable end, and drawn on whole cells, mirrored around the middle, so no gable or window is lopsided. 4 sizes for the rows of fields.
- Added: farms that look like the place: a white or yellow house and a red barn in the Nordic countries, slate and brick in the west, terracotta and green shutters in the south, painted wood in the east, a red gambrel barn and a silo in America, plaster and dark timber in East Asia.
- Added: women and girls among the walkers: a woman with long hair in the couple with the dog, a girl with a ponytail and a skirt in the family, and an older woman with a grey bun and a bag next to the older man.
- Added: the water near the exact place comes from OpenStreetMap: the real distance from the point to the coast, the nearest lake and the nearest river, asked once per place and saved. A small town shows a lake or a river only within 1 km, a big city within 2 km. Ås centre gets fields (Årungen is 2.75 km away), Hamar the frozen lake (Mjøsa, 0.11 km). The grid stays as the backup.
- Added: `?land=river` for testing, and "Made by Alp Işık" with a GitHub link at the top of the i panel.
- Changed: no ducks, fish, jetty or ferry where the place has no water. The water lilies grow only on a lake.
- Changed: over fields, the line under the far forest takes the color of the far fields. It was a shore line for the lake.
- Tried: farm buildings worked out from meters. Rounding them to fine pixels made some gables and windows lopsided, so they became pictures.
- Tried: fields of the same size in every row. They looked like long planks, and broke the size scale.
- Learned: the land grid keeps the closest a lake comes anywhere in a cell of about 5 km, so the centre of Ås counted as "by a lake". Only the real map can tell a town from its neighbour lake.
- Learned: the public Overpass servers can be full: an answer took 35 seconds, then they answered 502. The page gives up after 40 seconds, tries a mirror next, and waits longer after each failure.
- Learned: a road 5 m wide 200 m away is a slim line from 9 m up, but a house there is 10 steps tall. Depth shrinks much faster than height.

## 37. Trees that fit the place

![The beach in a warm place, a mild place and a cold place](images/37-beach-trees.png)

- Added: the trees on the beach follow the climate of the place. Palms where the coldest month is 8 °C or warmer (Nice, Barcelona, Lisbon, Sydney, the tropics). Leafy trees where the winter is mild (London, Istanbul). A birch where the winter is cold (Oslo).
- Added: a part of a scene can grow only at some places (`fitsPlace` on a model). A part that does not fit is not drawn and cannot be picked in the edit mode.
- Changed: the coconuts on the sand show only with the palms.
- Changed: summer draws a bit faster in a cold place: 3.6 ms per frame, 4.1 ms with the palms.
- Fixed: the far end of the farm roofs slopes like the gable, so the roof reads as seen at an angle (Alp's sketch). The houses and the barns, in all styles and sizes.
- Tried: a pine next to the birch. It has the shape of a spruce, which does not grow on a beach, so it went.
- Learned: the bay needs no rule. It shows only where it is summer all year, and palms grow there.

## 38. Public on GitHub, and bug fixes

2026-12-02

- Changed: the repo is public now. A scan of the whole git history found no secrets.
- Changed: Pixel Window is on my GitHub profile README in place of the old weather app.
- Removed: the archived `weather-app` repo. Entry 17 keeps its screenshots.
- Added: the clock is live on GitHub Pages: [alp-isik.github.io/pixel-window](https://alp-isik.github.io/pixel-window/).
- No license file on purpose: people can read the code, but not reuse it.
- Changed: the repo was made again on GitHub with the same history, so old commits from before a history rewrite are gone.
- Fixed: the place name is saved in the browser, so BigDataCloud is asked only once per place, as its fair use policy asks. Tested in Chrome: a reload sends no new request.
- Fixed: the privacy part of the README now names OpenStreetMap too. The location goes there, rounded to about 100 m, for the water near the place.
- Fixed: near the poles, a day with no sunrise or no sunset used a made-up day from 06:00 to 20:00. Now a polar night is night all day, with a dim twilight at midday where the sun is only a little under the horizon (Tromsø), and the midnight sun stays up, low at midnight. The panel says "polar night" or "midnight sun".
- Fixed: Enter in the search could show a city from the list of an older text. A late weather answer could replace the weather of the new city. When the weather of a new city failed, the old weather and its snow stayed. A slow `?city=` link could replace a city picked later.
- Fixed: with no network at the start, the place name stayed as coordinates. Each weather refresh now asks again, only for the own place.
- Fixed: a very long place name ran off a 390 px phone. It is cut to 40 characters with "...", and the row shrinks to fit.
- Fixed: `?hour=1e400` and `?temperature=1e400` broke the clock and the widget. The search box takes at most 100 letters.
- Fixed: the house button went to Oslo when the browser gave the location after a search. Now it goes to the real place.
- Changed: the clock now goes live on every push to `main`, after the tests pass. Before, the deploy had to be started by hand.
- Learned: the speed did not change: 2.3 to 3.8 ms per frame for a season, 6.8 to 9.1 ms for a join (Oslo; the speed tool has no polar place).

## 39. A steady deploy, and fewer comments

2026-12-04

- Fixed: the deploy to GitHub Pages failed now and then with "No artifacts named github-pages", and a re-run failed with "Multiple artifacts". The build and the deploy are now two jobs, so the upload is done before the deploy looks for it (actions/deploy-pages issue 451).
- Changed: comments in 31 files. Removed about 20 that only repeat the code, and fixed or shortened about 35. Wrong ones fixed: the people count (5 adults, not 4), the sun arc unit (grid steps, not canvas pixels), and names of files that no longer exist. Only comments changed: the tests pass and the built site is the same, byte for byte.

## 40. Pixel Window is now Cellverse

2026-12-09

- Changed: the app is now Cellverse: the page title, the app name, the package name, the VS Code task and the docs. Every pixel and every character is one cell of the same grid. The new link: [alp-isik.github.io/cellverse](https://alp-isik.github.io/cellverse/).
- Added: a `// prettier-ignore` line above each sprite and pixel array, so Prettier keeps their rows when VS Code formats on save.
- Changed: the GitHub repo is now `alp-isik/cellverse`, and the page is live at the new link. The old repo link forwards to the new one. The old page link gives 404.

## 41. Display modes and a new panel

2026-12-09

- Added: display modes. The finished frame is drawn again in cells of 1 to 8 pixels: Pixel (a coarser pixel mosaic above cell 1), Mosaic (stone tiles with grout, like a church mosaic), and the character modes Classic, Blocks, Dense, Dots and Braille, in color, tinted, green or mono. The clock, the place and the weather stay in the pixel font. The edit mode shows Pixel. The code is in `src/cells/`, with no app code in it.
- Added: settings saved in the browser like Hide, and in the address (`?mode=classic&cell=4&color=tinted`). Keys: M and Shift+M step through the modes, [ and ] change the cell size.
- Changed: the panel has 2 tabs, World (the rows of the old demo panel) and Look (a tile with a sample for each mode, the cell sizes with the grid and the ms per frame, the colors). The buttons have no frame, sit in a faint well, and have pixel-step corners. The show button says "Panel H".
- Learned: one bitmap per character, written into one `ImageData`, costs about the same at every cell size: 2 to 3 ms at cell 4 and about 5 ms at cell 1 in the tools. With the graphics card, reading the frame back waits for the card, so cell 1 takes a few ms more. `npm run speed -- --modes` prints the table.
- Tried: the braille set of the plan (left column first) made stripes. The dots now come in a spread order.
- Faster (after the teacher demo felt laggy): 5 caches (the sky and water bands, the clouds, the leafy trees in the joins, the summer shore, the test values) make a frame 2 to 3 times faster, with the same pixels. The scene now redraws 30 times a second, not 12, and the palm crowns cache 96 moments, not 48.

![Mosaic with the Look tab, Mosaic, Classic and Dense tinted](images/40-display-modes.png)

## 42. The Mode tab, one cell size and UI tests

2026-12-09

- Changed: the Look tab is now the Mode tab. W opens World and M opens Mode, and the arrow keys work in the open tab: Left / Right move 1 hour in World; in Mode, Up / Down pick the mode and Left / Right the cell size. Why: `[` and `]` need AltGr on Alp's Norwegian keyboard. Each row shows its key tip at the right end, and the panel is 50em wide to fit it.
- Changed: the bottom line of the Mode tab shows the grid and the time per frame, like "Grid 320 x 180 = 57 600 cells, 4.8 ms per frame".
- Changed: one cell size for all modes. The size Alp picks stays when he changes the mode (before, each mode kept its own). A look saved the old way keeps the size of its mode.
- Changed: the readout shows the time of the whole frame (the scene and the cells), so Pixel shows its ms too. Tinted is the first color style: plain Color left the dark parts too dark.
- Fixed: on a phone, the city search list drew behind the panel and could not be tapped. The clock container goes above the panel while the search is open.
- Changed: a screen with no mouse (a phone) hides the key tips and the key letters.
- Fixed: stale docs found by a sceptic review: the tab icon has no time, `?demo` is gone, dead plan links, the devlog entry numbers.
- Added: UI tests in a real Chrome (`npm run test:ui`, `tests/ui/panel-ui.js`): the cell size stays when the mode changes, the look stays after a reload, the readout, and the keys. The cell size test failed on the old code.

## 43. The page on a phone, and the old UI parts

2026-12-09 (afk run)

- Changed: on a phone (or any screen under 40rem wide or 30rem high), the page starts with only the Panel button. Why: the open panel covered the clock digits upright and the weather line sideways.
- Changed: on a small screen, the clock moves to the top while the panel is open, and the sun times in the panel header stay on one line.
- Added: 2 UI tests at phone size (390 x 844 and 844 x 390): the panel starts hidden, and the open panel starts below the clock. Both failed on the old code.
- Changed: the rotate hint, the city search and the edit bar look like the panel (`.pixel-box` in `styles.css`): the same dark box, pixel-step corners, pixel font, and buttons, text box and lists in faint wells. The city the arrow keys are on is white, like a picked panel button, and the region and country of each city are dim.
- Changed: the panel rules are class rules now, not id rules, so one rule styles the buttons of every box. The clock no longer makes its own layer (`z-index`), so the city list draws above the open panel on a phone on its side.
- Fixed (from a full review): a broken saved value (edits or place) or a broken search answer no longer stops the page. Samoa, Tonga and Kiribati no longer show night all day. A busy map server no longer makes a coastal city lose its sea for good. The real weather loads also after a `?weather=` link. Space on a focused button presses it, and browser shortcuts like Ctrl+0 and Alt+Left no longer change the page. The hour slider follows the time after a drag that ends off the slider. A jump to 13:00 on the day the clocks change is 13:00, not 14:00.
- Fixed: the place sent to OpenStreetMap is rounded to about 100 m, as the README says.
- Changed (accessibility): picked buttons say "pressed" to a screen reader, the button groups have names, the focus stays in place when the search or the panel closes, the focus ring shows on a picked button and on the place name, buttons are at least 24 px tall, the tab that is not open is easier to read, and "reduce motion" in the system turns the slide between seasons into a jump. On an upright phone the rotate hint no longer covers the place name. Reset in the edit mode asks first.
- Fixed (from a user test): a weather or climate request that fails waits 1, 2, 4, 8 minutes before the next try, so a rate-limited API is not asked every minute. An empty `?hour=` or `?temperature=` is left out, not read as 0. A place name with no country no longer shows "undefined". Escape closes the search also from a city in the list, and Enter with 1 letter says "Type at least 2 letters."

## 44. Fixes from the plan

2026-12-10 (afk run)

- Fixed: on a narrow screen (a phone held upright), each row name (Day, Tour, Sky, Mode, Cell, Color) stays on the left of its buttons. The buttons wrap inside their well, and the key tip and the i button go under them. Before, the name stood alone on a line above its buttons. A UI test at 390 x 844 and 844 x 390 checks it, and failed on the old code.
- Fixed: a search for Ås showed a lake, then the farms. The land grid measures from the middle of a 5 km cell, and the cell of Ås holds a part of a lake, so the page showed a lake until OpenStreetMap answered (the lake is 2.75 km away). Now no lake or river shows until that answer comes. A unit test checks it, and failed on the old code.
- Fixed: a search for "Ås" put Aš in Czechia first (it is bigger, and both are "As" in plain letters), so Enter opened Czechia. A name in the typed letters now comes first.
- Fixed: walkers vanished on the way from a join into the next season, and popped up at the other edge. A walker looped over 660 steps, but a season and its join are 480. Now the loop is 480, so where a walker leaves a join, the same walker of the next season takes over at the same spot (only the clothes change). The people come by a bit more often. A unit test follows each walker through a season, a join and the next season, and failed on the old code.
- Changed: in a storm the trunks of the leafy and the bare trees stand still, and only the crown sways, most at the top. Before, the whole tree bent from its foot. Checked with the storm screenshots.
- Fixed: near the midnight sun weeks, the sunset is after midnight (Tromsø on 18 May: 00:18). The page showed night from 00:00 and "sunset 24:18". The sun, the time of day and the sky now count the hours from midday, so the sun stays low in the west until 00:18, and the panel shows "sunset 00:18". Unit tests check it, and failed on the old code.
- Fixed: for a searched city, a jump to an hour (Dawn, Day, Dusk, Night, `?hour=`) near that city's clock change could land an hour off (Sydney on 5 April: 01:00 became 02:00). The hour is now counted in UTC with the city's own offset. A unit test checks it, and failed on the old code.
- Fixed: the clock jumped up about 14 px when the weather came in, and 1 px when the weather text changed (a "g" or "y" is taller). The weather line now keeps its room from the start, as tall as its tallest text. A UI test checks it, and failed on the old code.
- Changed: one reader for the values saved in the browser (`readSavedJson` in `core/checks.js`), each with its own check. A saved water or land value with a distance that is not a number is now asked again, not used.
- Added: clothes for each season (`life/clothes.js`). On the summer beach: swim trunks or a swimsuit, bare feet and sun hats. In the other summer scenes: T-shirts, shorts and dresses. Light jackets in spring, jackets and scarves in autumn, raincoats in the rain, and coats, knit hats, scarves and mittens in winter and in snow. Each person has their own colors. Unit tests check which clothes a scene and the weather give.
- Changed: when an Overpass server fails, the page asks the mirror at once, and waits only when both failed. Before, a fast failure (0.2 s) still waited a full minute. 2 unit tests, both failed on the old code.
- Fixed: for a searched city, the shown hour could be one off near the computer's own clock change (Sydney seen from Oslo on 29 March: 11:30 for 10:30). `toShownTime` now builds the date from the city's wall clock. A unit test checks it, and failed on the old code.
- Changed: the puddles on the path have a ragged edge, a soft rim of wet mud, the sky and a tree in the water, and rain rings when it rains.
- Fixed (from the code review of the afk branch): the puddle rain rings got the night tint twice, and now follow the amount of rain like the lake rings. Beach walkers wear summer clothes at night and below 20 °C, and no sun hats at night. The city search finds "Ås" also when it is typed as "A" and a ring, like on a Mac (`normalize("NFC")`). The weather line hangs under the clock, so it takes no room while the weather is not known, and the clock still stays in place when it comes. Unit tests (clothes, search) and a UI test (the weather line) check them, and failed on the old code. The puddles are checked with the rain and storm screenshots.

## 45. Puddles that look like water

2026-12-10 (afk run)

- Changed: the puddles on the path looked like grey patches (Alp: "needs work to be more realistic"). Seen from the hill, a puddle is wide and flat and mirrors the sky. Now each one is 5 to 10 steps wide, mostly the light sky, with a dark band on its far row where the far side of the path shows in it. The outline is uneven and not the same on both sides, half of them have a second, smaller pool at one end, the wet mud is only in spots, and two small drops of water lie near each one. The rain rings are dark on the light water. Checked with all rain screenshots (autumn, spring, the wet winter, the hills, the river, Cappadocia at sunrise).

![The path in the rain, before (top) and after (bottom)](images/45-puddles.png)

## 46. Real butterflies

2026-12-10 (afk run)

- Changed: the butterflies were one-color "H" shapes (Alp: "something to make the butterflies better too"). Now each scene has real kinds in their own colors, in fine pixels: brimstone, small white and peacock in spring; common blue, small tortoiseshell and small white by the summer lake; brimstone, small white and small tortoiseshell in the bay; blue morpho, sulphur and julia in the rainforest.
- Added: the wings beat open, half and closed, about 3 times a second, and the body bobs with them. Closed wings show the underside color. In each 16-second round, a butterfly with a flower near its path glides down, rests on it for 4 seconds with its wings opening and closing slowly, then flies on.
- Checked with day, night and rain screenshots of spring, the summer lake, the bay and the rainforest. Unit tests for the landing.

![Spring, the rainforest and the summer lake, before (left) and after (right)](images/46-butterflies.png)

## 47. The couple sits on the bench

2026-12-10 (afk run)

- Added: the older couple stops for 20 seconds in the middle of each scene (Alp: "sometimes the people should get off the road and sit to the bench"). Where there is a bench (spring, autumn, the summer lake, the mild winter park), they walk up a slope behind it, sit down side by side, seen from behind with their heads and shoulders above the backrest, then go down to the path on the other side. Elsewhere, and in falling snow, they stand on the path and look at the view. In the rain they stay home, as before.
- Learned: the walkers go from one scene into the next through the join, so the stop must happen at the same moment in every scene. Their walk clock stands still while they stop (`getWalkClock`), and only what they do there depends on the scene.
- Checked with screenshots of the walk up, the sitting, the stop on the beach and in the snow, the unit tests for the stop, and the old test that no walker pops up or vanishes in a join.

![Autumn sitting, autumn and spring on the way up, the beach and the snow stop, before (left) and after (right)](images/47-bench.png)

## 48. A stone pine on the beach

2026-12-10 (afk run)

- Added: a coast with a mild winter and a hot, dry summer, like Istanbul, gets a stone pine (umbrella pine) on the beach in place of the leafy trees: a long bare trunk in red-brown, limbs that fan out, and a wide, flat crown of dark grey-green needles. The rule is a simple form of Köppen's: the warmest month 22 °C or more, and the driest of the 3 warmest months under 40 mm and under a third of the wettest of the 3 coldest. Vancouver (a cool summer) and Tokyo (a wet summer) keep the leafy trees.
- Changed: a stroke tree takes a crown shape (`ROUND_CROWN`, `UMBRELLA_CROWN` in `drawing/trees.js`). `?climate=wet` now has the rain of Istanbul too, so it shows the stone pine.
- Learned: Rome's ERA5 coldest month is 8.2 °C, so it keeps its palms.
- Fixed (code review): the couple's slope up to the bench is shorter, so they walk in front of the spring tulips and the path light, not over them. A butterfly on the summer lake no longer rests on a flower behind the bench. The drops of a puddle lie past its second pool, and the wet mud follows the main pool.
- Changed (tidy): one `wrap` helper in `drawing/math.js` for the 7 places that keep a value inside a range that goes around (the hour, the scene ring, the walkers). Same pixels.
- Changed: the city search is a real combobox (the WAI-ARIA pattern), so a screen reader hears the list and the city the arrow keys mark. Tab no longer stops on each city: the arrows move through the list. Same look. The search message ("No city found", a network error) is now read out the first time too, and a failed search clears the list of the older text, so a click can no longer pick from it.

![The beach with ?climate=wet, before (left) and after (right)](images/48-stone-pine.png)

## 49. One clock for the whole world

2026-12-10

- Changed: all motion runs on one world clock that follows the day speed (Alp: "the entire simulation should have the time as a thing theyre connected as"). Pause freezes the people, animals, boats, rain, waves and clouds. A fast day moves them faster, capped so they stay visible: 4x at 1 min/s, 8x at 10 min/s, 16x at 1 h/s. The settled snow grows on it too. The camera tour and the frame rate stay on real time.
- Changed: the older couple stops now and then, not every round: a list of 12 rounds, 0 (a walk past) to 30 seconds (Alp: "maybe randomize it a lil bit").
- Fixed: the couple stood still in the scenes without a bench (winter, the beach, the bay, the harbour, the rainforest) and in snow (Alp: "if the bench doesnt exist dont make em wait"). There they now stroll slower over the middle of the scene, so they reach the joins at the same moment as in the bench scenes.
- Learned: the full day speed is too fast to see: at 1 h/s a boat would cross the screen about 50 times a second.
- Checked: all 195 screenshots the same pixels at normal speed, 0 script errors; unit tests for the world clock and the random stops. The stroll: 40 cases changed, all scenes without a bench (at the default 5 s the couple is mid-stroll there: x 220, not 173); a test that the couple keeps moving where there is no bench, and that the joins match for every mix of bench and no-bench scenes.

## 50. Farms that stand free

2026-12-10

- Fixed: in the far fields a house looked like it stood on a tree, or cut one in half (Alp: "this breaks the illusion"). Two causes. All hedges with their trees were drawn first, then all farms, so a far farm was drawn over the crown of a nearer tree: a 7 m hedge tree is always taller than the gap to the row behind it. And the yard tree and the hedge trees stood on the same line as the house, half behind it. Now each row's hedge and farms are drawn far to near, the yard tree stands beside the house, and no hedge tree stands in a farm.
- Changed: the fields, hedges, road, straw bales and farms moved out of `water-kinds.js` into their own file, `drawing/far-fields.js` (Alp: "wym water kinds while we are drawing a farm"). The move alone: all 195 screenshots the same.
- Checked: a new test (`tests/far-fields.test.js`, failed before the fix); 27 field screenshots changed, as they should; `npm run speed` 0.9 to 5.2 ms a frame.

![The autumn farms, before (top) and after (bottom)](images/50-farms.png)

## Next

- Real roads and bridges from OpenStreetMap, so the land in front and the land behind connect, and a tractor on the road.
- Tell a fjord from an open coast, so an open coast shows the open sea.
- Far mountains from a wider view, so Denver sees the Rockies.
- A few houses for every known place.
