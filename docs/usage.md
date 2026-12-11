# How to use Cellverse

The panel, the keys and the test values in the address. How to start it: the [README](../README.md).

## Phones and tablets

The scene is wide. On a screen held upright, it shows the middle (the clock, the lake and the moon), with a small hint to rotate the screen for the full view. The close button hides the hint, and the browser remembers it. On a small screen the page starts with the panel hidden: only the Panel button shows. With the panel open, the place name, the clock and the weather stand at the top, and the panel fills the room under them; a panel taller than that room scrolls. In the Globe view the place card (the same place name, search icon and house as in the scene) stands at the top in the middle, and on a small globe the cities show only their dots.

## Panel

A panel under the clock has 4 tabs. **Globe** and **Scene** switch the view, and the lit one always shows the picked view. They share the time rows; the globe hides the rows that only change the scene (the seasons, Tour and Sky), so Now stands first. **Mode** picks the display mode. At the right end, the **settings** tab (a gear) holds the settings, and **About** at its bottom says who made it and where the data comes from. The clock and the scene both follow the panel's time. **Hide** (or the H key) hides it, and the browser remembers that. **Panel** at the bottom brings it back. After 5 seconds with no mouse, touch or key, the panel fades out of sight, so the clock works as a widget or a wallpaper: a move, a tap or a key brings it back. It stays while the mouse is over it or the keyboard focus is in it. An installed app starts with it faded.

### The Scene and Globe tabs

- **Season**: show any season, and the camera slides to it. The date moves to the 15th of the season's middle month at the place, so the sun times match. Only the seasons the place really has get a button. A season with more than one scene has a dot for each scene under it: click a dot, or the season again, for the next scene.
- **Now**: one button between the seasons and the times of day. It goes back to the real date, time and season, at normal speed, with the tour off. It is lit while the page shows now.
- **Time**: jump to dawn, day, dusk or night (worked out from that day's sunrise and sunset), or drag the slider through the day. The slider is a loop: drag past 23:59 and the time goes on at 00:00 of the next day, and back past 00:00 to the day before. A click on the slider jumps to that hour of the same day. The current time of day is lit up. The slider has the sky's colors, so you can see when dawn and dusk start.
- The house after the place name shows on every place, in the scene and in the card. At home it is lit and says "You are here", and a click does nothing. On a searched city it says "Go to my location" and goes back home. On a first visit with nothing saved, a click asks the browser for the location.
- **Speed**: how fast the clock and the day and night run. Pause, the real time, 1 minute per second, 10 minutes per second, or 1 hour per second (a full day in 24 seconds). The whole world follows it: Pause freezes the people, the boats, the rain and the clouds, and a fast day makes them move faster, up to 16 times, so they stay visible. The tour moves at its own speed.
- **Tour**: the camera glides around the whole world on its own, slow (20 seconds per season) or fast (5 seconds per season). **Pause** stops the camera where it is, and **Off** slides back to the season. The tour and the day speed are separate, so the tour can run while the day stands still. The status line shows the season the camera shows. Opening the globe ends the tour.
- **Sky**: Real shows the real weather. Clear, Cloudy, Overcast, Fog, Rain, Snow, Storm and Hail are for testing. Only the weather that can happen at the place gets a button.

### The Globe view

- Click the **Globe** tab (or press G) for the whole Earth from space: the real land and sea, the line between day and night for the panel's time, city lights on the night side, and a dot on the place. The place name, the clock and the weather line move into the place card (the same row as the scene: the place name, the search icon and the house; every line centered) in the top right corner. Drag the globe to turn it, or press Shift and an arrow key. After a drag it spins on and slows down (not with "reduce motion"). The globe turns with the shown time like the real Earth, 15 degrees an hour: the day and night line stays in place and the land moves. At the real speed it looks still, at 1 h/s one turn takes 24 seconds, Pause stops it, and the hour slider turns it back. A new place, Now or a time of day turns it back to the place, so its dot shows: a jump to the night would leave the place on the far side. An hour step, the slider and the day speed turn the Earth.
- **The way between the scene and the globe**: The Globe tab and G zoom out of the scene: the camera rises to the sky, the globe fades in and zooms out to the whole Earth. The Scene tab and G on the globe zoom into the place. A press while it runs turns it back. With "reduce motion" on, the view switches at once.
- **Cities on the globe**: about 30 big cities have a dot and a name. Click one (or Tab to it and press Enter): the globe zooms 16 times into it in 1.5 seconds, the scene fades in over the last part of the zoom, looking up at the sky, and the camera sinks down to the normal view in 1.5 seconds, like a city from the search. With "reduce motion" on, the scene shows at once. A drag that starts on a city turns the globe and does not open it.
- **First visit**: a visitor with no saved place and nothing after `?` in the address opens on the globe, turned to the time zone of the computer. The browser does not ask for the location at load: the house button after the place name asks, and on the globe it then zooms into the place. Or search a city, or click one. A returning visitor (with a saved place) opens on the scene. A test value in the address, like `?hour=12`, always opens the scene.

### The Mode tab

- **Mode**: a tile for each display mode, with a sample of its cells: Pixel, Mosaic, ASCII (` .:-=+*#%@`), Dots (`·•●`) and Braille (1 to 8 dots).
- **Cell**: 1, 2 or 3 scene pixels per cell. Under the rows: the grid, the number of cells and the time a whole frame takes to draw. The cell size stays when the mode changes.

The browser remembers the mode and the cell size.

### The settings tab

- **Keys**: turns the single-key shortcuts off and on.
- **Auto / 24 h / 12 h**: the time format of the clock, the status line, the sun times and the hours under the slider. Auto follows the country of your time zone: Europe/Oslo gives 15:45, °C and km/h, also in an en-US browser, and a US zone gives 3:45 PM, °F and mph. A time zone with no country, like UTC, falls back to the browser language. The units (°C or °F, km/h or mph) always follow Auto; 24 h and 12 h change only the time.
- **About** (at the bottom): who made it and the data sources, in place of the settings. Press it again for the settings.

The browser remembers both.

## Keys

- G shows or hides the globe (from any tab), S opens the Scene tab, M the Mode tab, O the settings tab, I the settings tab with About open. S, M, O and I show a hidden panel.
- The arrow keys work in the open tab: in Globe and Scene, Left and Right move 1 hour, also past midnight into the next day or the day before; in Scene, Up and Down step through the Sky row; in Mode, Up and Down pick the display mode, and Left and Right make the cells smaller or bigger. On the globe, Shift and an arrow key turn it 15 degrees that way, in every tab. On the hour slider, the arrow keys move 1 minute and Page Up and Page Down 1 hour, also past midnight. Home and End go to 00:00 and 23:59 of the same day.
- Space pauses the day, 0 is Now, H hides the panel. In the scene, 1 to 4 pick a season and T starts or stops the tour; on the globe they do nothing.
- On a focused button, Space and Enter press the button.
- The **Keys** button in the settings tab turns these single-key shortcuts off and on, and the browser remembers it. They never work while you type in the city search.
- On the tabs, Left and Right move the focus to the other tab, Home and End to the first and last, and Enter or Space opens it.
- With "reduce motion" on in the system settings, the camera jumps and does not slide: a new season shows at once, a tour jumps from scene to scene, and a tour from the address starts paused. Rain, people and the clock still move.

## Test values in the address

- `?city=Tokyo` opens the clock on a city, so a link can show it. A search does not change the address, so a reload goes back to your own place.
- `?season=winter` shows a season: `spring`, `summer`, `autumn` or `winter`. The date moves to a day in the middle of that season, like a season button, so summer gets long days and winter gets short ones.
- `?scene=bay` shows a scene of the shown season, like the bay in a place with summer all year.
- `?hour=23` starts the clock at an hour of today, for example `6.5` for 06:30.
- `?weather=snow&temperature=-3` shows a test weather with a test temperature, also without the network.
- `?tour=slow`, `?tour=fast` or `?tour=paused` starts the tour.
- `?climate=mild` (no winter), `tropical` (summer all year) or `wet` (a short mild winter, like Istanbul) gives a test climate, and `desert` the climate of Cairo (a hot desert). `?scene=desert` or `?scene=dryHills` shows the desert or the dry summer hills, for example `?climate=desert&land=flat&scene=desert` or `?climate=wet&land=hills&season=summer&scene=dryHills`.
- `?land=flat`, `hills`, `steep` or `river` gives test land: the mountains and the water of the place.
- `?mode=ascii&cell=3` shows a display mode: `pixel`, `mosaic`, `ascii`, `dots` or `braille`, and a cell size of 1, 2 or 3.
- `?globe` opens the Globe view. Without `?globe`, only a first visit opens it (see [the Globe view](#the-globe-view)).
- `?panel=off` leaves the panel out.
- `?frame=off` leaves out the dark plants in the corners of the screen (the foreground frame).
- `?icons` shows all weather icons big, by day and by night. `?favicon` shows the icon of each season big, by day, by night and split, and at its real sizes.
- Use them together: `?season=winter&hour=23&weather=snow`.

The screenshot tool has a few more, like `?date=` and `?skyline`: see [tools/screenshots/README.md](../tools/screenshots/README.md).
