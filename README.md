# Cellverse

A small pixel-art world that is a live digital clock and a weather app at the same time. The scene follows the season, the time of day and the real weather of your place, or of any city you search. Built with plain HTML, CSS and JavaScript modules, with no libraries. Vite runs it while you work on it and builds it for the web.

**Live:** [alp-isik.github.io/cellverse](https://alp-isik.github.io/cellverse/)

![The camera goes once around the world: summer, autumn, winter and spring](media/tour.gif)

## Features

- Shows the current time as `HH:MM:SS`, in a bold pixel font drawn in code. The place name above it and the weather under it use the same font, one size smaller, with letters and accents
- A different scene for each season:
  - **Spring**: snowy mountains behind a lake, a flower meadow, trees that fit the place (fresh green, cream-white bird cherry in the Nordic countries, pink cherry in Japan), the park bench with tulips by it, butterflies, a fish that jumps in the lake, and falling petals from the blossom trees
  - **Summer**: a beach with the trees of the place (2 palms and coconuts in a warm place, a stone pine where the summer is hot and dry, like Istanbul, leafy trees where the winter is mild, a birch where it is cold), a beach towel and a beach umbrella (folded at night and in the rain), waves, a moving tide, and an island with a lighthouse whose beam sweeps the sea at night. A small sailboat sails along the horizon to a pier on a cape with 2 cottages. Gulls glide over the sea by day, and fireflies blink over the beach at night (a few also on May nights in spring, and none near the poles)
  - **Autumn**: a view from a hill over a lake, with orange and red trees, a bench, falling leaves, ducks and a jumping fish on the lake, and a squirrel
  - **Winter**: snowy mountains, a frozen lake, a pine forest, pines that sway in the wind, a cabin with a smoking chimney, a Christmas tree with a star and blinking lights, falling snow, a grazing deer, a hare by day and a fox at night with their tracks, and a belt of northern lights on clear nights
  - **Mild winter**, for a place where the coldest month stays above 0 °C, like London or Istanbul: a park by open grey water with ducks, bare trees, a holly bush, puddles on the path, and frost on the grass on clear, cold nights that melts in the morning
- The sky follows the real sun: dawn, day, dusk and night, with sunrise and sunset worked out for your location. Near the poles it shows the real polar night, with a dim twilight at midday, and the midnight sun, low in the sky at midnight
- The sun moves across the sky during the day and climbs as high as the real sun, so a northern winter sun stays low. At night, a moon in its real phase and blinking stars take its place, with a shooting star now and then
- Smooth changes: the colors fade over an hour from one time of day to the next, and when the season changes, the camera slides to it the short way around. The four seasons are one world, with a strip between each two where one season turns into the next
- Painted look: trees, pines and palm leaves made of layered marker strokes, mountains with snow gullies, puffy shaded clouds and grass blades, inspired by tree drawings on Instagram
- The real weather at your location, from the free Open-Meteo API: clouds and a grey sky, rain with rings on the water, snow in any season that settles on the ground in a long snowfall, fog, lightning in a storm, and wind that makes the pines, the palm and the leafy trees sway harder. Clouds dim the sun and the moon and throw shadows on the ground, birds stay away in bad weather (in spring and autumn, big flocks are geese, and some small groups are gulls), and the boat stays at its dock in a storm. A weather icon, the temperature, the weather in words and the wind show under the clock
- A city search, like in my old weather app: click the place name above the clock and type a city. While you type, a list shows the matching cities with their region and country, like "Paris, Texas, United States". Click one, or pick it with the Up and Down keys and Enter. The clock shows its local time, season, sun and weather, and the house next to the place name goes back to your own place. A big city (over 100 000 people) gets a skyline along the far shore, at the start, at your own place and after a search, with windows that glow at night. The buildings look like the place: colorful wooden rows in Bergen, mansard roofs and iron balconies in France, blocks of flats with balconies and red roofs in Turkey, towers in the United States, and low tiled houses and lit signs in Japan. Paris, Sydney, Oslo, Istanbul, Ankara, London, New York, Tokyo and Rome also get their landmarks, drawn in pixel art in their own colors. A place can show a few: Ankara has Anıtkabir and Atakule. A town in Cappadocia gets the rock chimneys, and at sunrise in calm weather the hot-air balloons fly over them. Sydney also gets a ferry that sails past the Opera House
- Little people walk on a path across the front of each season: a family, a couple with a dog, an older man and a child. They dress for the season and the weather: swimwear and sun hats on the beach on a warm day, jackets in spring and autumn, raincoats in the rain, and coats, knit hats, scarves and mittens in winter. They carry umbrellas in the rain, and their breath shows when it is cold. Puddles form on the paths in the rain, and low lights along the park paths glow at night. Now and then the older couple sits on the bench in the middle of a scene. Where there is no bench, they stroll on slower. Fewer walk at night, and in a storm everyone, people and animals, stays home
- Every part has a size that fits the others, on one scale: a person fits the bench, a duck fits the lake
- An edit mode: drag, copy and remove the parts of the scene, like the sprites of a 2D game
- Seasons that fit the place's climate: the page asks Open-Meteo's free historical weather API once for 10 years of ERA5 data (weather rebuilt from real measurements), and picks the seasons from the mean temperature and the snow of each month. Where snow falls, it is winter: Oslo gets all four, Tromsø a long winter, Istanbul and London a short one from December to February, Los Angeles none, and Singapore summer all year. A place with summer all year gets more summer scenes where they fit, so the tour still moves: the beach, a green bay with the skyline, a harbour with moored boats in a big city, and a misty rainforest bay where every month is warm and wet. Dots under the Summer button show the scenes, like the dots of a photo slider: click a dot, or Summer again, for the next one. The world, the tour and the season buttons show only the seasons the place has, and the weather buttons only the weather that can happen there (no snow in Singapore)
- The land fits the place: a place more than 5 km from the sea, like Ås, gets a summer lake with a wooden jetty and water lilies in place of the beach. Flat land like Berlin gets only low hills behind the lake, a hilly place like Ås low ridges, and Bergen the full snowy mountains. The water fits the place too, in every season, measured on OpenStreetMap from the exact spot (a small town needs the water within 1 km, a big city within 2 km): by the sea, a bay with rocks along the shore that stays open in winter; by a river, fields and then the river, which freezes in a snowy winter; and with no water near, farmland with hedges, a road, straw bales after the harvest, and farms that look like the place: red barns in the Nordic countries, terracotta in the south, a red gambrel barn and a silo in America. The facts (how far the sea, a lake and a big river are, and how steep and high the land is) come from small files next to the page, built once from public maps, so the page asks no outside service for them
- South of the equator, the seasons switch around, and the moon is lit on the other side
- The scene is drawn on a small canvas (640 x 360) and scaled up with sharp pixels to fill any window size. On a phone held upright, it shows the middle, with a hint to rotate
- Display modes: the whole scene can be shown in cells of 1 to 8 pixels. **Pixel** is the scene as drawn (bigger cells give a coarser pixel mosaic), **Mosaic** turns it into small stone tiles with grout, like a church mosaic, and **Classic**, **Blocks**, **Dense**, **Dots** and **Braille** draw a character in each cell, picked by its brightness, in color, tinted, green or mono. The clock, the place name and the weather stay in the pixel font. The browser remembers the look
- The icon in the browser tab is a tiny pixel window on the world: it shows the season and day or night of the page, and changes with them

## Devlog

A progress log, from a clock on a video to the painted scene, with screenshots of each version: [devlog/README.md](devlog/README.md).

## Running it

1. Clone the repository:
   ```bash
   git clone https://github.com/alp-isik/cellverse.git
   ```
2. Install the tools (Node.js is needed):
   ```bash
   npm install
   ```
3. Start Cellverse. It opens in the browser with the panel:
   ```bash
   npm start
   ```
   `npm run dev` starts it without opening the browser. In VS Code, the task "Start Cellverse" does the same (Ctrl+Shift+B).

To run the tests, run `npm test` (Vitest, in jsdom). `npm run test:ui` clicks the panel in a real Chrome (Playwright and the dev server). GitHub runs them and the build on every push (`.github/workflows/test.yml`). To build the page for the web, run `npm run build`. The page is then in `dist/`. The workflow `.github/workflows/deploy-pages.yml` builds it and puts it on GitHub Pages on every push to `main`, after the tests pass.

The clock can be installed as an app, full screen: "Install" in the address bar of Chrome or Edge, or "Add to Home Screen" on a phone. As an app, it keeps the screen on.

The browser asks to use your location, one time. The answer is saved in the browser, so it does not ask again. The location is used to work out sunrise and sunset. Rounded to about 1 km, it goes to the free Open-Meteo API for the weather. Also rounded to about 1 km, it goes to the Open-Meteo historical weather API one time, for the seasons. It also goes to the free BigDataCloud API for the name of the place, until it gets one answer, and the name is saved in the browser. Rounded to about 100 m, it goes one time to the free Overpass API of OpenStreetMap (overpass-api.de, or the overpass.private.coffee mirror when that one fails), for the sea, lakes and rivers near the place. The answer is saved in the browser. It is not sent anywhere else. If you say no, the clock uses Oslo.

### Phones and tablets

The scene is wide. On a screen held upright, it shows the middle (the clock, the lake and the moon), with a small hint to rotate the screen for the full view. The close button hides the hint, and the browser remembers it.

### Panel

A panel under the clock has 2 tabs. **World** lets anyone try the seasons, the times of day, the tour and the weather. **Mode** picks the display mode. The clock and the scene both follow the panel's time. **Hide** (or the H key) hides it, and the browser remembers that. **Panel** at the bottom brings it back.

The World tab:

- **Season**: show any season, and the camera slides to it. The date moves to the 15th of the season's middle month at the place, so the sun times match. Only the seasons the place really has get a button.
- **Now**: one button between the seasons and the times of day. It goes back to the real date, time and season, at normal speed, with the tour off. It is lit while the page shows now.
- **Time**: jump to dawn, day, dusk or night (worked out from that day's sunrise and sunset), or drag the slider through the day. The current time of day is lit up. The slider has the sky's colors, so you can see when dawn and dusk start.
- **Day**: how fast the clock and the day and night run. Pause, the real time, 1 minute per second, 10 minutes per second, or 1 hour per second (a full day in 24 seconds). The whole world follows it: Pause freezes the people, the boats, the rain and the clouds, and a fast day makes them move faster, up to 16 times, so they stay visible. The tour moves at its own speed.
- **Tour**: the camera glides around the whole world on its own, slow (20 seconds per season) or fast (5 seconds per season). **Pause** stops the camera where it is, and **Off** slides back to the season. Also `?tour=slow`, `?tour=fast` or `?tour=paused` in the address. The tour and the day speed are separate, so the tour can run while the day stands still.
- **Edit**: point at a part of the scene to see its box, and drag it to a new place. Every tree, the far trees and pines, the bench, the cabin, its path, the island, the lighthouse, the palm and the deer can move. The mountains stay. It works while the camera stands on a season. A bar at the top shows the name and place of the picked part. **Duplicate** adds a copy of it (a copied tree or pine gets its own leaves or branches), and **Delete** removes a copy. The list next to **Add** has the kinds of parts in all seasons, and **Add** puts a new one in the middle. A part from another season, like a cherry tree in autumn, keeps its own colors. The browser saves the edits, so they stay after a reload. **Export** copies them as JSON, and **Reset** puts every part back and deletes all copies. Also `?edit` in the address.
- **Sky**: Real shows the real weather. Clear, Cloudy, Overcast, Fog, Rain, Snow and Storm are for testing. Also `?weather=rain` in the address.
- **Keys**: W opens the World tab and M the Mode tab. The arrow keys work in the open tab: in World, Left and Right move 1 hour; in Mode, Up and Down pick the display mode, and Left and Right make the cells smaller or bigger. Space pauses the day, 0 is Now, 1 to 4 pick a season, T starts or stops the tour, E turns the edit mode on or off, H hides the panel. On a focused button, Space and Enter press the button. With "reduce motion" on in the system settings, a new season shows at once, without the slide across the world.

The Mode tab:

- **Mode**: a tile for each display mode, with a sample of its cells: Pixel, Mosaic, Classic (` .:-=+*#%@`), Blocks (`░▒▓█`), Dense (70 characters), Dots (`·•●`) and Braille (1 to 8 dots). The edit mode always shows Pixel.
- **Cell**: 1, 2, 3, 4, 6 or 8 scene pixels per cell. Under the rows: the grid, the number of cells and the time a whole frame takes to draw. The cell size stays when the mode changes.
- **Color**: Color (each character in the color of its spot), Tinted (on a dark version of that color, the first choice, because plain Color leaves the dark parts too dark), Green and Mono. Only for the character modes.

### Testing in the address

- `?city=Tokyo` opens the clock on a city, so a link can show it. A search does not change the address, so a reload goes back to your own place.
- `?season=winter` shows a season: `spring`, `summer`, `autumn` or `winter`.
- `?hour=23` starts the clock at an hour of today, for example `6.5` for 06:30.
- `?weather=snow&temperature=-3` shows a test weather with a test temperature, also without the network.
- `?icons` shows all weather icons big, by day and by night.
- `?favicon` shows the icon of each season big, by day, by night and split, and at its real sizes.
- `?mode=classic&cell=4&color=tinted` shows a display mode: `pixel`, `mosaic`, `classic`, `blocks`, `dense`, `dots` or `braille`, a cell size of 1, 2, 3, 4, 6 or 8, and a color of `color`, `tinted`, `green` or `mono`.
- Use them together: `?season=winter&hour=23&weather=snow`.

With a test season, the sun follows a day in the middle of that season, so summer gets long days and winter gets short ones.

## Project structure

```
index.html            the page: the background canvas, the cells canvas, the clock and the panel
package.json          the npm scripts: start, dev, build, test, screenshots, compare, speed, gif, format,
                      format:check (Prettier, set in .prettierrc.json)
vite.config.mjs       the Vite settings, and the test settings
.vscode/              the VS Code tasks (Start Cellverse, Chrome at max detail) and the Live Server setting
.github/workflows/    test.yml runs the tests and the build on every push, deploy-pages.yml puts the
                      clock on GitHub Pages on every push to main
src/
  index.js            loads every file of the app
  styles.css          layout, canvas scaling, the clock and the panel
  core/
    test-values.js    reads and changes the values in the address (?season=, ?hour=, ?panel=, ?tour=,
                      ?edit, ?weather=, ?city=, ?icons, ?favicon, ?mode=, ?cell=, ?color=)
    time.js           the time the page shows, and the shown time zone of a searched city
    geocoding.js      finds a city by its name, and the name of a place by its coordinates
    checks.js         checks for values from the browser's storage and from the APIs
    retry-wait.js     how long to wait before a failed API request is sent again
  ui/
    clock.js          shows the page time as HH:MM:SS
    icon-picture.js   the 32 x 32 pixel picture of the icon: a window on the land of a season
    tab-icon.js       draws the tab icon again with the season and day or night of the page
    pixel-font.js     the pixel font for all the text on the page, drawn in code
    demo.js           the panel under the clock and its World tab: seasons, time of day, day speed,
                      tour, weather
    look-tab.js       the Mode tab of the panel: the display mode, the cell size and the color
    look.js           shows the scene in the picked display mode, as the last step of each frame
    look-settings.js  the look from the address and the browser's storage, and the steps of the mode and cell size keys
    edit.js           the edit mode: drag, copy and remove the parts of a scene
    rotate-hint.js    the hint to rotate a screen held upright
    city-search.js    the city search that opens under the place name, with a list of matches
    place-name.js     shows the name of the place above the clock
    wake-lock.js      keeps the screen on when the clock runs as an installed app
    weather-icon.js   the weather icon next to the temperature
    test-sheets.js    test pages with big icons: all weather icons (?icons) and the favicon (?favicon)
  cells/              the display modes, with no Cellverse code in it: cell-view.js (draws a
                      canvas again in cells), character-sets.js (the modes), cell-math.js (the grid
                      and the character of each cell), glyphs.js (a bitmap of each character) and
                      mosaic.js (the stone tiles)
  background/
    drawing/          shared drawing tools, one file per topic: canvas and cache, colors, math,
                      shapes, models (parts of a scene), landscape (mountains and lake), water-kinds
                      (the sea, lake or river of the place), far-fields (the
                      fields, hedges and farms), trees,
                      pines, grass, falling things, sizes (one scale for all parts) and the
                      walk path
    sky/              sun.js (location, sunrise and sunset, where the sun and moon are),
                      sky.js (sky colors, sun, stars, clouds and birds), moon.js (the moon phase)
                      and northern-lights.js
    seasons/          one scene for each season. winter/ also holds the cottage and its path
    life/             the people who walk (people.js) and the little animals (animals.js)
    places/           how each place looks: the city skyline (skyline.js), the building styles
                      of each place, the building pictures, the landmarks and the farms
                      (farms.js, farm-pictures.js)
    world/            layout.js (where the seasons and joins stand), season.js (the table of
                      the 4 seasons), joins.js (the strips between two seasons), camera.js
                      (the slide and the tour), boat.js (the sailboat) and ferry.js (the
                      Sydney ferry), climate.js (the seasons of the place), land.js (the
                      land facts of the place) and osm-water.js (the water near the exact
                      place, from OpenStreetMap)
    weather/          the real weather (weather.js), the wind, rain, snow, fog, thunder,
                      and cloud shadows
    main.js           draws the scene 30 times per second, 60 while the camera moves
                      (30 on a slow device)
tests/                the unit tests: the moon phase, the time zones, sunrise and sunset,
                      the polar night and the midnight sun, the seasons, settled snow, the
                      weather retry, the city search, the place name, the join details, the
                      scale of sizes, the hours when people walk, the display modes and the
                      look settings
tools/
  test-browser.js     starts Cellverse on Vite and Chrome, for the tools below
  screenshots/        takes screenshots with frozen time, to check that a change keeps the look
  speed/              times how long one frame takes to draw, in each season, and each display mode
  gif/                makes the GIF at the top of this README (needs Python with Pillow)
  icons/              makes the app icons from the icon picture: summer, 12:00, day and night
  landmarks/          draws the landmark pictures and writes them into places/landmarks.js
  farms/              draws the farm pictures and styles and writes them into places/farm-pictures.js
                      (needs Python with Pillow)
  land/               builds the land facts in public/land/ from public maps (needs Python)
  resize-chrome-max-detail.ps1  makes the page in the open Chrome window as big as the screen allows, sharp
public/               the app manifest, the icons and the land facts (land/), copied next to
                      the built page
media/                the GIF at the top of this README
devlog/               the progress log and its screenshots
PLAN.md               the checklist of what is done and what comes next
CLAUDE.md             the rules for the look, a short code map, and how to test
docs/code-notes.md    how each part of the code works
docs/places.md        the places and the landmark each one gets
```

## Credits

- Weather, climate and city search: [Open-Meteo](https://open-meteo.com/), under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). The climate uses ERA5 from the Copernicus Climate Change Service.
- Place names: [BigDataCloud](https://www.bigdatacloud.com/) free client-side reverse geocoding.
- Water near the place: © [OpenStreetMap](https://www.openstreetmap.org/copyright) contributors, under ODbL, through the Overpass API.
- Land facts, built by `tools/land/build-land.py`: [Natural Earth](https://www.naturalearthdata.com/) (public domain), [HydroLAKES](https://www.hydrosheds.org/products/hydrolakes) (Messager et al. 2016, under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/)) and [NOAA ETOPO 2022](https://www.ncei.noaa.gov/products/etopo-global-relief-model) (public domain).
- The page shows these credits behind the i button in the panel.
