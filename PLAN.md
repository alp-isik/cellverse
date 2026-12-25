# Plan

**Goal:** you open it, and you are somewhere else on Earth, right now. One place at a time, full screen, nothing in the way.

## Now

2. **The plus:** over the globe the mouse becomes a fine plus that lies on the surface. Next to it: the place, its local time and its temperature. A click flies there and opens the nearest camera. On a phone: a tap.
3. **Names of places, without a mess:** far away only about ten big cities, as small quiet text. Closer: more names, the biggest first. Two names never touch: the smaller one waits. At the edge of the Earth they fade out.
4. **A dot for each camera:** tiny and soft, in one color, lying flat on the Earth as part of it, and smaller when you are far away. The color must differ from the city lights and from the land: try three on the real globe. A dot near the plus grows a little. Never a picture, a card or a window that pops up from it.
5. **The camera view:** the latest picture fills the screen, behind the big line "Meanwhile in Rovaniemi", the clock and the weather. How old the picture is, and who made it, always shows. No sound.
6. **A slow tour, only when you start it:** a play button goes softly to the next place. One button turns the globe to a random camera.
7. **Going online:** the address, and a check of every license.

## Next

- More open cameras, one country at a time. All of them on the globe, but the show plays only the good ones.
- Famous places and city views, where an open camera has them.
- Good right now: sunrise, fresh snow, northern lights.
- Rain on the globe.
- Your own saved places.
- The last 24 hours of a camera as a short film.

## Decisions

- **The clean Earth is our own file, only the clouds come live.** Why: the globe stands at once, also offline. From NASA's photo of yesterday the app takes only what is white, so the strips of the satellite never show.
- **The app draws only when something moves.** Why: a globe that stands still costs no battery.
- **Drag, zoom and flights are our own small code** (`src/globe/hands.js`, `view.js`). Why: the zoom must keep the place under the mouse, and the ready-made controls of three.js turn around a point.
- **three.js** draws the globe (MIT). Why: the light, the textures, the camera and the hit test under the mouse are solved there, so our own code stays small.
- **No server.** The browser asks the open services itself. Why: nothing to pay, nothing to look after. When a source needs a secret key, this is decided again.
- **Only cameras that their owner publishes for reuse.** Never a list of found private cameras.
- **Nothing starts by itself:** no sound, no film, no jump to another place. The visitor starts everything, and stops it with the same button. Why: a page that starts something takes the control away.
- **Few things on the screen:** quiet dots that belong to the Earth, no cards, no small windows, no row of buttons.
- **Google Earth is out:** its satellite tiles are blocked for new accounts in the EEA, and nothing may be stored.
- **Tests and tools never ask a live service.** They use saved answers.
