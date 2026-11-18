# Devlog

How the digital clock grew from a clock on a video into a painted pixel scene that follows the seasons, the sun and the wind. The next chapter is about my weather app becoming part of it.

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

The scene changed with the season: spring hills, the summer beach, an autumn lake and a winter forest. The sky started to follow the real sun. The page works out sunrise and sunset for your location, so a northern winter day is short and its sun stays low. The colors fade over an hour from dawn to day to dusk to night. The trees got their first leaf strokes, inspired by the trees of [Chụt Chít Art](https://www.instagram.com/chutchitart/).

A demo panel (`?demo`) made all of this easy to test: pick a season, jump to a time of day, drag a slider in the colors of the sky, and run the time at up to 3600x.

## 4. A marker style

![Summer: a palm with separate fronds, painted in layered strokes](images/04-marker-summer.png)
![Autumn: birch trees with white bark](images/04-marker-autumn.png)

The palm and the trunks moved closer to the marker paintings of Chụt Chít Art. The palm took the most tries:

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

## Next: the weather app joins

![My weather app: Oslo, 1.1 °C, clear sky](images/07-weather-app.png)

My [weather app](https://github.com/alp-isik/weather-app) shows the current weather for any city with the free Open-Meteo API. It uses the same plain HTML, CSS and JavaScript as the clock. The plan is to make them one app: the scene shows the real weather where you are, with rain, snow and clouds, and the temperature sits under the clock like a widget. This devlog continues after the merge.

## What I learned

- Drawing a painted look with code is about shapes first. More detail on the wrong shape does not help.
- A side-by-side screenshot with the reference shows the problems much faster than a description.
- Parts that do not move should be drawn once and then copied. That made the page about 20 times faster.
- Inspiration is fine, copying is not: everything in the scene is drawn in code.
