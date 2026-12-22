# Plan

Open work and decisions. Done work moves to the [devlog](devlog/README.md). What the app does: the [README](README.md). The rules for the look and how to test: [CLAUDE.md](CLAUDE.md).

Reference: [how a view is made](docs/painted-views.md), [how the code works](docs/code-notes.md), [every feature in detail](docs/features.md), [the climate study](docs/climate-study.md), [the scene list](docs/scenes.md), [the landmark list](docs/places.md).

Last update: 2026-12-22.

**Cellverse is a quiet window to a real place, as it is right now, and you are the only one there.** Painted places, no people and no big animals. The sun, the moon, the stars, the light, the water, the wind, the clouds, rain, snow, fog and the seasons are true, and look true in motion.

## Now: version 1

Finished and live on 31 January 2027. All of it is built on the branch `painted`.

- [ ] **1. The 14 painted places, empty and alive, at every hour, season and weather.** What moves is compared with a film of the real thing. What does not hold after 2 tries goes out.
  - [ ] **Watch each view as a film**, 20 seconds at real speed, and search it for jumps. Seen so far: the lake at dusk, the beach and the fjord in the evening, the forest, the valley, the rice steps and the rainforest in the morning, the dry hills at sunset. The other 6 were only searched for jumps by a script, for 14 seconds each, and so were rain on the lake, snow in the valley and fog in the forest. Not yet: storm, hail, and most views at night and in bad weather. Compared with a film of the real thing so far: a beach, and trees in the wind. Still to compare: mist, a waterfall, rain on a lake, snow, smoke, a brook.
  - [ ] **What still moves wrong or too little**: the big red ship of the harbour lies like a rock, its water is weak; the ice of the tundra is not checked in motion; the train of the steppe slides; the far sea of the fjord is a bit grey at dusk; the change to a new season takes 6 ms a frame on a slow processor in the lake park, and the goal is 5.
  - [ ] **Painted skylines**: 33 cities have one, in the 10 views with room for it ([how](docs/painted-views.md#4-put-it-in-the-world)). Look at each of them at noon, dusk, night and in the rain: only 15 were looked at. Every other big city has an empty horizon, also Lisbon: its strip did not look like the city.
  - [ ] The lake park is painted coarser than the others: paint it again as one whole painting.
  - [ ] Sounds of water, wind and rain from real recordings.
        Water, wind, rain and thunder are made in code now, and the voices of the lake (owl, birds, ducks, bees, frogs, crickets, the rope) wait for their recordings: put a CC0 file into `src/painted/sound/recordings/` (`tools/sound/README.md`). Recorded water, rain or thunder in place of the made ones needs some lines in `sound/soundscape.js`.
  - [ ] **The sky of each weather, what is left.** Small crumbs hang around some far heaps. Shadows on the land have the number and the way of the clouds, but not their exact shapes, and the lake park has none. The lake park does not mirror the clouds. Hail does not bounce. The smoke, the plants and the water turn with the wind, the kite, the flag over Parliament and the waves do not yet. A cloud that goes before the sun makes the land duller only while both are in the picture. The old painted clouds still lie in the sprite sheets of 14 views.
  - [ ] **The soft change of weather, hour and season, what is left.** Who is out disappears at once when the rain begins. After a jump of the date, what is there only in some months comes at once (ripe wheat of the oasis). On a slow processor a new season runs at about 30 pictures a second.
- [ ] **2. The new globe and London**, if they are good by then.
  - [ ] **London is painted** and ready to look at: the Thames and Primrose Hill ([how a city gets its own views](docs/painted-views.md#5-a-city-with-views-of-its-own)). What it cannot do yet: In mist, the tree at the front of Primrose Hill has a hard, dark edge, so London shows the Thames in all fog. The Left and Right keys do not change the scene, because they move the hour. On Windows a view still needs 3 to 6 seconds for its very first start. The chimes of Big Ben need a recording. The tide shows only 3 of its 7 meters, because the river is painted narrower than it is. The moon goes over the picture as in all views, and not where it really stands. London without a graphics card shows the lake park. The movement is not yet compared with a real film of the river, and not seen on a real phone.
  - [ ] **Oslo is painted** and ready to look at: Ekeberg, the Opera in Bjørvika and Aker Brygge. What it cannot do yet: at Aker Brygge the 2 towers of the City Hall stand a bit farther apart than in the real view, and so do the Plaza and the post tower at Ekeberg. The movement is not yet compared with a real film, and not seen on a real phone.
  - [ ] **Oslo in the streets and at the jump is painted** and ready to look at: Karl Johans gate, Holmenkollen and Damstredet. Left, and only a new painting can do it: at Damstredet the street falls more steeply in life, and a dark wooded hill stands right behind the black house. At Holmenkollen the houses of the city are a bit too big. The winter of Damstredet is made by code from the summer painting. The movement is not yet compared with a real film, and not seen on a real phone.
  - [ ] **Oslo in nature is painted** and ready to look at: Sognsvann, the lighthouse Dyna and the falls of the Akerselva. Left, and only a new painting can do it: more trees on the islet of Sognsvann and a higher, darker hill at its left; rounder rocks and trees that close over the bridge at the Akerselva. The mill has the colors of its real photos now. No photo shows the mill and the red house in one picture yet, so that place is not proven.
  - [ ] **The globe is painted** and ready to look at. It loads 1.2 MB, and a first visit opens on it: a blue ball shows until then, about 6 seconds on a slow phone line. Idea: a smaller map first. Its clouds are always the ones of the same day. Later: a click anywhere, borders, and a flight after a city search.
- [ ] **3. A place with no true painting shows its real sky** over a dark horizon, with its sun, moon, stars, clouds and rain, and its name. These have a wrong picture or only a drawn one now (326 cities were checked in each of their seasons): 17 warm cities inland, like Bangkok and Brasília; 58 warm cities that show a lake park with spruces, like Hanoi, Mexico City and Houston; and 9 desert cities by the sea that show an oasis, like Lima and Doha. A PC with no graphics card gets this sky too.
  - [ ] **The sky view** (`?view=sky`) is ready to look at, and no place gets it by itself yet. What it cannot do: the moon stands where the app puts it, not where it stands between the stars. The northern lights are too even next to a film of real ones, which are patches that jump. The houses of a town are plain boxes by day.
- [ ] **4. The first picture in under 5 seconds on a slow phone.** It takes 12 to 19 seconds now (1.6 Mbit/s and a slow processor), and only the sky shows until then. A view has 1.2 to 2.6 MB of art. Ideas: the coarse art first and the fine one after it; smaller sprites (0.3 to 1.1 MB); the last picture stays until the next one is there; a place that the visitor leaves stops loading. On Windows the programs of a new view take 1 to 5 seconds to start: start them while the page has nothing to do.
- [ ] **5. The old drawn world and the display modes go**, with the code, the tests and the pictures that only they use.
- [ ] **6. One small menu, the city search and the clock.** One style for all buttons, checked on a real phone. New pictures for the README, and it says "finished". Then `painted` goes to `main` and live.

## Later

After version 1, one at a time. A new thing comes in only when it is as good as the rest.

- [ ] **People and animals, one kind at a time**, first birds. The gulls fly, land and fold their wings already. The parts for a stork, ducks, a vulture, an owl, a sanderling and a sparrow are painted (`birds.webp`). Who rests is in `src/painted/resting.js`, and `?life=all` shows them.
- [ ] **More true places**: a warm park, fields and farms, a river, rice on a plain, a taiga, a desert at the sea, red rock and saguaros, a savanna outside Africa, an oasis of Inner Asia, a cool green highland. Houses, trees and a skyline that fit the country, for the views that show one village everywhere now.
- [ ] **Big cities of their own**, after London. Each one gets its views in `src/painted/cities/cities.js`: painted buildings and landmarks ([the list](docs/places.md)).
- [ ] **The weather of the shown date**: past weather for a past day and the climate for a later one, and only the weather that can happen then. The world clock runs back too, with the snow, the boats and the clouds.
- [ ] **More weather**: a rainbow opposite a low sun after rain, sleet, freezing rain, a sandstorm in a desert.
- [ ] **The water facts and the city search offline**, with as few live services as possible. `?city=Washington` finds the one in Utah.
- [ ] **The globe**: colors of the climate, mountains, borders and names, a click anywhere.
- [ ] **Paint styles** in place of the display modes.
- [ ] **Every screen**: a window of any shape shows more of the picture and cuts less of it ([the plan](docs/fit-plan.md)). Battery use on a phone, an app window on a PC, a small screen that is only a clock.
- [ ] **Pinned clocks**: small cards with other places. **Quiet music**, off at the start.
- [ ] **Clearer code**, when a file is open anyway: 3 things are called season, 2 functions `lightUp`, and `waterAt` in `sea.js` and `surf.js` is long.

## Decisions

Newest first in each group.

### Project

- 2026-12-22: **a first visit opens on Oslo** (`DEFAULT_CITY` in `src/place/start-city.js`), or on the visitor's own city when it has paintings of its own (found by the time zone, so nothing asks for the location). A saved or searched place still wins.
- 2026-12-22: **a city can have many scenes.** The hour and the weather pick the first one, arrows go through them, and a choice is not saved: at the next visit the picture fits the weather again.
- 2026-12-22: **no people, no big animals, no game, no full 3D world in version 1.** Why: the places are calm and beautiful when they are empty, and one figure that walks wrong spoils the whole picture. Far and small things may stay when they hold as a film: a boat, a sail, a train, light in a window, birds.
- 2026-12-22: **the display modes go**, only the painted look stays.
- 2026-12-02: **no license, on purpose.** People can read the code, but not reuse it. All rights stay with the author, which is the default when a repo has no license.
- 2026-12-09: **the name Cellverse**. Why: every pixel and every character is one cell of the same grid, so the name fits both looks, and cells also hint at life. Web searches on 2026-12-07 found no app or game with that name. Not "Pixel-verse": PixVerse is a big AI video app. Gridverse, Tileverse, Charverse, Monoverse and Dotverse are taken or crowded. The repo and the page were renamed from Pixel Window (entry 40).
- 2026-11-25: the page stays in English only. More languages would be a lot of work for little gain. The time and the units still follow the visitor (Later).
- 2026-11-24: a search does not go into the address, so a reload goes back to the own place. A `?city=` link still opens a city.

### Stack and speed

- 2026-12-22: **a new painted view is one whole painting with masks, lit on the graphics card** (`src/painted/whole/`), not pieces in color numbers like the lake park. Why: a group of pieces has only 64 colors, and that costs the fine touch of a painting. The light per pixel keeps every color, needs no edges to spare because the camera stands still, and takes about 1 ms. Its price: it needs a graphics card, so without one the lake park or a drawn scene shows. The lake park stays as it is until it gets a finer painting.
- 2026-12-10: the scene redraws 30 times a second when it is still, and 60 while the camera moves or the day runs faster than real time, so a slide and the fast sky stay smooth (30 on a slow device). Why: at 30 a walker already moves only every second frame, so 60 all the time costs power and shows nothing (`frame-rate.js`).
- 2026-11-18 and 2026-11-24: plain HTML, CSS and JavaScript with a canvas. When the files got long, the fix was to split them by topic, not a new stack. Vite (MIT): a dev server and `import`/`export` between the files, in place of 40 script tags in a fixed order. No React: it does not help with drawing on a canvas. The cost: the page no longer opens as a file.

### The menu

- 2026-12-22: **a title and one small menu** in place of the big clock, the place card and the panel. The time stands in the lower left corner, with no seconds, like in a film. Everything else sits in one menu that is closed at the start and hides itself. Why: the page is a wallpaper first.
- 2026-12-22: the menu ids follow the file names: `#menu` and `menu-*`, `tab-mode`, `mode-rows`. The storage keys `pixel-window-*` and `digital-clock-*` stay: a rename must move the saved values, or settings reset.
- 2026-12-11: a first visit (no saved place, nothing after `?`) opens on the globe, turned to the visitor's time zone. The location is asked only after a click on "Go to my location"; a returning visitor goes straight to the last place.
- 2026-12-11: keep the downloads in `tools/climate/data/` (git ignores them).
- 2026-12-10: the rotate hint stays floating (in the page flow it pushes the clock down).

### Seasons and climate

- 2026-11-25: a place shows only the seasons it really has. The Sahara has no snowy winter, not in the tour and not in the panel. New joins were picked over a tour that goes back and forth.
- 2026-11-25: **snow makes winter**. A month with 1 snow day or more on average is winter, for every place. Snow adds winter months, never takes them away. Data: [the climate study](docs/climate-study.md).
- 2026-12-11: **the climate is built once offline**. ERA5 monthly means 2010 to 2019 in `public/climate/` (`tools/climate/`, 8.5 MB): temperature and snow days follow the height of the place. Open-Meteo gives only today's weather, and the climate where a block has no tile. Why: each new place cost about 261 calls, and the test runs used up the quota. Vancouver gets winter November to March, not December to February: accepted (the climate study).
- 2026-11-25: the climate comes from ERA5, with the place at 2 decimals. Why: of 4 sources checked against the station normals of 22 cities, ERA5 was the closest ([the climate study](docs/climate-study.md)).
- 2026-11-25: **buttons stay seasons**. One Summer button, with dots for its scenes, and more summer scenes in the world as other parts of the place.
- 2026-11-25: the mild winter park has frost in place of snow patches, and no house.

### Land and places

- 2026-12-10: a searched place shows no lake or river until OpenStreetMap answers, so Ås does not show a lake first. A lake town shows fields on its first visit until the answer comes. Kept on purpose.
- 2026-11-25: **every place looks like itself.** One rule picks the style: the city, then the country, then the region, then a general style (`pickPlaceStyle`). Religious buildings come only as landmarks, so a city is not full of them.
- 2026-11-25: the land facts are built offline from free public maps, with no outside service and no login. The NASA MODIS land cover was skipped, because it needs a login: desert, steppe, savanna and tundra come from the climate (Köppen rules) instead.

### Art

- 2026-12-22: **the landscapes are painted**, one by one, in place of "everything is drawn in code". Every landscape is its own picture, with its own view. A painting holds color numbers, and code makes the hour, the season and the weather. Why it works now and not in 2026-11: the whole picture is painted, so nothing clashes.
- 2026-12-22: **the camera stands still.** One that follows the mouse makes people sick. A slow drift can be picked. A new season comes over the picture pixel by pixel, also in the tour.
- 2026-12-22: between a painted and a drawn scene, the same change of pixels, not the flight over the globe. Why: in a tour the flight would come after every season, and it moves the whole screen.
- 2026-12-22: winter comes from code: a snow number for each pixel, and bare trees under the leaves. The sea stays open, a lake freezes.
- 2026-12-22: no 3D engine for the scenes: 3D shapes lose the painted look. A gull is a small 3D body with painted parts, worked out in our own code, so it can bank and land.
- 2026-12-22: **the clouds are made in code, as real shapes in the air**, in place of painted cut-outs. Why: next to the storm sky the cut-outs looked like stickers, they all had one shape and one light, and no two weathers had their own sky. A new weather is a set of numbers now, not a new painting.
- 2026-12-22: **one wind moves everything in a view**: plants, water, smoke, clouds and their shadows. Each place swings in its own mix of 2 speeds, never at a speed of its own: with the hours, neighbors would drift apart, and a tree would fall into dust.
- 2026-11-18: cut-outs of paintings in a drawn scene were tried. They clashed with it. So a view is painted as a whole, or drawn as a whole.
- The reference pictures are not in the repo or its git history, because they are someone else's art: tree drawings by an artist on Instagram, short videos of pixel art, and the Steam pictures of Wild n Chill.
