# Plan

**Goal:** a calm window on the entire world, like a screensaver: clean camera views, a clock and the weather, and nothing in the way. You open it, and you are somewhere else on Earth, right now.

## Now

**First, the second round on the globe page:**

- The Earth turns as the real one does, with its tilt, and the page says where the sun stands. Watched is the example.
- Nothing jumps between the globe, a place and a camera: the name, the facts, the search and the buttons keep one spot, on the left. The globe stands on the right.
- More cameras, on more continents.
- The time in UTC and where the sun stands, in one quiet line that has the same spot on every screen.
- "How this works", as on Watched: a short panel that says what the globe shows and where it all comes from.

1. **More cameras of the world.** Eleven stand outside of Finland. Africa and Asia have none, and South America has one. One camera is one entry in `src/cameras/world.js`. A source with many cameras gets its own folder, as Finland has.
2. **Going online:** the address. Before that, try it on a real phone, in Safari and in Firefox.

## Next

- Famous places and city views, where an open camera has them.
- Good right now: sunrise, fresh snow, northern lights.
- Rain on the globe.
- A sharper Earth from near. The map has 4,096 pixels around the world, so the closest view is soft.
- Your own saved places.
- The last 24 hours of a camera as a short film.

## Decisions

- **The clean Earth is our own file, only the clouds come live.** Why: the globe stands at once, also offline. From NASA's photo of yesterday the app takes only what is white, so the strips of the satellite never show.
- **The app names each source that asks for it.** Natural Earth is public domain and stands only in the README. Why: the line under the buttons must fit in two lines on a phone. The build writes the license of three.js to `licenses.md`.
- **A camera that failed is asked again each minute** while someone stays on it and the page is in view. Why: most of them are back soon, and more often would be a load for the source.
- **Without WebGL the page says why, and shows no buttons.** Why: every part stands on the globe.
- **The app draws only when something moves.** Why: a globe that stands still costs no battery.
- **Limits for the speed**, measured with saved answers on the built app. Why: a page that waits or stutters breaks the calm.
  - The globe stands in 0.3 seconds on a normal line, and in 2 seconds on a slow phone line (slow 4G, a processor 4 times slower).
  - After a click something of the camera shows in 0.2 seconds, and on slow 4G in 0.7. A picture that was loaded before shows in 0.2 seconds on every line. Five cameras have no small picture (Ny-Ålesund is 1.2 MB): on a slow line they take longer, and after 1.5 seconds a line says that the picture is on its way.
  - 60 frames a second while the globe turns, with all dots and names. No frame at all while nothing moves.
- **What makes it fast:** a small Earth first, then the fine one, then the clouds. The small picture of a camera first, soft, and the full one in its place. The picture of a dot loads when the mouse rests on it (one camera, never more), and the next camera of random and the tour waits ready. The flight hides the loading and never makes a ready picture wait.
- **A camera is plain data, the same for every source** (`src/cameras/cameras.js`): its place, its two pictures, its credit, and an optional crop. Why: the camera view needs no special case for a source.
- **Every picture fills the screen, also a small one.** The crop takes away only a loud bar or badge at the edge, a tenth of the picture at most, and the credit then says "cropped". A small, quiet logo or date stays. Nothing inside a picture is painted over. Why: it must stay real, and keep its detail.
- **The age of a picture always shows, and never a guess.** Fintraffic, USGS and ESO send the time. A picture of theirs without one is not shown, because the grey card for a broken camera has none. Five sources do not tell the time, or do not let the page read it (`isImageOnly`): there the line says when the picture was loaded, and "Time taken: unknown."
- **A source that lets a page show a picture but not read it (no CORS) shows as a plain image,** when its terms allow that. No server of our own fetches it in between. Why: that would go around the choice of the source.
- **The terms are read at the source before a camera comes in.** Left out:
  - Hong Kong Observatory: only for non-commercial use, with its long disclaimer on the page, and the user must cover the costs of the government in a dispute.
  - Crater Lake and Mount Rainier (US National Parks): the page with the terms only showed an error in December 2026. Read it again: https://www.nps.gov/aboutus/disclaimer.htm
  - Niu de l'Aliga (La Molina): not in the open data list of its railway any more, and its picture stands still.
- **Each camera has its own address** (`#rovaniemi-napapiiri`). Why: a link can be shared, and the buttons of the browser work as on any page. Turning and zooming add nothing to the history, and the whole tour is one step in it.
- **A click opens a camera within 100 km, else it says that none is near.** Why: a jump to another country would feel broken.
- **Random and the tour go only to the good cameras,** picked by eye (`good-views.js`), and in the dark only to those with light. A round takes at most 3 cameras of one source, and the next one comes from another source than the last. Why: most road cameras show only a road, and the tour should feel like the world, not like one country.
- **Two dots never touch, at any height, also with their light** (`GAP` in `camera-dots.js`, checked by a test). Each one lies flat on its real place and keeps its size on the screen. Where many cameras stand close, only some have a dot from far, the good ones first, and more come on the way in (`dot-gaps.js`). Why: dots that stack look like a blurry spot.
- **One place has one dot.** Of the 811 stations of Finland, those less than 1.5 km from each other are one place, and the best one stays (`build-stations.js`): 678.
- **A dot is the red of a recording light** (`--camera-dot` in `page.css`), a sharp core with a small soft light (`dot-style.js`). Why: it says camera, and nothing on the Earth has this color. Out: matte paint (it looks dead), a wide glow (it covers the land), pink (does not say camera), white and amber (city lights), green (land), blue (sea).
- **On the Earth the mouse is a plus that bends with the ground** (`plus.js`, approved: keep it as it is). Beside the Earth it is the normal arrow, and while someone drags the hand that holds. Always one of them, never two and never none. A second plus marks a place that someone searched.
- **The globe can be thrown.** It turns on and comes to rest in about two seconds, and a touch stops it.
- **The places of the whole world are in two files of our own,** from GeoNames: 4,107 big ones at the start, 61,065 small ones when someone comes close or searches. Why: a fast start, and no outside search service.
- **On a wide window the globe stands on the left, and the title, the search and the buttons on the right.** From nearer the Earth has the window for itself, and the search and the buttons go to their corners. Why: a first look says what this is and what one can do, and later nothing is in the way. The layout is in `aside.js` (the globe) and `home.js` (the words).
- **The search is an open line next to the globe, else one quiet button, and always the "/" key.** A town with a camera within 25 km opens it. Any other place shows its clock and its weather on the globe, and names the nearest camera as a second choice.
- **Drag, zoom and flights are our own small code** (`src/globe/hands.js`, `view.js`). Why: the zoom must keep the place under the mouse, and the ready-made controls of three.js turn around a point.
- **The sun and the moon stand where they really are, and look 3 times wider than they are.** Why: at the true half degree the moon has 15 pixels, and its face does not show. At 3 times it has 45, with its seas, and still looks like a moon far away. One number for both (`LARGER` in `space.js`), so they stay equally wide, as in the real sky.
- **The moon has the real phase, and always the same side to us.** Its place comes from a short formula (`moon.js`, right to 0.3 degrees, tested against JPL Horizons). The slow wobble of its face, up to 8 degrees, is left out. Its picture (225 KB) loads after the Earth, and only when the moon comes near the view.
- **The sun is a plain white disc with a fine glare.** Out: today's photo of the sun from NASA (SDO). Why: its server does not let a page read the picture (no CORS), and next to the Earth the sun is far too bright to show its spots.
- **three.js** draws the globe (MIT). Why: the light, the textures, the camera and the hit test under the mouse are solved there, so our own code stays small.
- **No server.** The browser asks the open services itself. Why: nothing to pay, nothing to look after. When a source needs a secret key, this is decided again.
- **Only cameras that their owner publishes for reuse.** Never a list of found private cameras.
- **Nothing starts by itself:** no sound, no film, no jump to another place. The visitor starts everything, and stops it with the same button. Why: a page that starts something takes the control away.
- **Few things on the screen:** quiet dots that belong to the Earth, no cards, no small windows, and never more than the search and two buttons.
- **Google Earth is out:** its satellite tiles are blocked for new accounts in the EEA, and nothing may be stored.
- **Tests and tools never ask a live service.** They use saved answers.
