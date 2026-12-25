# Plan

**Goal:** a calm window on the entire world, like a screensaver: clean camera views, a clock and the weather, and nothing in the way. You open it, and you are somewhere else on Earth, right now.

## Now

1. **More cameras, beyond Finland.** Today all 811 cameras stand on Finnish roads, so most places on the globe have none near. A new source is one file in `src/cameras/<source>/` and one line in `loadCameras`. Two things to solve first: a source whose pictures another page may not read (no CORS), and one without a small picture or without a time on its pictures.
2. **Going online:** the address, and a check of every license.

## Next

- Famous places and city views, where an open camera has them.
- Good right now: sunrise, fresh snow, northern lights.
- Rain on the globe.
- A sharper Earth from near. The map has 4,096 pixels around the world, so the closest view is soft.
- Your own saved places.
- The last 24 hours of a camera as a short film.

## Decisions

- **The clean Earth is our own file, only the clouds come live.** Why: the globe stands at once, also offline. From NASA's photo of yesterday the app takes only what is white, so the strips of the satellite never show.
- **The app draws only when something moves.** Why: a globe that stands still costs no battery.
- **Limits for the speed**, measured with saved answers on the built app. Why: a page that waits or stutters breaks the calm.
  - The globe stands in 0.3 seconds on a normal line, and in 2 seconds on a slow phone line (slow 4G, a processor 4 times slower).
  - After a click something of the camera shows in 0.2 seconds, and on slow 4G in 0.7. A picture that was loaded before shows in 0.2 seconds on every line.
  - 60 frames a second while the globe turns, with all dots and names. No frame at all while nothing moves.
- **What makes it fast:** a small Earth first, then the fine one, then the clouds. The small picture of a camera first, soft, and the full one in its place. The picture of a dot loads when the plus rests on it (one camera, never more), and the next camera of random and the tour waits ready. The flight hides the loading and never makes a ready picture wait.
- **A camera is plain data, the same for every source** (`src/cameras/cameras.js`): its place, its two pictures, its credit, and an optional crop. Why: the camera view needs no special case for a source.
- **Every picture fills the screen, also a small one.** The crop takes away only a loud bar or badge at the edge, a tenth of the picture at most, and the credit then says "cropped". A small, quiet logo or date stays. Nothing inside a picture is painted over. Why: it must stay real, and keep its detail.
- **A picture without a time is not shown.** Why: the age of a picture always shows, and the grey card that Fintraffic sends for a broken camera has no time.
- **Each camera has its own address** (`#rovaniemi-napapiiri`). Why: a link can be shared, and the buttons of the browser work as on any page. Turning and zooming add nothing to the history, and the whole tour is one step in it.
- **A click opens a camera within 100 km, else it says that none is near.** Why: a jump to another country would feel broken.
- **Random and the tour go only to the good cameras,** picked by eye (`good-views.js`), and in the dark only to those with light. Why: most road cameras show only a road.
- **The dots are mint** (`#70ebcd`). Rose looks like an alarm, violet gets lost in the night, white and yellow look like city lights.
- **The places of the whole world are in two files of our own,** from GeoNames: 4,107 big ones at the start, 61,065 small ones when someone comes close or searches. Why: a fast start, and no outside search service.
- **The search is one quiet button and the "/" key.** A town with a camera within 25 km opens it. Any other place shows its clock and its weather on the globe, and names the nearest camera as a second choice.
- **Drag, zoom and flights are our own small code** (`src/globe/hands.js`, `view.js`). Why: the zoom must keep the place under the mouse, and the ready-made controls of three.js turn around a point.
- **three.js** draws the globe (MIT). Why: the light, the textures, the camera and the hit test under the mouse are solved there, so our own code stays small.
- **No server.** The browser asks the open services itself. Why: nothing to pay, nothing to look after. When a source needs a secret key, this is decided again.
- **Only cameras that their owner publishes for reuse.** Never a list of found private cameras.
- **Nothing starts by itself:** no sound, no film, no jump to another place. The visitor starts everything, and stops it with the same button. Why: a page that starts something takes the control away.
- **Few things on the screen:** quiet dots that belong to the Earth, no cards, no small windows, no row of buttons.
- **Google Earth is out:** its satellite tiles are blocked for new accounts in the EEA, and nothing may be stored.
- **Tests and tools never ask a live service.** They use saved answers.
