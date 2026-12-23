# Plan

Open work, ideas and decisions. Done work goes to the [devlog](devlog/README.md).

**Postcard Earth is a quiet window to a real place, as it is right now, and you are the only one there.** Painted places, no people and no big animals. The sun, the moon, the stars, the water, the wind, the weather and the seasons are true, and look true in motion.

## Now: version 1

Finished on 31 January 2027. The painted world is on `main` and live since 23 December 2026.

- [ ] **First: only painted cities on the globe.** A place with no painting has no point and opens nothing there. A search still finds it: its real sky, its time and weather, and a line that its postcard is not there yet. The far painted skylines go.
- [ ] **1. The painted places hold as a film,** at every hour, season and weather. What still moves wrong after 2 tries goes out.
  - [ ] Compare with a film of the real thing: mist, a waterfall, rain on a lake, snow, smoke, a brook. London and Oslo too, also on a real phone.
  - [ ] The waves of the beach stay small in a storm.
  - [ ] The fishing boat of the fjord lies at its jetty. It sails again when it is painted in more directions: with 5, a turn shows 2 boats at once.
  - [ ] The lake park is coarser than the rest: paint it again as one whole painting. It also has no shadows and no mirror image of the clouds. Its old engine goes then (`src/painted/lake-engine/`).
  - [ ] Look at each far skyline in the painted views at noon, dusk, night and in rain. Only 15 of 33 were looked at there. Snow lies on them only in the sky view.
  - [ ] Sounds: quays, streams and cicadas are silent until a CC0 recording fits ([how](tools/sound/README.md)). The owl of the picture closes its beak before its second hoot.
  - [ ] A jump of the date brings some things at once, like the ripe wheat of the oasis. A new season runs at about 30 pictures a second on a slow processor.
- [ ] **2. The cities.**
  - [ ] London: the tide of the Thames shows 3 of its 7 meters.
  - [ ] Oslo: no photo shows the mill and the red house at the Akerselva in one picture, so that place is not proven. Only a new painting can do these: a steeper street and a dark wooded hill behind the black house at Damstredet, a street that falls and rises again at Karl Johans gate, one dark block less in the Barcode at Bjørvika, 2 concrete towers at Ekeberg, smaller houses at Holmenkollen, more trees on the islet of Sognsvann, rounder rocks at the Akerselva.
  - [ ] The next paintings of Damstredet and Sognsvann: look at them in fog too, in summer and in winter. No gutter, pipe or chimney may be paler than its house, and no dark blob may stand in the wood behind the birches.
  - [ ] More cities, [one scene each](docs/places.md).
- [ ] **3. The real sky, where there is no painting.**
  - [ ] A skyline is seen from its best side, but the sky always looks to the noon sun: over Chicago the sun stands in the south, while we look west. Turning the sky with the city would lose the sunset in half of them.
  - [ ] Only the Eiffel Tower and the Tokyo Tower have their own light at night. The Oriental Pearl, the Skytree, the Burj Khalifa and the Empire State Building are dark or only have windows.
- [ ] **4. Check on a real phone:** the round buttons, the menu, the search and the title.
- [ ] **5. Live.** "Finished" in the README. The repo and the address change to `postcard-earth` on the day version 1 goes live: the README links, `package.json`, the badge, the link tags in `index.html` and the paths in `public/404.html` change with them (`tests/link-tags.test.js` finds one that is forgotten). GitHub Pages does not forward the old address, so a small page there sends people on.

## Ideas for later

One at a time, and only when it is as good as the rest.

- **People and animals,** one kind at a time, birds first. They are painted, and rest (`src/painted/resting.js`).
- **More true lands:** a warm park, fields and farms, a river, rice on a plain, a taiga, a desert at the sea, red rock with cactus, a savanna outside Africa, a cool green highland. Houses that fit the country, for the views that show one village everywhere.
- **The weather of the shown date:** past weather for a past day, the climate for a later one.
- **More weather:** a rainbow opposite a low sun, sleet, freezing rain, each with its word and its icon in the title. Drizzle shows as "Rain" now. A tide outside London.
- **A faster start:** the very first painting takes about 4 seconds on a Windows PC, until its graphics card has compiled the land. In summer the small bare painting loads too, and nobody sees it (0.2 seconds on a slow phone). The page is white until its styles are there. A frame costs a phone less when the wind is only counted near something loose: the mask (red of `uMore`) can mark where that is. It is counted for 77 % of the picture of the Thames now, and 11 % need it. That saves about a quarter of the work of the graphics card for the land.
- **Smaller sprite sheets,** with the next paintings: they load people and animals that rest. What shows is 4 % of the savanna (535 KB), 49 % of the tundra (828 KB), 27 % of the highland (700 KB), 8 % of the desert (421 KB), 6 % of the fjord (249 KB), and a small part of the rainforest, valley, rice fields, steppe, harbour and hills (55 to 251 KB).
- **The same art twice:** the `sprites.webp` of each view is the same file in `fine/` and in `pixel/`.
- **One language for the towns of the globe:** some have their local name (København, Kōbe) next to English ones.
- **Fog:** `make-whole.py` prints straight lines in older views (Ekeberg, Karl Johan, Harbour, Holmenkollen, Akerselva). Look at each one: a real edge goes into `REAL_EDGES`, a cut gets one distance.
- **The globe:** the open sea as a place, borders, a flight after a city search. The real clouds of now: that needs a service.
- **Fewer live services:** the water facts and the city search offline. `?city=Washington` finds the one in Utah.
- **Paint styles** as an edition of their own.
- **Every screen:** a window of any shape shows more of the picture and cuts less of it. A trap: Playwright's `deviceScaleFactor` is not a real scale. Test with one browser for each scale, started with `--force-device-scale-factor`, and with the sizes that a phone browser really gives.
- **Pin places:** put a pin on the globe for each friend or family member who lives elsewhere, with a name of your own. The globe shows the time, the light and the weather at all pins at once, and a click goes down into that place. The pins stay in the browser, never in the address or on a server.
- **Quiet music,** off at the start.
- **Clearer code,** when a file is open anyway: 3 things are called season, 2 functions `lightUp`, and `waterAt` in `sea.js` and `surf.js` is long. In `whole/scene.js`, begin with the default values of `draw`.

## Decisions

### The app

- **The name is Postcard Earth** (2026-12-22). Until version 1 goes live, the repo, the address and the package keep the name Cellverse.
- **The icon is a postage stamp with the Earth on it** (2026-12-23): it says the name in one picture, and it is clear at 32 pixels. It is the same in the tab, on a phone and at every hour: half of its globe is day and half is night already.
- **No people, no big animals, no game, no full 3D world** in version 1. The places are beautiful when they are empty, and one figure that walks wrong spoils the picture. A boat, a light in a window or a bird may stay when it holds as a film.
- **The page is a wallpaper first:** a small title, round buttons that fade out, and one menu that is closed at the start and hides itself. The very first visit has one line that says how to go to a city, and the rotate hint waits for the first scene: never 2 hints at a time.
- **The menu shows the app in 5 seconds:** scene, time, season and weather on one page, with no tabs, so a snowy night is 3 clicks. What few people use is behind More.
- **The camera stands still.** One that follows the mouse makes people sick, and a slow drift did too little to be worth a row of the menu.
- **The hour and the weather pick the scene of a city.** Arrows go through the others.
- **A pick in the menu** (the scene, the time, the season, the weather, the tour) **is not saved and not in the address,** so a page that loads again shows now, and never half of the picks. A link with values still opens with them. The title says "Not now" while an hour, a season or a weather is picked, so nobody reads it as the real one.
- **A first visit opens on the globe,** on Oslo, or on the visitor's own city when it has paintings: found by the time zone, so nothing asks for the location. The location is asked only after a click.
- **A search starts at now, and does not go into the address:** who searches a city wants to know how it is there. A reload goes back to the own place. A `?city=` link opens a city.
- **English only.** More languages are a lot of work for little gain. The time and the units follow the visitor.
- **No license, on purpose:** people can read the code, but not reuse it.
- **Share is in the menu, not a fifth round button:** few people use it, and the picture stays calm. A link has the city and its coordinates, nothing that was picked, and at the own place only the page.
- **No picture by another artist** is in the repo or its history. They stay outside, as a reference.
- **Back goes up:** it closes the menu or the search, then goes from the scene to the globe, then leaves. Another scene or city adds no step, so nobody has to press it 10 times to get out.

### The pictures

- **A view is one whole painting with masks, lit on the graphics card,** not pieces in 64 colors like the lake park. It keeps the fine touch, and costs about 1 ms a frame. The price: it needs a graphics card.
- **One look, painted.** The world that was drawn in code and its display modes are gone: 2 looks were twice the work, and the drawn one looked poor beside the paintings.
- **Without a graphics card, every place shows the real sky:** the processor needs about 0.2 seconds for a picture, so it draws one each second. A sky still looks right then, and moving water does not.
- **Winter comes from code:** a number for each pixel says when snow covers it. Only trees that lose their leaves are painted twice.
- **The clouds are shapes made in code.** Painted cut-outs looked like stickers, and a new weather would need a new painting.
- **One wind moves everything in a view.**
- **The recorded lake plays only at calm shores,** slower than it was recorded, and with its pitched tones made flat: a bubble that sings sounds like a gargle. A recorded rope was not picked.
- **The sound is a quiet guest:** off at every start, one button and no slider, and a storm stays under a calm video. Silence is better than a sound that is not true.
- **No 3D engine:** 3D shapes lose the painted look. Only a bird is a small 3D body with painted parts, so it can bank and land.
- **No cut-outs of paintings in a drawn scene:** they clash. A view is painted as a whole.

### The facts

- **When the weather service does not answer,** the sky has the usual clouds of the month, is dry and calm, and the title names no weather. A guess at rain or snow would be a lie.
- **A place shows only the seasons it really has,** and snow makes winter: a month with 1 snow day or more. Data and reasons: [the climate tool](tools/climate/README.md).
- **The land, the climate and the towns of the globe are built once, offline,** from free public maps. NASA's land cover was left out, because it needs a login: the climate says where a desert, a steppe or a tundra is.
- **A new place shows no lake or river until OpenStreetMap answers.** A town a few km from a lake showed one for a moment.

### The code

- **Plain JavaScript with Vite, no framework:** React does not help with drawing on a canvas.
- **30 pictures a second when still, 60 while something moves fast:** 60 all the time costs power and shows nothing.
