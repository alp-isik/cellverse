# Decisions

What was decided for Meanwhile, and why. The open work stands in [the plan](../PLAN.md).

[What fits](#what-fits) · [The globe](#the-globe) · [The dots](#the-dots) · [A camera](#a-camera) · [Random and the tour](#random-and-the-tour) · [Which cameras come in](#which-cameras-come-in) · [Sources and licenses](#sources-and-licenses) · [Road cameras and plain live videos](#road-cameras-and-plain-live-videos) · [Live videos](#live-videos) · [Windy](#windy) · [Places and search](#places-and-search) · [Saved cameras](#saved-cameras) · [The words and buttons](#the-words-and-buttons) · [Speed](#speed) · [Privacy and servers](#privacy-and-servers) · [The daily check](#the-daily-check)

## What fits

- **Few things on the screen:** quiet dots that belong to the Earth, no cards, no small windows, and in the row never more than the search and two buttons, and in a camera the two arrows of the walk.
- **Nothing else starts by itself:** no sound, no film, no jump to another place. The visitor starts everything, and stops it with the same button. Why: a page that starts something takes the control away.
- **What belongs together stands in a frame, the same one everywhere:** the search, the buttons, the filter, the star, and under the name of a place its time, its weather and the age of the picture. A phone shows only the end of the age ("4 minutes ago"). Why: the eye finds each thing at once.
- **One place for each kind of thing.** Bottom left: go somewhere (the search, random, the tour). Top left, in a camera: the way back. Top right: what you see, and what is yours. Bottom right: the time, the sources and About. Why: with all buttons in one row nobody found "Saved".
- **Tests never ask a live service.** They use saved answers. Only the tools that load or check cameras ask the real ones.

## The globe

### The Earth

- **The Earth is our own file, and only the clouds and the finest land come live.** Why: the globe stands at once, also offline. From NASA's photo of yesterday the app takes only what is white, so the strips of the satellite never show. On the way down the clouds go: from near that photo is too coarse.
- **From near the Earth is made of small parts in three levels of our own** (`public/globe/land`, 27 MB, made once by `tools/build-land.py`). They load for the place where a zoom or a flight will end, the middle first, and a coarser level lies under them (`sharp-ground.js`). Why: nobody should see a coarse Earth get sharp.
- **The finest land is Sentinel-2 cloudless of 2016 by EOX,** live, and only for a view that rests. A small map of our own (`tools/build-tone.py`) gives it the tone of NASA in each place, by day and by night. That map loads only when someone comes near, and this land waits for it. Why: with one set of numbers for the world, each part had an edge.
- **The year is 2016, because that one is CC BY 4.0.** 2018 and later are not for commercial use. Checked on 2026-12-25 at cloudless.eox.at/license-non-commercial and /documentation/faq, which name the year. Their general page about the license names none, so do not go by that one.
- **Without EOX our own land stays, with no error,** because EOX promises no uptime.
- **Its credit shows as long as its land does, also on the quiet screen and before the clouds are there.** The rest of that line waits 3 seconds for the day of the clouds, and a later day follows with a short fade.
- **The open sea has its color from the map of NASA, also from very near** (`likeNasa` in `earth-shader.js`). The finest land shows there only what is not deep water: an island is not blue, and a reef or a bank has far more green than red. Why: EOX ends about 40 km from the coast in a thin line, and inside of it the sea has square patches and small clouds of many days. The color decides and not the distance to the coast, because small islands lie in deep water too.
- **At night from near the land shows in the moonlight, and the lights of a town lie along its streets.** The map of the lights (2 km for a pixel) says only how much light there is, and roofs and streets that are lighter than the land around them carry it (`streetsAt` in `earth-shader.js`). It has no edge, and falls to a third on the way down. Why: a filled glow looks like a pale cut-out on the map. It should look like a photo from the space station.

### How the land loads

- **A level of the land shows for the whole window at once.** It waits for its last part, at most 2 seconds, and then comes in one soft fade. When a service refuses a part, it waits until that part comes, and the level two steps coarser fills the window. Why: a window half sharp and half soft looks broken.
- **When EOX refuses 8 parts in a row it gets a rest,** from 5 seconds up to 5 minutes, and then one part asks if it works again (`service-rest.js`). A hidden tab asks it nothing. Our own land and the weather get the same rest.
- **The finest land comes as small ready-made pictures (WMTS), 24 parts at a time with four pictures each.** Why: EOX sends each answer at about 100 KB a second, so a large joined picture (WMS) takes 2 seconds and a window of them 5.6. The small ones come together in half a second. Both have the same colors and the same license. More at a time is not faster, and EOX asks to spread the questions out: it names no limit, and slows down or refuses sudden crowds.
- **A picture that EOX cuts off is asked again at once.** Among many answers one can stop after 15 KB, with status 200 and no error. Why: kept in memory, it was a soft hole in the land that never went away.
- **Limits for the sharp Earth:** about 2 MB for one place on a phone, and no frame over 50 ms. A slow line gets half the pixels, and nothing ahead of time.

### The sun and the moon

- **The sun and the moon stand where they really are, and look 3 times wider than they are.** Why: at the true half degree the moon has 15 pixels, and its face does not show. At 3 times it has 45, with its seas, and still looks like a moon far away. One number for both (`LARGER` in `space.js`), so they stay equally wide, as in the real sky.
- **The moon has the real phase, and always the same side to us.** Its place comes from a short formula (`moon.js`, right to 0.3 degrees, tested against JPL Horizons). The slow wobble of its face, up to 8 degrees, is left out. Its picture (225 KB) loads after the Earth, and only when the moon comes near the view.
- **The sun is a plain white disc with a fine glare.** Out: today's photo of the sun from NASA (SDO). Why: its server does not let a page read the picture (no CORS), and next to the Earth the sun is far too bright to show its spots.
- **"The sun" and "The moon" are two lines of the window "About"** (`sky-view.js`). They turn the globe so that the one asked for stands at the top right beside the Earth, on every size of window and also beside "About", and the Earth waits there until someone moves it. Why: the moon is in view in only 4% of the first looks.

### How it moves

- **The Earth turns by itself,** to the east, one turn in 10 minutes, as on Watched. Why: the Earth should feel alive, and a slow turn takes nothing away from the visitor.
- **It stops at once when someone drags, zooms, types, uses the keyboard or points at a dot,** and goes on softly after 5 quiet seconds. Not from near, not at a place or in a camera, not in a hidden tab, not with reduced motion.
- **The first view has the sun 45 degrees to one side,** seen from 20 degrees north, on the side nearer to Europe. Why: the line between day and night always lies in view, and most cameras too.
- **On the Earth the mouse is a plus that bends with the ground** (`plus.js`, final: it stays as it is). Beside the Earth it is the normal arrow, and while someone drags the hand that holds. On a dot it is the hand that points, because a press opens it. Always one of them, never two and never none. A second plus marks a place that someone searched.
- **The globe can be thrown.** It turns on and comes to rest in about two seconds, and a touch stops it.
- **The zoom of the wheel and the keys glides to its goal like a spring that never swings over** (`zoom-spring.js`): it starts in the first frame and rests after about half a second, and a few notches are one movement. A trackpad has a spring three times as stiff, so it stays under the fingers. A pinch on a phone follows the fingers at once, and glides on a little when they let go.
- **A flight changes the height by the same part in each moment** (`view.js`), and turns early on the way down. Why: it looks like one even zoom, and the goal goes straight to the middle of the window.
- **Drag, zoom and flights are our own small code** (`src/globe/hands.js`, `view.js`). Why: the zoom must keep the place under the mouse, and the ready-made controls of three.js turn around a point.

### What draws it

- **three.js** draws the globe (MIT). Why: the light, the textures, the camera and the hit test under the mouse are solved there, so our own code stays small.
- **Without WebGL the page says why, and shows no buttons.** Why: every part stands on the globe.
- **Google Earth is out:** its satellite tiles are blocked for new accounts in the EEA, and nothing may be stored.

## The dots

### Size and color

- **A dot is as large as the room around it, so almost none is hidden, and the cores of two dots never touch, at any height** (`dot-size.js`, checked by a test with all real cameras). Each one lies flat on its real place. Alone it has its full size from far as from near. Where many stand close, the more important ones stay large (the saved ones, then the good ones, the plain live videos, the roads, Windy), and the others get smaller, down to a point of 1.1 pixels. Why: dots that stack look like a blurry spot, but a globe with few dots feels empty. It replaces a fixed gap of 12 pixels.
- **Only a dot with less than about 4.4 pixels to a more important one is hidden,** because even the finest point would touch it. Compared side by side: from 6 pixels the Alps and Taiwan got thinner, and from 3.8 the dots of the Alps ran into one spot.
- **The size follows the height alone and the graphics card does that work,** so a dot grows softly, never blinks, and a zoom costs the same for any number of dots. The light and the ring go with the size.
- **A dot stands out on every ground:** a soft dark rim of 2.6 pixels lies around each core (`dot-style.js`), at least 3 to 1 between the two on city lights, snow and desert. On dark ground nobody sees it. The white point of a town gives way to a dot that lies on it. Why: the dot of Moscow drowned in the lights of the city. No second color and no hard line.
- **The dots are sky blue, `#5ab4ff`: final (2026-12-25).** One value, `--camera-dot` in `page.css`, and a sharp core with a soft dark rim and a small soft light (`dot-style.js`). Its middle is lighter only in the night: on a white cloud it would look like a ring. Why: friendly, a window to look out of. No to red (it feels like spying), pink, mint, green, white and amber (they mix with the city lights or the land), matte paint and a strong glow.

### Pressing a dot

- **The dot that a press would open stands out, and what stands out is always what opens** (`pointing.js`): one dot of all lists, at one size with a white ring, a hand as the mouse, and a frame with its name, what it shows and how many cameras share it (`place-label.js`), never outside of the window and never under the hand. Why: in a crowd nobody knew which dot a click would take. The dots beside it make room for the ring.
- **A finger shows the dot as it goes down and opens it as it goes up,** it reaches 24 pixels, and a drag or a second finger ends it. A key shows it for the middle. After the press the ring stays until the picture is there.
- **A click opens a camera within 100 km, else it says that none is near.** Why: a jump to another country would feel broken.

### Cameras on the same spot

- **One place has one dot, and the cameras that stand there share it** (`cameras-here.js`). Two of the best cameras of Finland or of the Alps stand 1.5 km or more from each other (checked by a test). Why: a second good view of the same harbor should not stay out only because its dot has no room.
- **A camera within 0.55 km of a more important one never has a dot of its own,** because the two would touch. It belongs to the nearest camera that has one. That comes from the places of the cameras of all lists that show, only for the dot or the camera that somebody looks at: no list is changed, and no frame waits. Each camera keeps its address, its name and its star. A saved one has the dot.
- **The label of the dot says "3 cameras here", or "3 live videos here".** A press opens the camera of the dot, and the walk goes to the others first.

## A camera

### Its picture

- **A camera is plain data, the same for every source** (`src/cameras/cameras.js`): its place, its two pictures, its credit, and an optional crop. Why: the camera view needs no special case for a source.
- **Every picture fills the window, but it grows 2.5 times at most** (`picture-frame.js`). One that would grow more shows whole and sharp in the middle, over the words, and the same picture lies behind it, soft and dark, over the whole window. Only its own size against the window counts, so one of 640 x 480 fills a laptop and shows whole on a large screen. Why: 320 x 180 over a whole window is a blur, and on plain black it looks lost.
- **The crop of a picture is small.** It takes away only a loud bar or badge at the edge, a tenth of the picture at most, and the credit then says "cropped". A small, quiet logo or date stays. Nothing inside a picture is painted over. Why: it must stay real, and keep its detail.
- **The age of a picture always shows, and never a guess.** Fintraffic, USGS, ESO and NOAA send the time. A picture of theirs without one is not shown, because the grey card for a broken camera has none. The other sources do not tell the time, or do not let the page read it (`isImageOnly`): there the line says when the picture was loaded, and "age unknown".
- **A camera without a picture never holds the globe:** as long as no picture covers it, a drag, the wheel or a click on another dot works, and leaves that camera (`leaveForGlobe`). Why: the globe shows there, so people take it in the hand, and it must move.
- **A camera or a weather that failed is asked again each minute** while someone stays on it and the page is in view, and at once when the browser is online again (`next-ask.js`). The last picture stays with its age. The last weather stays for an hour, then it goes: it has no age on the screen, and may not be true any more. Why: most of them are back soon, and more often would be a load for the source.

### A source with its own rules

- **A picture whose source wants it whole shows whole** (`isWhole`, foto-webcam.eu): as large as it can be over the words, on the dark of space, also on a phone, with no shade on it: the buttons that lie on it bring a darker ground of their own (`--button-on-bright`). Why this and the next three: these are the terms of the source.
- **A click on a picture of foto-webcam.eu opens the page of the camera** (`page`, `picture-link.js`), also from the quiet screen, and the source in the credit goes there too.
- **A picture of foto-webcam.eu is never wider than their 720 pixels,** and asked again only when a new picture is due (`rhythm.js`: every 10 minutes by day, 30 in the dark).
- **The list of saved cameras shows no picture of foto-webcam.eu,** because a click there goes to the app.
- **The pictures of Galicia, Vigo and Catalonia show whole, never cropped,** in the window and in the saved list (`isWhole`). Why: the license of Galicia (CC BY-SA) asks who changes a picture to share it the same way, and the other two forbid a change. The other rules of foto-webcam.eu are not theirs: each one has a field of its own (`page`, `everyMinutes`).
- **A source that lets a page show a picture but not read it (no CORS) shows as a plain image,** when its terms allow that. No server of our own fetches it in between. Why: that would go around the choice of the source.
- **A source with a new address for each picture** (Japan) has a page that names the newest one, and lets other pages read it. The app reads that page first (`isNamedInPage`). Why: no server of our own is needed, and the time of the picture is known.

### Open video

- **A camera may have an open video (`video`, HLS), and it plays in place of the picture** (`open-video.js`): without sound or buttons. The soft picture shows until the video moves, and the sharp one takes its place when nothing moves for 8 seconds, in a browser that plays no HLS (Firefox), and with reduced motion. Why: a road is worth more when the cars move, and it needs no package.
- **Nothing loads while the tab is hidden or the camera is closed.** A later load gets a new address, because Chrome fails on the list it kept.

### Opening and closing

- **A camera opens out of its dot, and goes back into it** (`opening.js`): the globe dives to the dot, and the picture grows out of it in a round hole with a soft edge, 0.5 seconds, while the globe still moves. Back does the reverse in 0.46 seconds. Why: it should feel like going down to that place.
- **From one camera to another the first picture goes into its dot,** the globe goes up, over and down, and the next one opens, 1.5 seconds in all. A second click or a key makes it 4 times faster. With less motion, and at the start with a link, the picture only fades. A film comes after the flight, and nothing of this lies near its player.
- **Only `transform` and `opacity` change,** and a hole that nobody sees comes once after the start, because the first soft edge holds the graphics card for a moment.

### Its address

- **Each camera has its own address** (`#rovaniemi-napapiiri`). Why: a link can be shared, and the buttons of the browser work as on any page.
- **A link whose list takes more than 0.4 seconds shows the globe at once** with "The camera is on its way.", and a search or Escape in that time stays where it leads.
- **Turning and zooming add nothing to the history,** and the whole tour is one step in it.
- **"About", the saved list, the results of the search and the open filter are one step each while they are open (`window-step.js`),** so Back closes them, the last one first. Why: on a phone people close things with Back, and it must not leave the page. The step is gone when they close in another way, more text in the search adds none, and a camera that opens from there takes it.

### The walk to the next camera

- **Inside a camera two arrows walk through the cameras around it, and the globe never shows between them** (`walk.js`, `walk-buttons.js`). Right (key Right or N) goes to the nearest camera that this walk has not shown yet, Left goes back along the same trail, and Right then forward again.
- **"Nearest" counts from the camera where the walk started.** Why: so it fills the town first and slowly goes wider, and two cameras never send people back and forth. Cameras on the same spot come first by themselves.
- **A camera that opens in any other way (the globe, search, random, the tour, a saved one, a link) starts a new walk.**
- **The whole walk is one step in the history,** so Back leaves it with one press. A list that comes late changes only what lies after the end of the trail. The chosen kind stays, and what does not work today is not in it.
- **The first live video asks its question.** After a no every walk has only pictures ([the question about YouTube](#live-videos)).
- **The picture before stays until the next one fades in over it,** at most 1.5 seconds, then the dark of space. A camera that does not answer says so, and the next press goes on.
- **The next picture loads on hover and focus,** and for who walks already one ahead, never for who saves data.
- **The arrows say the place and how far it is from the camera on the screen, on hover and focus.** A phone shows only the arrows. One that leads nowhere is dimmed and keeps its place, so nothing moves and the keyboard stays on it.
- **The arrows stand after the button of the tour.** On a phone they stand at the right of the name, and in a film at the end of the words in the strip, never on the player.

## Random and the tour

- **Random and the tour go mostly to places where something happens** (`happenings.js`, `round.js`): two stops with animals, trains, ships, planes, waves, volcanoes or people, then one pretty view (`isGood`). All are picked by eye, and in the dark only those that show something then. Why: only views got boring, and the most interesting live videos were never seen.
- **Never the same kind or the same source twice in a row,** and at most 3 of a source in a round. A source counts by its name, so a channel with many videos is one.
- **Left out of random and the tour:** what lives only in one season (ski slopes, nests), loud frames, people close by.
- **Before the plain live videos are here, or without a yes to YouTube, the others go on alone.** Then there are more views, because few pictures show something that happens.
- **Random and the tour pass by a picture that shows nothing:** fog, snow on the lens, a dead camera, a black night (`next-camera.js`, `empty-picture.js`). Judged is the picture that loads ahead anyway, at 128 x 72 pixels, by its edges and in the dark also by its lamps, never by its mean light. Why: a snowy mountain is as white as fog, and a town at night as dark as a dead camera. In doubt a picture stays in.
- **After 5 empty ones in a row the next one shows as it is,** so no source after source is asked. By hand, by link and from the saved list a camera always shows.
- **A source that a page may not read (`isImageOnly`) cannot be judged,** and stays in, unless it says itself that the camera is down (`isDown`).
- **Random and the tour are round buttons with only an icon,** as high as the search. Their name and key (R and T) come over them for a mouse and for the keyboard. While the tour plays, its button is lit in blue with a stop sign. Why: with words they were too big.

## Which cameras come in

- **Every live view of a place outside comes in, and animals inside too,** when its place is known and its owner allows it. Out: no real camera (a loop, a map, a clock, news), people inside, homes, children, pools, people close enough to know them, and a picture that is dead or black. Why: people want to see what goes on everywhere, and a strict choice left the globe empty.
- **The best views (`isGood`)** are a choice by eye: mountains, sea, a lake, a harbor, a skyline, a village, with no road, lamp or sign as the main thing. They have the larger dots, and random and the tour show them between the places where something happens.
- **Only cameras that their owner publishes for reuse.** Never a list of found private cameras.
- **Of the road cameras of Finland only the views worth a minute are in,** 23 out of 2,251, each picked by eye from pictures taken by day (`tools/finland-views.txt`): lakes, the sea, islands, fells, a town. They come from all of the country, the best one of each area, and random and the tour go to all of them. Why: the others show a plain road. In the file each one has its own address, so an old link stays right. A link to a place that is gone opens the globe with a short line, and a saved one waits in the list without a row.
- **The cameras of foto-webcam.eu come in only after a look by day.** Out: its partner sites, because they have terms of their own, and its archive, because its robots.txt closes it.
- **For a look back by day foto-webcam.eu has a film:** the small film of the last 24 hours of each camera (`/webcam/<name>/tagesfilm.mp4`, the time of each frame in `/webcam/tagesfilme.json`).
- **All cameras of foto-webcam.eu were looked at on 2026-12-25.** The ones in clouds, with the highest peaks, wait for a clear day ([the list](../PLAN.md#cameras-to-look-at-again)). The others stay out: a ski lift, a slope with people, a car park, a hotel, a building site or a road in front, or a view that the app has from nearby.

## Sources and licenses

[All sources with their licenses](sources.md).

- **The terms are read at the source before a camera comes in.** What stays out has its own list below.
- **The app names each source that asks for it.** Natural Earth is public domain and stands only in [the sources](sources.md) and in "About". Why: the line on the screen must stay short. The build writes the license of three.js to `licenses.md`.

### What stays out

- **Hong Kong Observatory:** only for non-commercial use, with its long disclaimer on the page, and the user must cover the costs of the government in a dispute.
- **US National Parks:** the cameras of partners (Yosemite Conservancy, Glacier Conservancy, Jordan Pond) are not public domain. The cameras of Parashant stand on webcam.io, which sends other pages away. The air quality cameras (Grand Canyon, Yosemite, Big Bend) gave empty files in December 2026.
- **Volcanoes of the USGS list** that belong to ski areas or to the flight service (FAA).
- **HPWREN (mountains of southern California):** a license is needed to show its current pictures in another app.
- **OVSICORI (volcanoes of Costa Rica):** eight cameras, but no license found on its pages. Ask first.
- **ALMA:** its panorama stands still since March 2020.
- **Mauna Loa (NOAA):** a mast in the middle of the picture.
- **Japan Coast Guard:** four of its 79 cameras are in, from its new address. The others are smaller than 640 pixels, down, or show a wall, fog or homes (Ondo Strait). Its old address stands still since June 2024.
- **Beaches of Kyotango in Japan (CC BY 4.0):** one new picture a day, with a new address that a page may not read.
- **The roads of Estonia:** the address changes with each picture.
- **Sonnblick (Austria) and SpotAzores:** all rights reserved.
- **Bretten (Germany, CC BY):** a small picture of a square with people, and its tower camera stands still since August 2026.
- **Etna and Stromboli (INGV):** open, but the address changes with each picture.
- **Nova Scotia Webcams:** its license needs a yes first.
- **A film whose owner forbids other sites to show it,** also when YouTube allows the embed: explore.org, SHOWME Caribbean, Africam (also the cameras of its partner ZimParks), PixCams, Webcams de México and Taipei Travel ask for a written yes first.

## Road cameras and plain live videos

### On the globe

- **The globe is full: plain live videos and road cameras show from far too** (`src/films/more-films.json`, `src/cameras/roads/`). Why: a globe with few dots feels empty, and someone who looks for their own town wants to see how it looks there, also when that is a plain road.
- **The roads and the plain live videos have smaller, quieter dots, the roads the smallest, and give way to every dot before them.**
- **All lists load by themselves after the globe stands,** one after the other, when the browser has nothing else to do (`loadAll` in `src/cameras/camera-lists.js`), and their dots come 300 at a time (`dot-parts.js`): all at once took more than one frame of 50 ms on a weak laptop.
- **Each dot looks for its room only among the dots around it,** and among all only when it stands alone (`dot-gaps.js`), so 50,000 dots come as softly as 20,000.
- **Who saves data (`navigator.connection.saveData`) gets a list only from near,** by a search, or for a link or a saved one.
- **A town opens the best camera or live video within 25 km,** else the nearest plain live video, else the nearest road camera. When a live video stands there and the visitor stays with pictures, the nearest camera with a picture opens.
- **The roads are not in random and the tour, and of the plain live videos only those in `happenings.js`,** where something happens.
- **The search finds the live videos by name, but not the roads:** these are too many for its few lines, and a town leads to them.
- **The numbers of the filter and of "About" count all of them.** They stand in `src/cameras/counts.json` (`tools/count-lists.js` makes it, a test compares it with the lists), so they are right before the lists are here, and never jump.

### The lists

- **A plain live video comes in by the [same rule](#which-cameras-come-in).** Logos, sponsor bars, roads, trains and squares are fine. At most 6 on one spot, and each one stays at its real place: they share a dot ([how](#cameras-on-the-same-spot)). In the app the dots come in parts, so now and then one more shares it. Its address holds the id of YouTube (`#live-<id>`).
- **Each country, or a part of one, is one list of short rows.** It loads at once, before its turn, when the window shows a part of its box (`box` in `roads.js`) from near, when someone searches a town in it, or for a link or a saved one.
- **The address holds the number of the source** (`#road-norway-0329002-1`), so it stays when the list is made again.
- **Nobody waits for a slow list:** a search shows its place without a camera after 3 seconds, or ends when the visitor moves the globe, and a list that did not come is asked again a minute later.
- **Cameras of a list within 0.55 km of each other share a dot, 6 at most (`MOST_ON_A_SPOT` in `tools/road-rows.js`), the best ones first.** Why: a dot of more plain roads is long to go through. Each one stays at its real place, and the same picture or live video is never there twice.
- **The file holds the cameras with a dot of their own first,** and the app gives the dots in that order (`dot-parts.js`).
- **Ontario and Toronto, and Spain and Málaga, hold some of the same cameras under other numbers,** so there a camera within 0.55 km of the other list stays out.
- **A camera that is in a list stays in it when the list is made again,** so no address gets lost.
- **What stays out of the road lists:** cameras that are down, black or older than a day, tunnels (Taiwan), rest areas and ramps (Iowa), partner cameras (British Columbia), and more than 6 on one spot.

### One source at a time

- **A camera of Norway that is down sends a notice as its picture,** so the app asks the open list about this one camera (1 KB) and shows its own line (`downSign`). When the list does not answer, the picture shows as it is.
- **British Columbia sends a black picture for a camera that is down,** so its pictures are looked at (`isBlackWhenDown`): only black counts, a dark night with one lamp or fog shows.
- **Austin sends a small card for one that is down** (`cardWidth`).
- **British Columbia does not send the time of a picture as other sources do,** but its `expires` header holds it. So an old picture says its age.
- **The southeast of British Columbia has the time of Alberta.** The line between the two is a rule in `roads.js`, checked against the towns.

## Live videos

### The filter

- **All is the default, and "Cameras" and "Live videos" are filters** (`src/films/`). The dots, the search, random and the tour know only the chosen kind. Why: nobody should have to know first that there are two kinds.
- **The tour stays 2 minutes at a film and 14 seconds at a picture.**
- **Random and the tour pass by the films until the visitor said yes to YouTube.** A film has the parts of a camera (`films.js`), so all of them take it as it is. An address outside of the chosen kind changes the filter.

### The player of YouTube

- **Nothing ever lies over the player of YouTube, also not the names of the buttons or what the search finds.** Why: the terms of YouTube, and a film with words on it is not calm.
- **The film goes from edge to edge,** as large as 16:9 allows, and all of ours stands in one line in a strip under it (`films.css`): 56 px on a large window, 48 on a phone on its side, and never cropped. What the window has left under the film goes to the strip, and what it has left at the sides stays dark.
- **On a phone upright the film is at the top with its words right under it,** and the row stays at the lower edge for the thumb. The strip keeps its size on the quiet screen, so nothing jumps. The film moves beside the results while someone searches. The frame is never smaller than 200 pixels each way. The name of a button shows in place of the name of the place.
- **What YouTube shows itself stays:** its title, its buttons and its logo for the first 4 seconds, and again for 3 to 4 seconds after each move of the mouse over it. Their rules allow no way to hide the title, the channel or the logo, to stop the clicks on the player, or to play the raw stream (checked on 2026-12-25 at developers.google.com/youtube, "Required Minimum Functionality" and "Developer Policies"). So there is no pause button of ours either: a pause brings the title back.
- **A film is as sharp as the player gives it** (`--sharp` in `films.css`). YouTube has no setting for the quality: its player picks it by its own size and the speed of the line. On a large window with plain pixels the player is laid out 1.4 times larger and shown smaller, so it picks 1080p in place of 720p at 1440 x 900, and 1440p at 1920 x 1080 (measured). A slow line still gets less. Not more than 1.4: the title and the links of the player must stay easy to read. Phones and fine screens stay as they are.
- **A film with an error, or that does not start in 20 seconds, gets a short line,** and the tour goes on.
- **A film that plays an older hour jumps to now.**
- **A film that sends only a still card ("We'll be back shortly") counts as playing:** the player says nothing about what its picture shows.

### The question before the first film

- **Before the first film one sentence says that YouTube gets data,** and nothing loads from there before the yes.
- **A no leads back to the camera that was open,** and it counts until the page closes or a yes comes: then a search of a town opens the nearest camera with a picture or offers the way to one, and random, the tour and the walk go on without live videos.
- **The question comes again only for who clearly asks for a live video:** its dot, its name in the search, a link, a saved one, "Play these" with nothing else in it, or one of them under the filter "Live videos", which after a no opens without the question. Back is no answer. Why: a no for only one walk brought the same question back at the next search and the next stop. The no is not kept in the browser, because the next visit may want it. The keyboard starts on the no, so a key that is still down never says yes.
- **The player comes from youtube-nocookie.com and speaks with the app by messages (`player.js`),** so no script of YouTube runs in the page.

## Windy

- **From near more dots come in from Windy** (67,000 webcams, `src/windy/`). Why: no open list has so many, and its owners gave them to Windy for this. Its terms set the rules here.
- **No list of the webcams of Windy.** The app asks only about the part of the globe in the window, when the view rests: at most 8 boxes of a fixed grid, small ones from near, and none of them twice in 5 minutes. Farther away than the distance 3 none show: there the Earth turns by itself, and each turn would be new questions.
- **Their dots come after all lists of ours, look like the road cameras and give way to every other dot.** Each rest adds the new ones, so no dot that shows moves. A list of ours that comes later (who saves data, or a second try) takes its room, and only the dots of Windy around it change.
- **A press opens Windy's own player with the last 24 hours,** in the place of a film, with no question before it.
- **The webcams of Windy are not live,** so they show under "All" and "Cameras" and not under "Live videos". Not in random, the tour or the numbers of the filter, because nobody picked them. A searched town opens one only when nothing of ours is within 25 km.
- **"Webcams provided by windy.com" with its two links shows as long as their dots or the player show,** in the color of normal text, also on the quiet screen. On the globe it stands in the line of the sun, and on a phone it takes the place of UTC.
- **Of a saved webcam the browser keeps the number, the name and the place,** and asks Windy again. No picture of theirs in this repo.
- **`windy/worker.js` adds the key:** a Cloudflare Worker with two addresses, only for our pages. Why there: 100,000 questions a day for free. The dev server runs the same file. It keeps no log, because a log would hold the addresses of visitors.

## Places and search

- **The search is always an open line in the row at the bottom, and the "/" key.** What it finds grows upward, the best one nearest to the line.
- **A town with a camera within 25 km opens it.** Any other place shows its clock and its weather on the globe, and names the nearest camera as a second choice.
- **Without a network the line of a place, and the one of a camera, says so until the network is back (`words.js`).**
- **The places of the whole world are in two files of our own,** from GeoNames: 4,107 big ones at the start, 61,065 small ones when someone comes close or searches. Why: a fast start, and no outside search service.
- **A third file, `more-names.json`, loads only with the first search.** It has the second names of places with 50,000 people and of capitals ("Cologne", "Bombay"): English and the main languages of the country, in Latin letters. The line shows the name of our list. It also has the state of places that share their name in one country ("Paris, Texas, United States"). The numbers in it count the places of the two other files, so `build-places.js` makes all three together.

## Saved cameras

- **Saved cameras live only in the browser of the visitor** (`src/saved/`): the addresses, the newest first, no account. Why: people come back to the places they like. The list hangs under the star at the top right of the globe.
- **Each row has a small picture** (never cropped where the license asks for that: `isWhole`), the time and the temperature there (one question to Open-Meteo for all rows), and a star that takes the camera out. Its row stays with "Undo" until the list closes, so nothing jumps.
- **"Play these" shows with 2 or more,** and that tour takes them in their order, also in the dark. It passes by the live videos until the visitor said yes to YouTube. Only when fewer than two may play without them, the press on "Play these" asks, and so does "Play tour" while only live videos show. Why: a question in the middle of a tour that nobody watches would stop it.
- **A camera that is gone is left out,** and its address stays in case it comes back.

## The words and buttons

### The corners

- **Nothing jumps: one small block at the bottom left, the same on the globe, at a place and in a camera,** a mirror of the corner at the right. The row with the search and the round buttons, and under it the place in one strong line of 20 pixels, then one quiet line: `07:13, 14 °C mostly clear, taken 2 minutes ago`. Only the text changes, with a short fade. Why: the picture is what people look at, and the project must feel like one piece. No to the large "Meanwhile at ..." title: it took too much of the picture.
- **While someone types, the search lies over the whole row,** and the buttons stay where they are. A phone has the same block in three lines.
- **The temperature stands out in the quiet line:** in the color of the name, behind a small thermometer with its middle on the digits (`temperature.js`, the same everywhere). Its liquid has three heights: under 5, up to 20, and over 20 degrees. No color for warm or cold. Why: it is what people look for first, and the line stays calm.
- **At the bottom right: the time in UTC with its seconds, the place with the sun overhead, and one short line with the sources.** The sun shows only on the globe. In a camera and at a place its line fades with the start of the flight, and UTC glides down onto the credit. In a film both stand in the strip under it.
- **On the screen itself stand only NASA, the weather (Open-Meteo asks for a link next to its data) and the source of a camera picture.** The seconds change only text, the globe is not drawn for them.
- **Every time and date is ISO and has 24 hours, the same for every visitor** (`clock.js`): `2026-12-25 17:09:40 UTC`, `17:09`, `2026-12-24`, and units are metric. Why: scientific and European, never AM and PM or the format of the browser.
- **At the top right stand a filter and the star** (`#yours`): the filter is one button that says only what shows now, such as "All 4,312" (`kind-switch.js`). A press opens "All", "Cameras" and "Live videos" under it, each with its number, and a choice closes them. Why: only what is on now needs room, so the screen stays calm. It stands left of the star and grows to the left, so nothing moves when its word gets longer.
- **The star has the number of saved cameras on the globe and opens their list, and in a camera or a film it saves this one.** Why: where you save is where you find it again. It is always in the corner, only in a film it stands in the strip under it. On the quiet screen only the count of the chosen part shows there, with the blue dot.

### The quiet screen

- **When nobody does anything, only the picture stays, like the screen of a game** (`rest-clock.js`, `quiet-screen.js`). After 10 seconds the buttons, the names, the sources and the mouse fade away. After a button it takes 15 seconds, in the tour 5. Why: it is a screensaver, but it must never take a button away from someone who wants it.
- **The place with its clock, UTC and the number of cameras stay,** and in a camera the credit of the picture, because its license asks for that. UTC glides down to the last line, so it never hangs over an empty room.
- **Any input brings all of it back at once on the same spot,** and the first tap only does that.
- **The quiet screen never comes while someone searches,** reads a panel, uses the keyboard, rests the mouse on a button, or waits for a picture. Only the button of the tour does not hold it: who starts the tour leaves the mouse there and leans back.

### About

- **"About" is one quiet link at the end of the last line at the bottom right,** and opens a window beside the bright Earth (`src/screen/about/`), on a phone a sheet under it. Why: the globe stays empty, and who wants to know sees it on the Earth itself. The Earth takes its seat in the middle of the rest (`seat.js`), and stays in use: it can be dragged, and a dot opens its camera and closes the window. It turns only when someone presses a line.
- **"About" has two views:** "What you see", where each line turns the Earth to what it tells about (`looks.js`), with the sources and the data folded under it, and "The story", four steps with pictures. The list of the camera sources is made from the cameras themselves.
- **In a film the link is away,** because nothing may lie over the player. The credit of an open camera and of the finest land stays, in a strip at the lower edge of the window: their licenses ask for it.
- **The story is for someone who knows nothing about the app:** what a person saw, and why the next step came. No name of an older version, no technical words. Only pictures of our own stand there, so the first step has none. The last step has none either, because the real Earth stands beside it. At its end one quiet line names the maker.

## Speed

- **What makes it fast:** a small Earth first, then the fine one, then the clouds. The small picture of a camera first, soft, and the full one in its place. The picture of a dot loads when the mouse rests on it (one camera, never more), and the next camera of random and the tour waits ready. The flight hides the loading, and a late picture opens when it is here.
- **The app draws only when something moves,** and 30 times a second while the Earth only turns by itself. Why: a globe that stands still costs no battery, and so slow a turn looks the same with half the drawings.
- **The limits for the speed** are measured with saved answers on the built app. Why: a page that waits or stutters breaks the calm.
- **The globe stands in 0.3 seconds on a normal line,** and in 2 seconds on a slow phone line (slow 4G, a processor 4 times slower).
- **After a click something of the camera shows in 0.2 seconds,** and on slow 4G in 0.7. A picture that was loaded before starts to open after 0.16 seconds and fills the window after 0.66, on every line. Most cameras outside of Finland and the volcanoes have no small picture (Ny-Ålesund is 1.2 MB): on a slow line they take longer, and after 1.5 seconds a line says that the picture is on its way.
- **60 frames a second while the globe turns,** with all dots and names. No frame at all while the globe waits.

## Privacy and servers

What YouTube gets, and when: [the question before the first film](#the-question-before-the-first-film). What the browser keeps: [saved cameras](#saved-cameras).

- **No server, but for one small part: the webcams of Windy.** The browser asks all other services itself. Why: nothing to pay, nothing to look after. Windy needs a secret key, and a key in a page is no secret ([Windy](#windy)).
- **Online at meanwhile.isik.no, on GitHub Pages.** Each push to `main` that changes more than docs puts it there (`deploy-pages.yml`), and the tests run first. The built page uses paths next to it, so it works in any folder too. Why: free, and nothing to look after.

## The daily check

- **A check finds the dead cameras and live videos once a day** (`tools/check-cameras.js`, in the job that puts the site online), and writes `down.json` next to the page, without a commit. A video that is gone, not live or not to be shown here is hidden at once, a camera only when it failed on two days, and a camera that fails gets a second question. Why: a dead dot is a broken promise.
- **When more than half of a source fails, all of it keeps its last state,** and a check that would hide more than 10% of the videos or 5% of everything hides nothing new: it only shows again what works, and leaves a warning in the job. Why: a short outage, or a source that does not answer GitHub (New South Wales answers no script), must hide no good camera.
- **What does not work today has no dot** (`src/cameras/down.js`): the page reads `down.json` next to it, and each list leaves out the addresses in `hidden` as it comes in, so the dots, the search, random and the numbers follow by themselves. A link and a saved one act as for a place that is gone. Why: a press on a dot that shows nothing is worse than one dot less.
- **The first dots wait at most a second for the file,** and without a good answer everything shows. Why: a broken check must never empty the globe.
