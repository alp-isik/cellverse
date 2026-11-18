# Devlog

How the digital clock grew from a clock on a video into a painted pixel scene that follows the seasons, the sun and the wind. The next chapter is about my weather app becoming part of it.

## Log

One entry for each work session, newest first. The chapters below tell the story with pictures.

| Date | Session | What happened | Chapter |
| --- | --- | --- | --- |
| 18 Nov 2026 | 4. One world, polished | Split the drawing code into topic files. Made the joins between the seasons look like real land: one level shore, slim far shores, mountains that sink into the sea next to summer, and reflections only on water. Split the demo panel into Day and Tour rows. Gave the winter pines 3 greens. Turned the cabin into a log cottage with a flagstone path. | [7](#7-one-world-polished) |
| 18 Nov 2026 | 3. From video to a pixel world | Replaced the video with a scene drawn in code. Added the 4 seasons, the real sun times, the demo panel, the marker style, lakes and mountains, the drawing cache, wind, birds, the island with the lighthouse, and one world with a camera that slides between the seasons. | [2](#2-an-animated-pixel-beach) to [6](#6-wind-and-small-details) |
| 2 Oct 2026 | 2. A README | Wrote the first README. | - |
| 5 Feb 2026 | 1. The first clock | A white clock over a looping beach video. | [1](#1-a-clock-over-a-beach-video) |

## 1. A clock over a beach video

February 2026.

![The first version: a white clock over a looping beach video](images/01-video-clock.png)

The first version was a white `HH:MM:SS` clock over a looping beach video. It worked, but the video was about 87 MB, and the scene was the same loop forever.

## 2. An animated pixel beach

18 November 2026.

![The pixel beach: a palm tree, a sun with a reflection, and waves](images/02-pixel-beach.png)

The video became a scene drawn in code on a small canvas: a sky in color bands, a sun with a reflection on the water, waves, a moving tide, a palm tree and a bird. The mood comes from the beach at the end of the game Katana Zero, in my own art. The whole scene is a few kilobytes of JavaScript instead of a large video.

## 3. Four seasons and the real sun

![Spring: green hills and cherry trees](images/03-seasons-spring.png)
![Winter: pines, a cabin and a Christmas tree](images/03-seasons-winter.png)

The scene changed with the season: spring hills, the summer beach, an autumn lake and a winter forest. The sky started to follow the real sun. The page works out sunrise and sunset for your location, so a northern winter day is short and its sun stays low. The colors fade over an hour from dawn to day to dusk to night. The trees got their first leaf strokes, inspired by tree drawings on Instagram.

A demo panel (`?demo`) made all of this easy to test: pick a season, jump to a time of day, drag a slider in the colors of the sky, and run the time at up to 3600x.

## 4. A marker style

![Summer: a palm with separate fronds, painted in layered strokes](images/04-marker-summer.png)
![Autumn: birch trees with white bark](images/04-marker-autumn.png)

The palm and the trunks moved closer to that marker style. The palm took the most tries:

1. More leaves on the old shape: fuller, but still the wrong shape.
2. A fan of fronds: closer, but stiff.
3. Cut-outs of the real paintings in the scene: they clashed with the pixel style, and they were someone else's art. They were removed.
4. Separate fronds in a dome, each one painted with dense dark strokes and lighter strokes on top. This one stayed.

Tree trunks got three tones, a taper and limbs that grow up into the crown. The far forests became rows of round tree tops.

## 5. Lakes, mountains and speed

![Spring with mountains, a lake and a far forest](images/05-lakes-spring.png)
![Winter with a frozen lake, a dense pine forest and a log cabin](images/05-lakes-winter.png)

Every season got the same layout: mountains, a lake, a forest on the far shore and the ground in front. Winter got a frozen lake. The mountains got snow that runs down the gullies, and strokes that follow the slopes.

All this detail made the page slow: up to 92 ms for one frame, at 12 frames per second. The fix was a cache: the parts that do not move are drawn once on a hidden canvas and only copied after that. A frame dropped to about 4 ms. The demo panel also got more compact.

## 6. Wind and small details

![Spring today](images/06-now-spring.png)
![Summer at dusk](images/06-now-summer-dusk.png)
![Autumn today](images/06-now-autumn.png)
![Winter at night, with window light on the snow](images/06-now-winter-night.png)

The latest round added life:

- The pines bend in the wind. Each tier of branches is cached on its own, and the tips move in gusts that never repeat the same way.
- Birds cross the sky one trip after another: sometimes one, sometimes two or three, sometimes a flock in a V.
- An island with a small lighthouse sits on the summer horizon, as in the beach paintings.
- The cabin is seen at an angle, with round logs, a path through the snow, a lantern, soft smoke, and warm window light on the snow at night.

![The demo panel: season, time of day, a slider in sky colors, and speed](images/06-now-demo.png)

The demo panel today. Its hour slider shows the colors of the sky over the day.

## 7. One world, polished

18 November 2026.

The four seasons stood side by side in one world, and the camera slid from one to the next. But the strips between them ("joins") looked like two pictures fading into each other: two shores at different heights, see-through hills over the sea, and trees on top of each other. This session made the joins look like real land.

![From spring to summer: the mountains sink into the sea, and the far forest ends in a cape](images/07-join-spring-summer.png)
![From summer to autumn at night: the island runs on into the autumn shore, and the moon shines on the water](images/07-join-summer-autumn.png)

- **One shore:** all seasons have their shore at the same height, so it stays level through the joins. In summer the tide fades out near the edges, so the water line meets the joins at a fixed height.
- **Real coasts:** summer has open sea at the horizon. Next to it, the mountains of the other season sink into the sea, and its far forest ends in a cape. The island's beach runs on into the autumn shore. Only these two joins have sand. The other far shores are slim lines in the forest's color.
- **Reflections only on water:** the sun and moon shine on the water of the joins too, but never on the land, and not on the winter ice.
- **Nothing vanishes in view:** a season stays drawn until its edge trees are off the screen.

![The winter cottage at dusk: brown logs, an arched door, shuttered windows and a stone chimney](images/07-winter-cottage.png)

The winter cabin became a cottage, based on a picture of an English cottage, in winter colors: brown logs on a stone base, an arched door with a wreath, windows with green shutters and window boxes, a stone chimney, and snow on the roof like icing. A winding flagstone path with a kerb on each side leads to stone steps between two holly bushes. The pines got three greens, like the colors of the autumn forest. A red Norwegian house with white trim was also tried, but the brown logs felt cosier.

![The demo panel with separate rows for the day and the tour](images/07-demo-panel.png)

The demo panel got simpler. The day and the tour have their own rows now, so the tour can glide while the day stands still. A season button also moves the date to a day in that season, so the sun times match.

Under the hood, the 950-line drawing file became nine small files by topic. Screenshots of every season, time of day and join, taken before and after, showed that nothing changed by accident.

## Next: the weather app joins

![My weather app: Oslo, 1.1 °C, clear sky](images/08-weather-app.png)

My [weather app](https://github.com/alp-isik/weather-app) shows the current weather for any city with the free Open-Meteo API. It uses the same plain HTML, CSS and JavaScript as the clock. The plan is to make them one app: the scene shows the real weather where you are, with rain, snow and clouds, and the temperature sits under the clock like a widget. This devlog continues after the merge.

## What I learned

- Drawing a painted look with code is about shapes first. More detail on the wrong shape does not help.
- A side-by-side screenshot with the reference shows the problems much faster than a description.
- Parts that do not move should be drawn once and then copied. That made the page about 20 times faster.
- Inspiration is fine, copying is not: everything in the scene is drawn in code.
- Screenshots taken before and after a change, with the time and the random numbers frozen, show exactly what changed. Nothing else does that as well.
- Where two scenes meet, fading is not enough. The land must make sense: a coast, a cape, a beach that runs on.
