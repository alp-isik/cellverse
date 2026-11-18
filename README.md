# Digital Clock

A live digital clock over an animated pixel-art beach that follows the time of day. Built with plain HTML, CSS and JavaScript, with no libraries or build step.

## Features

- Shows the current time as `HH:MM:SS` and updates every second
- Animated pixel-art background: drifting clouds, a flying bird, a shimmering reflection on the sea, a moving tide and a swaying palm tree
- The beach follows the time of day, with its own colors for dawn (05-08), day (08-18), dusk (18-21) and night (21-05)
- The sun moves across the sky during the day. At night, a moon and blinking stars take its place
- The background is drawn on a small canvas and scaled up with sharp pixels to fill any window size
- Large monospace clock centred on the page

## Running it

1. Clone the repository:
   ```bash
   git clone https://github.com/alp-isik/digital-clock.git
   ```
2. Open `index.html` in your browser.

To see another time of day, add `?hour=` to the address. Example: `index.html?hour=23` shows the night.

## Project structure

| File | Purpose |
| --- | --- |
| `index.html` | Page markup: the beach canvas and the clock |
| `styles.css` | Layout, canvas scaling and clock styling |
| `script.js` | Reads the current time and refreshes the clock every second |
| `beach.js` | Draws the animated pixel-art beach on the canvas |
