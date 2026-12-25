# Plan

**Goal:** you open it, and you are somewhere else on Earth, right now. One place at a time, full screen, nothing in the way.

## Now

1. **The globe:** the real Earth, lit by the real sun.
   - The clean Earth and the city lights of NASA are our own files, so the globe stands at once, also offline.
   - The clouds of yesterday's NASA photo are a layer of their own, with a soft shadow. They load after the globe stands.
   - Day, a warm edge, night with city lights. The sun shines on the sea, not on land. A thin line of air.
2. **The plus:** over the globe the mouse becomes a fine plus that lies on the surface. Next to it: the place, its local time and its temperature. A click flies there and opens the nearest camera. On a phone: a tap.
3. **Names of places, without a mess:** far away only about ten big cities, as small quiet text with no dot. Closer: more names, the biggest first. Two names never touch: the smaller one waits. At the edge of the Earth they fade out. The mark of a camera shows only near the plus, or when you are close.
4. **The camera view:** the latest picture fills the screen, behind the big line "Meanwhile in Rovaniemi", the clock and the weather. How old the picture is, and who made it, always shows. No sound.
5. **It plays by itself:** a soft change to the next place, and one button that turns the globe to a random camera.
6. **Going online:** the address, and a check of every license.

## Next

- More open cameras, one country at a time. All of them on the globe, but the show plays only the good ones.
- Famous places and city views, where an open camera has them.
- Good right now: sunrise, fresh snow, northern lights.
- Rain on the globe.
- Your own saved places.
- The last 24 hours of a camera as a short film.

## Decisions

- **three.js** draws the globe (MIT). Why: the light, the textures, the camera and the hit test under the mouse are solved there, so our own code stays small.
- **No server.** The browser asks the open services itself. Why: nothing to pay, nothing to look after. When a source needs a secret key, this is decided again.
- **Only cameras that their owner publishes for reuse.** Never a list of found private cameras.
- **Few things on the screen:** no field of colored dots, no cards, no row of buttons.
- **Google Earth is out:** its satellite tiles are blocked for new accounts in the EEA, and nothing may be stored.
- **Tests and tools never ask a live service.** They use saved answers.
