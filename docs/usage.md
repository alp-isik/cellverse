# How to use Cellverse

The title, the menu, the keys and the test values in the address. How to start it: the [README](../README.md).

## Phones and tablets

The scene is wide. On a screen held upright, it shows the middle, with a small hint to rotate the screen for the full view. The close button hides the hint, and the browser remembers it. In the title, the place and the weather get a line each, and the menu takes the whole width. On a small globe the cities show only their dots.

## The title

The time, the place and the weather stand in the lower left corner. Point at the time (or tap it, or Tab to it) and the seconds show. Click the place to search a city: the box opens over the title. **Go to my location** in it goes back to your own place, and on a first visit it asks the browser for the location. At home it says "You are here".

## The menu

The round button in the lower right corner (or the H key) opens the menu. A click on the picture, Escape or H closes it, and after 15 seconds with no mouse, touch or key it closes by itself. Then its button and the mouse arrow fade out too, so the page works as a clock or a wallpaper: a move, a tap or a key brings them back. The menu stays while the mouse is over it or the keyboard focus is in it. An installed app starts with the button faded.

It has 4 tabs. **Globe** and **Scene** switch the view, and the lit one always shows the picked view. They share the time rows; the globe hides the rows that only change the scene (Season, Tour and Sky). **Mode** says how the picture looks. **Settings** holds the rest, and **About** at its bottom says who made it and where the data comes from. On top stand the date, the season, the time of day and the weather with the wind. The title and the picture both follow the time of the menu.

The round globe beside the menu button goes out to the globe, and on the globe back into the place.

### The Scene and Globe tabs

- **Season**: show any season. In a painted view the leaves turn and fall, and the snow comes pixel by pixel; between two drawn scenes the camera slides. The date moves to the 15th of the season's middle month at the place, so the sun times match. Only the seasons the place really has get a button. A season with more than one scene has a dot for each scene under it: click a dot, or the season again, for the next scene.
- **Now**: the first button of the Time row. It goes back to the real date, time and season, at normal speed, with the tour off. It is lit while the page shows now.
- **Time**: jump to dawn, day, dusk or night (worked out from that day's sunrise and sunset), or drag the sun or the moon along the line of the day. The line is a loop: drag past 23:59 and the time goes on at 00:00 of the next day, and back past 00:00 to the day before. A click on the line jumps to that hour of the same day. The current time of day is lit up. The line is yellow while the sun is up and dotted by night, with the times of sunrise and sunset under it.
- **Speed**: how fast the clock and the day and night run. Pause, the real time, 1 minute per second, 10 minutes per second, or 1 hour per second (a full day in 24 seconds). The whole world follows it: Pause freezes the people, the boats, the rain and the clouds, and a fast day makes them move faster, up to 16 times, so they stay visible. The tour moves at its own speed.
- **Tour**: goes through all seasons and scenes of the place on its own, slow (20 seconds per season) or fast (5 seconds per season). With a painted scene in it, it goes in steps: each season comes over the picture, and the camera stands still. A world of drawn scenes glides by. **Pause** stops the camera where it is, and **Off** goes back to the season. The tour and the day speed are separate, so the tour can run while the day stands still. The status line shows the season the camera shows. Opening the globe ends the tour.
- **Sky**: Real shows the real weather. Clear, Cloudy, Overcast, Fog, Rain, Snow, Storm and Hail are for testing. Only the weather that can happen at the place gets a button.

### The Globe view

- Click the **Globe** tab (or press G) for the whole Earth from space: the real land and sea, the line between day and night for the shown time, city lights on the night side, and a dot on the place. Drag the globe to turn it, or press Shift and an arrow key. After a drag it spins on and slows down (not with "reduce motion"). The globe turns with the shown time like the real Earth, 15 degrees an hour: the day and night line stays in place and the land moves. At the real speed it looks still, at 1 h/s one turn takes 24 seconds, Pause stops it, and the hour slider turns it back. A new place, Now or a time of day turns it back to the place, so its dot shows: a jump to the night would leave the place on the far side. An hour step, the slider and the day speed turn the Earth.
- **The way between the scene and the globe**: The Globe tab and G zoom out of the scene: the camera rises to the sky, the globe fades in and zooms out to the whole Earth. The Scene tab and G on the globe zoom into the place. A press while it runs turns it back. With "reduce motion" on, the view switches at once.
- **Cities on the globe**: about 30 big cities have a dot and a name. Click one (or Tab to it and press Enter): the globe zooms 16 times into it in 1.5 seconds, the scene fades in over the last part of the zoom, looking up at the sky, and the camera sinks down to the normal view in 1.5 seconds, like a city from the search. With "reduce motion" on, the scene shows at once. A drag that starts on a city turns the globe and does not open it.
- **Scenes of a city**: a city with more than one painting, like Oslo or London, has 2 arrows beside the menu button, with the scene of now ("1 / 9"). On a phone, a swipe over the picture does the same. The hour and the weather pick the first scene. Your choice stays until you go to another place or load the page again. The arrows fade out with the menu button.
- **First visit**: the place is the big city of your time zone when it has paintings of its own, else Oslo. A visitor with no saved place and nothing after `?` in the address opens on the globe, turned to the time zone of the computer. The browser does not ask for the location at load: "Go to my location" in the city search asks, and on the globe it then zooms into the place. Or search a city, or click one. A returning visitor (with a saved place) opens on the scene. A test value in the address, like `?hour=12`, always opens the scene.

### The Mode tab

- **Mode**: a tile for each display mode, with a sample of its cells: Pixel, Mosaic, ASCII (` .:-=+*#%@`), Dots (`·•●`) and Braille (1 to 8 dots).
- **Cell**: 1, 2 or 3 scene pixels per cell. Under the rows: the grid, the number of cells and the time a whole frame takes to draw. The cell size stays when the mode changes.

- **Quality**: how fine the painted scenes are. Fine is 1280 x 720 pixels, Pixel 640 x 360. Without a graphics card only Pixel is there.
- **Camera**: Still, or a slow drift from side to side in the painted scenes.

The browser remembers them all.

### The settings tab

- **Sound**: the wind, the water, the rain, the thunder and crickets of the painted scenes, and at the lake the boat that touches the jetty. It is off at every start.
- **Auto / 24 h / 12 h**: the time format of the title, the menu and the line of the day. Auto follows the country of your time zone: Europe/Oslo gives 15:45, °C and km/h, also in an en-US browser, and a US zone gives 3:45 PM, °F and mph. A time zone with no country, like UTC, falls back to the browser language. The units (°C or °F, km/h or mph) always follow Auto; 24 h and 12 h change only the time.
- **Keys**: turns the single-key shortcuts off and on.
- **About** (at the bottom): who made it and the data sources, in place of the settings. Press it again for the settings.

The browser remembers the time format and the keys.

## Keys

- G shows or hides the globe (from any tab), S opens the Scene tab, M the Mode tab, O the settings tab, I the settings tab with About open. S, M, O and I open a closed menu.
- The arrow keys work in the open tab: in Globe and Scene, Left and Right move 1 hour, also past midnight into the next day or the day before; in Scene, Up and Down step through the Sky row; in Mode, Up and Down pick the display mode, and Left and Right make the cells smaller or bigger. On the globe, Shift and an arrow key turn it 15 degrees that way, in every tab. On the hour slider, the arrow keys move 1 minute and Page Up and Page Down 1 hour, also past midnight. Home and End go to 00:00 and 23:59 of the same day.
- Space pauses the day, 0 is Now, H opens and closes the menu. In the scene, 1 to 4 pick a season and T starts or stops the tour; on the globe they do nothing.
- On a focused button, Space and Enter press the button.
- The **Keys** button in the settings tab turns these single-key shortcuts off and on, and the browser remembers it. They never work while you type in the city search.
- On the tabs, Left and Right move the focus to the other tab, Home and End to the first and last, and Enter or Space opens it.
- With "reduce motion" on in the system settings, nothing slides: a painted view fades softly to its new season, hour or weather, a drawn scene shows at once, a tour jumps from scene to scene, and a tour from the address starts paused. Rain, people and the time still move.

## Test values in the address

- `?city=Tokyo` opens the clock on a city, so a link can show it. A search does not change the address, so a reload goes back to your own place.
- `?season=winter` shows a season: `spring`, `summer`, `autumn` or `winter`. The date moves to a day in the middle of that season, like a season button, so summer gets long days and winter gets short ones.
- `?scene=...` shows a scene of the shown season, like the harbour in a big city with summer all year (`?scene=harbour`).
- `?hour=23` starts the clock at an hour of today, for example `6.5` for 06:30.
- `?weather=snow&temperature=-3` shows a test weather with a test temperature, also without the network. A number is a [code of the weather service](https://open-meteo.com/en/docs), with its own amount: `1` a few thin clouds, `51` light drizzle, `65` heavy rain, `82` a cloudburst, `71` light snow, `75` heavy snow, `99` heavy hail.
- `?clouds=80` covers 80% of the sky with low clouds. Only with `?weather=`.
- `?wind=39` gives a wind in km/h, also with a test weather. From about 30 on, sand flies in the desert. `?windfrom=270` lets it come from the west.
- `?tour=slow`, `?tour=fast` or `?tour=paused` starts the tour.
- `?climate=mild` (no winter), `tropical` (summer all year) `wet` (a short mild winter, like Istanbul) `wetdry` (a wet and a dry season, like Bamako) `drysummer` (green in winter and gold in summer, like Izmir) or `amazon` (a rainforest with a rainy and a drier time, like Manaus) gives a test climate, `desert` the climate of Cairo (a hot desert), `steppe` and `coldsteppe` the climates of Ankara and Ulaanbaatar, and `polar` the one of Utqiagvik. `?scene=desert` or `?scene=dryHills` shows the desert or the dry summer hills, for example `?climate=desert&land=flat&scene=desert` or `?climate=wet&land=hills&season=summer&scene=dryHills`.
- `?land=flat`, `hills`, `steep` or `river` gives test land: the mountains and the water of the place.
- `?life=all` shows also the people and animals that rest for now (`src/painted/resting.js`).
- `?waves=0.1` says how open the sea is, from 0 (a fjord) to 1 (an ocean). From 0.7 on, the big wave breaks at the beach.
- `?mode=ascii&cell=3` shows a display mode: `pixel`, `mosaic`, `ascii`, `dots` or `braille`, and a cell size of 1, 2 or 3.
- `?globe` opens the Globe view. Without `?globe`, only a first visit opens it (see [the Globe view](#the-globe-view)).
- `?menu=off` leaves the menu and its button out.
- `?painted=off` shows the drawn scenes in place of the painted ones. `?quality=pixel` and `?camera=drift` pick the quality and the camera. `?view=lake`, `fjord`, `forest`, `beach`, `harbour`, `valley`, `savanna`, `rice`, `hills`, `rainforest`, `desert`, `steppe`, `highland`, `tundra`, `thames`, `primrose`, `ekeberg`, `akerbrygge`, `bjorvika`, `karljohan`, `holmenkollen`, `damstredet`, `sognsvann`, `dyna` or `akerselva` shows that view at every place, and `?view=sky` the real sky of the place over a dark horizon.
- `?frame=off` leaves out the dark plants in the corners of the screen (the foreground frame).
- `?icons` shows all weather icons big, by day and by night. `?favicon` shows the icon of each season big, by day, by night and split, and at its real sizes.
- Use them together: `?season=winter&hour=23&weather=snow`.

The screenshot tool has a few more, like `?date=` and `?skyline`: see [tools/screenshots/README.md](../tools/screenshots/README.md).
