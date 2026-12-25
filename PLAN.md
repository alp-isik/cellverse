# Plan

**Goal:** a calm window on the entire world, like a screensaver: clean camera views, a clock and the weather, and nothing in the way. You open it, and you are somewhere else on Earth, right now.

## Now

**First, the second round on the globe page:**

- Live video: the space station (`1NnJYU17ulc`). It has no fixed place, so it needs a dot that moves.
- The number of saved cameras, where the list opens.

1. **More cameras of the world.** 194 stand outside of Finland, 19 of them in Japan and most of them in North America. The mainland of Africa has none. A camera comes in only when a person would look at it for a minute: no field, no wall of leaves, no pole in the way, no road. Big cities have two. One camera is one entry in a file of `src/cameras/world/`. A source with many cameras gets its own folder, as Finland has.
2. **Going online:** the address. Before that, try it on a real phone, in Safari and in Firefox.

## Next

- Famous places and city views, where an open camera has them.
- Good right now: sunrise, fresh snow, northern lights.
- Rain on the globe.
- The last 24 hours of a camera as a short film.

## Decisions

- **The Earth is our own file, and only the clouds and the finest land come live.** Why: the globe stands at once, also offline. From NASA's photo of yesterday the app takes only what is white, so the strips of the satellite never show. On the way down the clouds go: from near that photo is too coarse.
- **From near the Earth is made of small parts in three levels of our own** (`public/globe/land`, 27 MB, made once by `tools/build-land.py`). They load for the place where a zoom or a flight will end, the middle first, and a coarser level lies under them (`sharp-ground.js`). Why: nobody should see a coarse Earth get sharp.
<<<<<<< HEAD
- **The finest land is Sentinel-2 cloudless of 2016 by EOX,** live, and only for a view that rests. Its colors are pulled to those of NASA. Why 2016: it is CC BY 4.0, and the newer years are not for commercial use. EOX promises no uptime, so without it our own land stays, with no error. Its credit shows as long as its land does, also on the quiet screen.
- **At night from near the land shows in the moonlight, and the glow of the towns falls evenly on the way down.** A large city glows warm and dim there, with its streets, rivers and bay as dark lines, and a small town keeps its bright light. Why: else all is black, or one yellow spot under the names.
=======
- **The finest land is Sentinel-2 cloudless of 2016 by EOX,** live, and only for a view that rests. Its colors are pulled to those of NASA. Why 2016: it is CC BY 4.0, and 2018 and later are not for commercial use. Checked on 2026-12-25 at cloudless.eox.at/license-non-commercial and /documentation/faq, which name the year. Their general page about the license names none, so do not go by that one. EOX promises no uptime, so without it our own land stays, with no error. Its credit shows as long as its land does, also on the quiet screen.
- **At night from near the land shows in the moonlight, and the glow of the towns falls evenly on the way down.** Why: else all is black, or one yellow spot under the names.
>>>>>>> origin/dots
- **Limits for the sharp Earth:** about 2 MB for one place on a phone, and no frame over 50 ms. A slow line gets half the pixels, and nothing ahead of time.
- **The app names each source that asks for it.** Natural Earth is public domain and stands only in the README. Why: the line on the screen must stay short. The build writes the license of three.js to `licenses.md`.
- **A camera that failed is asked again each minute** while someone stays on it and the page is in view. Why: most of them are back soon, and more often would be a load for the source.
- **Without WebGL the page says why, and shows no buttons.** Why: every part stands on the globe.
- **The app draws only when something moves,** and 30 times a second while the Earth only turns by itself. Why: a globe that stands still costs no battery, and so slow a turn looks the same with half the drawings.
- **Limits for the speed**, measured with saved answers on the built app. Why: a page that waits or stutters breaks the calm.
  - The globe stands in 0.3 seconds on a normal line, and in 2 seconds on a slow phone line (slow 4G, a processor 4 times slower).
  - After a click something of the camera shows in 0.2 seconds, and on slow 4G in 0.7. A picture that was loaded before shows in 0.2 seconds on every line. Most cameras outside of Finland and the volcanoes have no small picture (Ny-Ålesund is 1.2 MB): on a slow line they take longer, and after 1.5 seconds a line says that the picture is on its way.
  - 60 frames a second while the globe turns, with all dots and names. No frame at all while the globe waits.
- **What makes it fast:** a small Earth first, then the fine one, then the clouds. The small picture of a camera first, soft, and the full one in its place. The picture of a dot loads when the mouse rests on it (one camera, never more), and the next camera of random and the tour waits ready. The flight hides the loading and never makes a ready picture wait.
- **A camera is plain data, the same for every source** (`src/cameras/cameras.js`): its place, its two pictures, its credit, and an optional crop. Why: the camera view needs no special case for a source.
- **Every picture fills the screen, also a small one.** The crop takes away only a loud bar or badge at the edge, a tenth of the picture at most, and the credit then says "cropped". A small, quiet logo or date stays. Nothing inside a picture is painted over. Why: it must stay real, and keep its detail.
- **The age of a picture always shows, and never a guess.** Fintraffic, USGS, ESO and NOAA send the time. A picture of theirs without one is not shown, because the grey card for a broken camera has none. The other sources do not tell the time, or do not let the page read it (`isImageOnly`): there the line says when the picture was loaded, and "age unknown".
- **A source that lets a page show a picture but not read it (no CORS) shows as a plain image,** when its terms allow that. No server of our own fetches it in between. Why: that would go around the choice of the source.
- **A camera comes in only when its view is worth a minute:** mountains, sea, a lake, a harbor, a skyline, a village. Judged by a picture taken by day, and its picture must be of now. Out: views where a road, a lamp or a sign is the main thing. Why: 60 beautiful views are worth more than 500 roads, so of the 166 road stations of Iceland only 5 are in.
- **The pictures of Galicia show whole, never cropped.** Why: their license (CC BY-SA) asks who changes a picture to share it the same way.
- **A source with a new address for each picture** (Japan) has a page that names the newest one, and lets other pages read it. The app reads that page first (`isNamedInPage`). Why: no server of our own is needed, and the time of the picture is known.
- **The terms are read at the source before a camera comes in.** Left out:
  - Hong Kong Observatory: only for non-commercial use, with its long disclaimer on the page, and the user must cover the costs of the government in a dispute.
  - US National Parks: the cameras of partners (Yosemite Conservancy, Glacier Conservancy, Jordan Pond) are not public domain. The cameras of Parashant stand on webcam.io, which sends other pages away. The air quality cameras (Grand Canyon, Yosemite, Big Bend) gave empty files in December 2026.
  - Volcanoes of the USGS list that belong to ski areas or to the flight service (FAA).
  - HPWREN (mountains of southern California): a license is needed to show its current pictures in another app.
  - OVSICORI (volcanoes of Costa Rica): eight cameras, but no license found on its pages. Ask first.
  - ALMA: its panorama stands still since March 2020. Mauna Loa (NOAA): a mast in the middle of the picture.
  - New South Wales (roads): a logo and two bars on each picture, and a sign in place of a camera that is down.
  - Japan Coast Guard: four of its 79 cameras are in, from its new address. The others are smaller than 640 pixels, down, or show a wall, fog or homes (Ondo Strait). Its old address stands still since June 2024.
  - Beaches of Kyotango in Japan (CC BY 4.0): one new picture a day, with a new address that a page may not read.
  - The roads of Norway: open (NLOD), but the list of cameras needs an ordered access.
  - The roads of Estonia: the address changes with each picture.
  - Sonnblick (Austria) and SpotAzores: all rights reserved. Bretten (Germany, CC BY): a small picture of a square with people, and its tower camera stands still since August 2026.
  - Etna and Stromboli (INGV): open, but the address changes with each picture.
- **Each camera has its own address** (`#rovaniemi-napapiiri`). Why: a link can be shared, and the buttons of the browser work as on any page. Turning and zooming add nothing to the history, and the whole tour is one step in it.
- **A click opens a camera within 100 km, else it says that none is near.** Why: a jump to another country would feel broken.
- **Random and the tour go only to the good cameras,** picked by eye (`good-views.js`), and in the dark only to those with light. A round takes at most 3 cameras of one source, and the next one comes from another source than the last. Why: most road cameras show only a road, and the tour should feel like the world, not like one country.
- **Two dots never touch, at any height, also with their light** (`GAP` in `camera-dots.js`, checked by a test). Each one lies flat on its real place and keeps its size on the screen. Where many cameras stand close, only some have a dot from far, the good ones first, and more come on the way in (`dot-gaps.js`). The saved ones come before the good ones, so their dot with its thin ring shows from far too. The ring lies inside of the light of the dot. Why: dots that stack look like a blurry spot.
- **One place has one dot.** Of the 811 stations of Finland, those less than 1.5 km from each other are one place, and the best one stays (`build-stations.js`): 678.
- **The dots are sky blue, `#5ab4ff`: final (2026-12-25).** One value, `--camera-dot` in `page.css`, and a sharp core with a small soft light (`dot-style.js`). Its middle is lighter only in the night: on a white cloud it would look like a ring. Why: friendly, a window to look out of. No to red (it feels like spying), pink, mint, green, white and amber (they mix with the city lights or the land), matte paint and a strong glow.
- **On the Earth the mouse is a plus that bends with the ground** (`plus.js`, approved: keep it as it is). Beside the Earth it is the normal arrow, and while someone drags the hand that holds. Always one of them, never two and never none. A second plus marks a place that someone searched.
- **The globe can be thrown.** It turns on and comes to rest in about two seconds, and a touch stops it.
- **The places of the whole world are in two files of our own,** from GeoNames: 4,107 big ones at the start, 61,065 small ones when someone comes close or searches. Why: a fast start, and no outside search service.
- **Nothing jumps: one small block at the bottom left, the same on the globe, at a place and in a camera,** a mirror of the corner at the right. The row with the search and the round buttons, and under it the place in one strong line of 20 pixels, then one quiet line: `07:13, 14 °C mostly clear, taken 2 minutes ago`. Only the text changes, with a short fade. While someone types, the search lies over the whole row, and the buttons stay where they are. A phone has the same block in three lines. Why: the picture is what people look at, and the project must feel like one piece. No to the large "Meanwhile at ..." title: it took too much of the picture.
- **The temperature stands out in the quiet line:** in the color of the name, behind a small thermometer with its middle on the digits (`temperature.js`, the same everywhere). Its liquid has three heights: under 5, up to 20, and over 20 degrees. No color for warm or cold. Why: it is what people look for first, and the line stays calm.
- **Every time and date is ISO and has 24 hours, the same for every visitor** (`clock.js`): `2026-12-25 17:09:40 UTC`, `17:09`, `2026-12-24`, and units are metric. Why: scientific and European, never AM and PM or the format of the browser.
- **At the bottom right: the time in UTC with its seconds, the place with the sun overhead, and one short line with the sources.** The sun shows only on the globe. In a camera, in a film and at a place its line fades with the start of the flight, and UTC glides down onto the credit. On the screen itself stand only NASA, the weather (Open-Meteo asks for a link next to its data) and the source of a camera picture. The seconds change only text, the globe is not drawn for them.
- **The search is always an open line in the row at the bottom, and the "/" key.** What it finds grows upward, the best one nearest to the line. A town with a camera within 25 km opens it. Any other place shows its clock and its weather on the globe, and names the nearest camera as a second choice.
- **Drag, zoom and flights are our own small code** (`src/globe/hands.js`, `view.js`). Why: the zoom must keep the place under the mouse, and the ready-made controls of three.js turn around a point.
- **The sun and the moon stand where they really are, and look 3 times wider than they are.** Why: at the true half degree the moon has 15 pixels, and its face does not show. At 3 times it has 45, with its seas, and still looks like a moon far away. One number for both (`LARGER` in `space.js`), so they stay equally wide, as in the real sky.
- **The moon has the real phase, and always the same side to us.** Its place comes from a short formula (`moon.js`, right to 0.3 degrees, tested against JPL Horizons). The slow wobble of its face, up to 8 degrees, is left out. Its picture (225 KB) loads after the Earth, and only when the moon comes near the view.
- **The sun is a plain white disc with a fine glare.** Out: today's photo of the sun from NASA (SDO). Why: its server does not let a page read the picture (no CORS), and next to the Earth the sun is far too bright to show its spots.
- **three.js** draws the globe (MIT). Why: the light, the textures, the camera and the hit test under the mouse are solved there, so our own code stays small.
- **No server.** The browser asks the open services itself. Why: nothing to pay, nothing to look after. When a source needs a secret key, this is decided again.
- **Only cameras that their owner publishes for reuse.** Never a list of found private cameras.
- **The Earth turns by itself,** to the east, one turn in 10 minutes, as on Watched. It stops at once when someone drags, zooms, types, uses the keyboard or points at a dot, and goes on softly after 5 quiet seconds. Not from near, not at a place or in a camera, not in a hidden tab, not with reduced motion. Why: the Earth should feel alive, and a slow turn takes nothing away from the visitor. It changes the older "nothing starts by itself" for this one thing.
- **The first view has the sun 45 degrees to one side,** seen from 20 degrees north, on the side nearer to Europe. Why: the line between day and night always lies in view, and most cameras too.
- **At the top right, on the globe: the blue dot and the number of live cameras,** counted from the list itself. Also on the quiet screen. Why: it says what the dots are and how many, in one place.
- **Random and the tour are round buttons with only an icon,** as high as the search. Their name and key (R and T) come over them for a mouse and for the keyboard. While the tour plays, its button is lit in blue with a stop sign. Later buttons take the same form. Why: with words they were too big.
- **When nobody does anything, only the picture stays, like the screen of a game** (`rest-clock.js`, `quiet-screen.js`). After 10 seconds the buttons, the names, the sources and the mouse fade away. The place with its clock, UTC and the number of cameras stay, and in a camera the credit of the picture, because its license asks for that. UTC glides down to the last line, so it never hangs over an empty room. After a button it takes 15 seconds, in the tour 5. Any input brings all of it back at once on the same spot, and the first tap only does that. It never goes while someone searches, reads a panel, uses the keyboard, rests the mouse on a button, or waits for a picture. Only the button of the tour does not hold it: who starts the tour leaves the mouse there and leans back. Why: it is a screensaver, but it must never take a button away from someone who wants it.
- **"About" is one quiet link at the end of the last line at the bottom right,** and opens a window (`src/screen/about/`): "How it works" with all sources, and "The story". The list of the camera sources is made from the cameras themselves. In a film the link is away, because nothing may lie over the player. Why: the globe stays empty, and who wants to know finds everything in one place.
- **"Show the sun" and "Show the moon" stand in that window** (`sky-view.js`). They turn the globe so that the one asked for stands at the top right beside the Earth, on every size of window, and the Earth waits there until someone moves it. Why: the moon is in view in only 4% of the first looks.
- **Nothing else starts by itself:** no sound, no film, no jump to another place. The visitor starts everything, and stops it with the same button. Why: a page that starts something takes the control away.
- **Live video is a switch, and pictures are the default** (`src/films/`). With live video on, the dots, the search, random, the tour (2 minutes at each place) and the number at the top right know only the films. A film has the parts of a camera (`films.js`), so all of them take it as it is. An address of a film or of a camera sets the switch.
- **Nothing ever lies over the player of YouTube, also not the names of the buttons or what the search finds.** The film moves beside the search while someone searches. Why: the terms of YouTube, and a film with words on it is not calm. What YouTube shows itself stays: its title and buttons for the first seconds, and its logo.
- **Before the first film one sentence says that YouTube gets data,** and nothing loads from there before the yes. The player comes from youtube-nocookie.com and speaks with the app by messages (`player.js`), so no script of YouTube runs in the page.
- **A film with an error, or that does not start in 20 seconds, gets a short line,** and the tour goes on. A film that plays an older hour jumps to now.
- **Nova Scotia Webcams stays out:** its license needs a yes first.
- **Saved cameras live only in the browser of the visitor** (`src/saved/`): the addresses, the newest first, no account. The star stands next to the way back, because it belongs to this one camera, and the row stays the same everywhere. The list opens over the row, as what the search finds. Each row has a small picture (never cropped where the license asks for that: `isNeverCropped`), the time and the temperature there (one question to Open-Meteo for all rows), and a star that takes the camera out. Its row stays with "Undo" until the list closes, so nothing jumps. "Play these" shows with 2 or more, and that tour takes them in their order, also in the dark. A camera that is gone is left out, and its address stays in case it comes back. Why: people come back to the places they like.
- **Few things on the screen:** quiet dots that belong to the Earth, no cards, no small windows, and in the row never more than the search and four buttons.
- **Google Earth is out:** its satellite tiles are blocked for new accounts in the EEA, and nothing may be stored.
- **Tests and tools never ask a live service.** They use saved answers.
