# afk run handoff

Review this branch before new work. After the merge, remove this file and the "First: review the `afk` branch" line in `PLAN.md`.

Run: desktop (MWAI-GAME-COMP), started 2026-12-11 01:14, closed 2026-12-11 02:13, opened again 03:37, closed 03:51, opened again 04:01, closed 04:22, opened again 04:32, closed 04:54, opened again 04:59, closed 05:07, opened again 05:09, closed 05:32, opened again 06:20, closed 06:25, opened again 06:27, closed 06:38.

## Now

Nothing: the run of this project is closed. The report is below.

## Tasks

Decided work from `PLAN.md`, in its order. The items with "plan first", the climate grid (waits for the CDS account) and Alp's own checks are skipped.

1. [x] The Globe view. G or the View row shows the Earth from space: real land, sea and big lakes, the day and night line of the shown time, city lights at night, a dot on the place, drag to turn. Checked: 13 new unit tests, UI tests, 4 new screenshot cases, Mosaic mode, Chrome with no console errors. Speed: 3.6 ms for a new picture, about 0 ms while nothing changes.
2. [x] Speed pass, part 1. A still join caches its faded sides as one picture: 24 to 17 ms a frame on a 4x slowed processor, the same pixels in all 38 join screenshots. New speed cases for a fast dusk show the rest of the problem (see Needs you).
3. [x] Cloud shadows shade what stands in them: trees, the bench, flat parts like the path, people and the dog, on a sunny day with clouds. Checked: 12 new screenshot cases (a cloudy midday per season at 3 moments), only the parts in the shade change; speed the same on a clear day (about 1.1 ms). Left: the 2 trees in each join are not models, so they are not shaded.
4. [x] The sky follows the camera: the northern lights fade in and out with the winter ground during a slide and in the tour, and the bird kind follows the scene in view. Checked: 3 new unit tests; at rest the screenshots are the same, and the joins next to winter now show the lights at half strength (before, a winter click showed them at once over summer). The sky colors still jump with the date (see PLAN.md).
5. [x] Houses that cut trees: checked, nothing to fix. The cabin is the only building model in a scene and overlaps no tree box; the mild winter park has no house; the skyline stands in front of the far forest by design.
6. [x] ESLint with the recommended rules: `npm run lint` and a step in CI (`.github/workflows/test.yml`). It found 5 unused `error` names in `catch`, now plain `catch {`. The same 3 packages as pull-the-lever: `eslint`, `@eslint/js`, `globals`.
7. [x] A user test of the Globe view, and UI tests for its controls (the UI tests had none). 4 new UI tests in `tests/ui/panel-ui.js`: G and the View row (with `?globe` and the screen reader text), a reload keeps it, a drag turns it but a drag on the panel does not (this test failed with the panel rule taken out), the edit mode shows the scene. The user test in Chrome found no bug and no console error: the dot shows at night, in the tour, on a phone held upright, in a narrow window and after a city search (Tokyo); Mosaic and ASCII show it; the fastest day keeps 17 ms frames; a drag back from the pole moves at once. Found: no key turns the globe (Needs you 5). From the code review: G in the edit mode turned the globe on but never off; it now flips your pick (a new UI test failed before the fix).
8. [x] The live checks of the Overpass box question and the climate of searched cities (PLAN, Later): blocked, both stay open in `PLAN.md`. Every Open-Meteo archive request answered 429, also at 04:19. The cause was ours: each UI test and speed page is a new browser window with an empty storage, so it asked the 10 years of climate again (about 261 of the 5,000 calls an hour each). Now `newTestPage` in `tools/test-browser.js` blocks the archive and Overpass for the UI tests and the speed tool (the screenshot and GIF tools blocked them already). Later (04:58) overpass-api.de answered that this network is banned for good (Needs you 9), and the mirror's database was down. Open-Meteo: "Daily API request limit exceeded". Checked: UI tests 36/36, unit tests 293, lint, format, `npm run speed`, and a request list that shows both blocked. From the code review (no bugs): the Overpass pattern now matches only the server address, and the file header names every tool that uses it.
9. [x] An accessibility check of the panel and the page controls (a background agent with Playwright: the keyboard, names and states, live text, less motion, contrast, 200% zoom, 320 px). Fixed: the panel scrolls on a low screen (320 x 256) or at a big zoom, so its top stays on the screen; the focus ring shows in Windows High Contrast (a see-through outline the system colors); a picked city's name is read out at once when the focus goes back to the place name (it waited up to 250 ms); W or M moves the focus to the open tab when its button hides (it stayed on a hidden button); Tab out of the city search closes it; an arrow key on the hour slider moves 1 minute (the slider now counts minutes, 0 to 1439). Checked: 6 new UI tests, each failed on the old code (42/42 pass), unit tests 293, lint, build, and 13 panel screenshots: the same except a 3 px strip at the slider thumb (12:00 is a fraction of a pixel further right on the minute scale). Not fixed: Needs you 7 and 8, and Skipped. From the code review: on the minute scale the slider got stuck on about 1 minute in 3 while paused (01:39 showed as 01:38, from a tiny rounding error in `wrapHour`), and the spoken time showed the minute before; one `getMinuteOfDay` now rounds to whole milliseconds first, for both (a test from 01:39 failed before). The High Contrast test now checks that the ring has a color.
10. [x] More blossom trees by place (PLAN Next): pink cherry in Korea and Washington D.C., apple blossom (white with a pink blush) in 9 Hardanger villages (Ulvik, Lofthus, Utne, Kinsarvik, Odda, Jondal, Eidfjord, Norheimsund, Øystese) and their municipalities Ullensvang and Kvam (the start place can give the municipality; from the code review), and white plum blossom in China. The names come from the geocoding API the page uses. Checked: unit tests (294), 2 new screenshot cases (`spring-trees-beijing`, `spring-trees-ulvik`), the 3 old tree cases the same; the first plum colors read as brown balls, so the shade is now a soft grey-brown.
11. [x] A landmark for Berlin (PLAN Next: a landmark for every capital, Europe first): the Brandenburg Gate, 54 x 34 fine pixels, in sandstone with the green bronze quadriga, light from the left (`berlin()` in `tools/landmarks/pictures.py`). From the code review: the columns now take more than half the height, as in life (they were a third), the horse legs are even, the staff no longer covers a horse head, and the low attic step has its lit edge. Checked: the landmark preview, a new screenshot case `landmark-berlin` (it stands among the buildings on the far shore and reads at once), the old landmark cases the same.
12. [x] The UI tests in CI: a `ui` job in `.github/workflows/test.yml` runs `npm run test:ui` on every push, with the Chrome of the Ubuntu runner (no new package). Checked: the run on `afk` passed both jobs, 42/42 UI tests in about 1 minute. A 10-minute limit stops a hung browser. From the code review: when Chrome did not start, the run hung until that limit (the test cleanup closed the browser first and failed, so the dev server stayed open); it now fails in 2 seconds (checked with a wrong `CHROME_PATH`). The 2 UI tests that checked after a fixed wait (300 and 500 ms) now wait for the result, so a slow runner does not fail them. The README and the deploy workflow now say that only the unit tests stop a deploy.
13. [x] Time and units in the visitor's own style (PLAN Next): the clock, the times in the World tab and the weather line follow the browser language (`src/ui/visitor-format.js`). A US visitor sees 3:45:12 PM, °F and mph; the UK 15:45:12, °C and mph; Norway 15:45:12, °C and km/h. The clock canvas sets its own width, so "PM" keeps the digit size, and it fits on a 390 px phone. Checked: 6 unit tests, 2 UI tests (en-US on a phone and en-GB), lint, build, and all screenshots: the same, plus 2 new cases (`weather-line-us`, `phone-upright-us`). From the code review: the 12-hour clock changed its width at 10:00 and 1:00, so it jumped sideways; a blank as wide as a digit now keeps it as wide as "12:00:00 PM" (a UI test from 3:45 PM to 10:30 PM failed before). The style is worked out once, not on each call, and a language tag the browser cannot read gives 24 hours, °C and km/h, not a blank page.
14. [x] The squirrel runs up a birch (PLAN Later): in autumn it runs to the small birch, climbs 7 steps up its trunk, clings for 2 seconds, comes down head first, runs back and sits. Checked: 2 unit tests for the turned picture, 2 new screenshot cases (`animals-squirrel-up`, `animals-squirrel-down`); the 2 old squirrel cases changed only where the squirrel is (its loop is 1 second longer). From the code review (no bug): 4 unit tests for the squirrel's loop, the squirrel in the size table (`docs/sizes.md`), a long comment line wrapped.
15. [x] The date in the World tab follows the shown place (a bug older than this branch, from the task 13 review): a visitor in Oslo at 21:00 on a Wednesday who picks Tokyo saw "Wed 18 Nov 05:00"; now "Thu 19 Nov 05:00". Checked: a new UI test with the browser in Oslo time failed on the old line and passes now.
16. [x] Reykjavik gets its landmark, Hallgrímskirkja ("A landmark for every capital" in `PLAN.md`): a tall white concrete tower with a tall, narrow spire and a cross (from the code review: the first top was short and blunt, like a gable), and a wing of steps on each side that falls away in a curve, like basalt columns, with a long window over the door. The key is `IS/Reykjavik`: the geocoding API writes the name without the accent (checked live). Checked: a new screenshot case `landmark-reykjavik` (one crop looked at), the other 10 landmark cases the same, 307 unit tests, lint, format, build.
17. [x] Hail (PLAN Next, "More kinds of weather"): a thunderstorm with hail (WMO codes 96 and 99) shows small white stones that fall fast, nearly straight, and bounce once on the front ground, never on the water. It counts as a storm, so the people and the birds stay away. The Sky row has a Hail button where storms can happen, and the line under the clock says "Hail" with its own icon. From the code review: hail only where a month is warm (15 °C or more), stones of a true size (1 fine pixel) with a bounce in meters. Checked: a new unit test (the codes 95, 96 and 99), a new climate test (Oslo and Sydney yes, Tromsø and Antarctica no), a new screenshot case `weather-hail` (2 crops looked at), the weather cases the same, the 7 panel cases differ only in the new button, 309 unit tests, 45 UI tests, lint, format, build.

## Report

### Needs you

1. **The dusk hitch.** Through dawn and dusk the colors change once a minute, and about 85 cached pictures draw again: 91 ms in autumn and 142 ms in winter on a 4x slower processor. That is one stutter a minute, and at a fast day (1 h/s) a slow picture in every frame. Options:
   - (A) Draw each cache once in day colors, and lay the tint over the copy (one fill a frame). It removes the redraws, but the mountain snow gets less tint, so it needs its own layer, and every screenshot changes a little.
   - (B) Spread the redraws over frames. No stutter, but on a slow device some parts lag the others at a fast dusk.
   - (C) Fewer color steps. Fewer stutters at the real speed, and no fix at a fast day.

   My pick: A, as its own planned task, because only A gives 60 frames a second at a fast dusk.

2. **Lint in the project rules.** ESLint now runs in CI. Add it to How to test in `CLAUDE.md` (a rule change, so it needs your yes): "Code that does not change the look: `npm run build`, `npm run lint` and `npm test`", and "CI runs `npm run format:check` and `npm run lint`, so run `npm run format` and `npm run lint` before a commit."

3. **A full city list for the night lights.** The globe has a hand-written list of about 170 big cities. Natural Earth "populated places" (public domain, about 1 MB, on GitHub) would give thousands. The run may not download files. My pick: yes, as a build tool that writes the list once, like the world map.

4. **The `/afk` hook in VS Code** did not mark this chat when `/afk` was typed (the 2nd time). The fix is in `claude-config` (`skills/afk/alp-is-back.js`): the prompt text that VS Code sends may not start with `/afk`. My pick: fix it with `fix-bug` in a normal session.

5. **A key to turn the globe.** The plan's first globe step says "drag or arrows to turn", but only a drag turns it: a keyboard user cannot. The arrows already move the hour in the World tab. Options: (a) Shift and the arrows turn the globe while it shows; (b) the arrows turn the globe while it shows, and the hour moves with the slider; (c) leave it to the drag. My pick: (a), it keeps the hour keys and adds the turn.

6. **Ruff for the Python tools** (`tools/`), like ESLint for the JavaScript (your rule: every project gets the usual linter for its language). No other repo of yours uses Ruff, so a run may not add it. Options: (a) add Ruff with `pip install ruff`, a `ruff check` and `ruff format` step in CI; (b) leave the Python tools without one. My pick: (a), in a session with you.

7. **Faint focus rings on the scene.** The ring on the place name is 1.5:1 against the sky at noon and 2.0:1 at night, and the ring on the hour slider 1.03 to 1.3:1 (it vanishes on the light part); WCAG asks 3:1. Options: (a) a dark box behind the place name while it has the focus, and a ring outside the slider; (b) a second, dark ring inside the yellow one, like the picked buttons have; (c) leave it. My pick: b, it keeps the look and works on every sky. A look change, so it waits for you.

8. **The open panel covers the place name on a small phone (320 x 568)**, so the way into the city search is hidden while the panel is open. Options: (a) move the place name above the panel, like the clock; (b) leave it, since Hide or the Panel button frees it. My pick: a, in a session with you (a layout change).

9. **overpass-api.de has banned this network for good.** At 04:58 its status page said: queries "permanently banned", install your own Overpass or use a paid service, and do not contact the admins. The likely cause: until task 8, each UI test page and each speed page asked it for the water of the start place (dozens of requests per test run); the tests now block it. What it means: on your home network the page always falls back to the mirror (overpass.private.coffee), and when the mirror fails too (its database was down at 04:58), the water comes from the land grid. Visitors on other networks are not affected. Options: (a) build the water facts offline, like the land files (`tools/land/`), from OpenStreetMap's water and coastline data: no live API, no ban, no wait; (b) add a third public server to `OVERPASS_URLS`; (c) leave it. My pick: a, as its own planned task (a new build tool and a bigger data file).

10. **The tractor on the farm road** (your PLAN item). The fields are drawn inside the cached land, under the far trees and the city skyline. A moving tractor must be drawn in every frame, so: (a) split the cached land of the 5 field scenes and the joins in two around the road, and draw the tractor between them (one more picture copy per frame); (b) draw it on top of the cached land, where it can drive in front of a far tree or a building; (c) wait. My pick: a, planned with you, since it changes how 5 scenes cache. The same split would let the city windows go dark one by one at night (PLAN Next), which the cache stops now too.

11. **Low hills in a snowy winter** (PLAN Next). The hills of a flat or hilly place, like Ås (its hills reach about 19 of the 20 steps of the snow line), stay under the snow line, so they show a hazy blue-grey with a few light strokes while the ground is white. Options: (a) only low hills (a place whose mountains cannot reach the snow line) get white slopes with dark forest strokes; (b) every winter mountain gets white slopes with dark forest below the tree line, and plain snow only on the bare tops, as real slopes look when snow lies on the ground; (c) leave it. My pick: b, it is truer to life, but it changes the lower half of every winter mountain on the main page, so it waits for your eye.

12. **More landmarks**: I drew one (the Brandenburg Gate, task 11) and stopped, so you can judge the style before I draw more capitals. Later in the run I drew a second one, Hallgrímskirkja for Reykjavik (task 16, 28c48be), against this note: judge both, and revert 28c48be if it is not what you want. I draw no more until you answer.

13. **The code map in `CLAUDE.md`** does not name `src/ui/visitor-format.js` (task 13). Add to the `src/ui/` line: "the time and the units in the visitor's own style (`visitor-format.js`)". A rule file change, so it waits for your yes. My pick: yes, together with Needs you 2.

14. **The size of the landmarks**: `CLAUDE.md` says every part uses `metersToSteps` and has a row in `docs/sizes.md`, but no landmark does. They are drawn to be easy to know, not to scale: Hallgrímskirkja (75 m) is 52 fine pixels tall, Big Ben (96 m) 48. Options: (a) write the exception into `docs/sizes.md` ("landmarks are drawn to be known, not to scale"); (b) give the landmarks one scale. My pick: a, since only one landmark stands in a scene. Found by the code review of task 16.

15. **Type checks** (PLAN Next, your yes of 2026-12-11; ESLint is done): `// @ts-check` and `tsc --noEmit` need the `typescript` package, and no other repo of yours uses it, so a run may not add it. Options: (a) add `typescript` as a dev package, a `npm run typecheck` step in CI, and turn the checks on file by file, the small `src/core/` files first; (b) wait. My pick: a, in a session with you, so you see the first type errors it finds.

16. **Overhead wires in Japan** (PLAN Next). The skyline stands on the far shore, kilometres away, and power lines cannot be seen from that far, so wires there would go against "true to nature". Options: (a) wait until a city has a street in front (the PLAN item "A big city has a city in front too"), and put the poles and wires there; (b) draw them on the far skyline anyway, as a sign of Japan; (c) drop the item. My pick: a. Not built.

### What you see now

- G, or Globe in the View row, shows the Earth from space: real land, sea and big lakes, the day and night line for the shown time, city lights at night, a red dot on the place. Drag to turn it. The arrow keys still move the hour. (818521f, aed0116)
- A still join between two seasons draws faster: 24 to 17 ms a frame on a slow device, with the same pixels. (53d9b03)
- On a sunny day with clouds, the trees, the bench, the path, the people and the dog darken where a cloud shadow lies. (b9feacb, 6071e86)
- The northern lights fade in and out with the winter ground during a slide and the tour, and the birds follow the scene in view. (85dadfc)
- No change for the houses: the cabin overlaps no tree. (cc85d15)
- `npm run lint` (ESLint) runs locally and in CI. (004bb9c)
- Berlin shows the Brandenburg Gate on the far shore (task 11 commit).
- Reykjavik shows Hallgrímskirkja on the far shore (28c48be).
- A thunderstorm with hail shows white stones that bounce on the ground, a Hail button in the Sky row, and "Hail" under the clock (task 17 commit).
- In spring, Seoul and Washington D.C. get pink cherry trees, the Hardanger villages apple blossom, and Chinese cities white plum blossom (task 10 commit).
- Keyboard and screen reader fixes: the panel scrolls on a low screen, the focus ring shows in High Contrast, a picked city is read out at once, W or M keeps the focus on a shown part, Tab out of the search closes it, and the hour slider steps 1 minute (task 9 commit).
- GitHub runs the UI tests on every push, in a `ui` job, and the job fails at once when Chrome does not start (task 12 commits).
- In autumn, the squirrel climbs the small birch and comes down head first (task 14 commit).
- The World tab shows the date of the shown place, not of the visitor's own time zone (task 15 commit).
- A visitor whose browser is set to US English sees 3:45 PM, °F and mph (task 13 commit).
- A UI test or speed run no longer uses up the free climate quota of the PC, so the real page keeps its climate after a test run. The 2 live checks wait for another day (task 8).

- The Globe view has UI tests: G and the View row, a reload, a drag, the edit mode. G in the edit mode now turns the globe off too, so the scene stays after the edit mode (5a092d3, closing commit).

### Demo

To see the US style: in Chrome, Settings > Languages, move "English (United States)" to the top, or run `node tools/screenshots/take-screenshots.js after weather-line-us`.

Run `npm start` (or the VS Code task "Start Cellverse"), and open http://localhost:5173.

1. Press G. Drag the globe around, then press the Left and Right arrows to move the day and night line.
2. Open http://localhost:5173/?globe&hour=18: the city lights shine on the night side, and the dot sits on the place.
3. Open http://localhost:5173/?season=spring&hour=12&weather=cloudy and watch a cloud shadow drift over a tree and the people.
4. Open http://localhost:5173/?season=autumn&hour=22&weather=clear (the start place, Ås, is far enough north), then press 4 for winter: the northern lights fade in during the slide.
5. Search Reykjavik in the World tab (or Berlin): its landmark stands on the far shore, right of the lake.
6. Open http://localhost:5173/?season=summer&hour=15&weather=hail: small white stones fall and bounce on the sand, and the line under the clock says "Hail".

### Decisions I made

- Task 17 (hail, cbffe8e): hail is a thunderstorm with hail, as Open-Meteo gives it, so it has thunder and rain, and the people and birds stay away. From the code review, it is offered only where the warmest month is 15 °C or more (Oslo and Sydney yes, Tromsø and Svalbard no), since hail comes from warm-season storms. The pick checks only the place, not the season, like every weather kind. The line under the clock says "Hail", short enough for a phone. The stones bounce on the front ground only, never on the water. Each stone is 1 fine pixel (about 6 cm at the front, the size of big hail) and bounces 25 cm (`docs/sizes.md`). Codes 96 (slight) and 99 (heavy hail) look the same, as all rain codes share one rain.
- Task 13, from the review: Korean, Taiwanese, Arabic and Hindi browsers also get "AM" and "PM" in English, since the page is in English. The marks under the hour slider stay 00, 06, 12, 18, 24. The Bahamas and Belize get °C (they use both scales).

- In the Globe view the arrow keys move the hour, and a drag turns the globe. The place shows 35 degrees above the middle, so the clock does not cover its dot. (818521f)
- The world map is a 156 KB PNG made from the land files by `tools/globe/build-world-map.py`, so the page asks no outside service.
- Code review fixes (35418f3): the globe tilt stops at a pole, a second finger does not turn the globe, the edit mode always shows the scene (and the label and View buttons say so), the tools wait for the world map with a promise, and the "globe dusk" speed case now measures the real redraw: 16 ms a frame on a 4x slower processor at a fast day.
- `/simplify` changes (6071e86): `getCachedCanvas` now follows a part that moved, the shade caches are named after the scene, one PNG reader (`core/grey-png.js`) and one cover-scale function.
- The UI tests and the speed tool block the Open-Meteo archive and Overpass (`newTestPage` in `tools/test-browser.js`), so they show the calendar season and the land grid, as the page does offline. The screenshot tool did that already. (task 8 commits)
- Task 10: Korea gets the cherry, not the plum (the plan named both; one look per place, and the cherry is Korea's best-known spring sight). A name key catches every place with that name: "NO/Lofthus" also catches Lofthus in Oslo, "NO/Ulvik" another Ulvik in Vestland, and "NO/Odda" an Odda in Rogaland.
- Task 11: the Brandenburg Gate is my own drawing from what the gate looks like, in the style of the other landmarks. Revert the task 11 commits to take it out, or tell me what to change in the picture.
- Task 13: the UK gets mph with °C, as the UK uses mph. The list of °F places is the US, its territories, Palau, Micronesia, the Marshall Islands and the Cayman Islands (Wikipedia, "Fahrenheit"). The date in the panel stays "Wed 18 Nov" for everyone: the plan named only the time and the units. "PM" is as big as the digits. The test tools use `en-IE` (24 hours, °C, km/h), so the old screenshots stay the same.
- ESLint uses the same 3 packages as pull-the-lever: `eslint`, `@eslint/js` and `globals`. (004bb9c)

### Skipped and not checked

- Task 17, from the code review, not done: the weather pick checks the place, not the season, for every kind, because one weather covers all 4 seasons of the world at once; a storm (thunder) is still offered wherever a month thaws, Svalbard too (older than hail).
- Task 16, from `/simplify`, not done: one helper for the shaded blocks that `reykjavik()`, `atakule()` and `berlin()` all write by hand (a change to 3 pictures). Not checked: whether the real clock of Hallgrímskirkja sits above or below the bell openings.
- Tasks 12 to 15: the simplify pass was done by me on the changed code (about 250 lines), not by 4 agents; 2 fresh agents ran the code review.
- Task 7: the simplify pass was done by me on the one new test block (about 80 lines), not by 4 agents. The label and View row checks read the state, not the drawing: only the drag test looks at the canvas. Not checked: the `globe-shown` class (the finger rule for the globe) stays on in the edit mode.

- Skipped: the plan items marked "plan first", the climate grid (waits for the CDS account), and your own checks.
- Not built: shade on the 2 trees in each join and on the hare, fox and squirrel. They are not models. In `PLAN.md`.
- From the code review, not fixed: the shade is laid over each model after the whole scene, so a part drawn later in front of it (the hare in front of the cabin, a tree in front of a tree) gets its faint shade too. The fix is to shade each model in its draw order, a bigger change to how a scene caches its models. In `PLAN.md`.
- From the code review, not fixed: an edge tree with see-through parts in a shadow may show a faint seam at head height (shaded once above, twice below). No edge tree has see-through parts now.
- From the code review, older than this branch: a browser that adds noise to canvas reads (Brave) could misread the land files and the world map. Not checked.
- Not built: the sky colors still jump with the date during a slide (in `PLAN.md`).
- Skipped from `/simplify`: cloud shadows worked out once per person (small).
- Not checked by a screenshot: an edge tree in a cloud shadow in front of the people (no case has one). The code is the same shade pass, run again in that strip.
- Task 8: the 2 live checks (the Overpass box question, the climate of searched cities) did not run: Open-Meteo used up its daily limit, overpass-api.de has banned this network (Needs you 9), and the mirror's database was down. Both stay open in `PLAN.md`. Chrome logs "Failed to load resource" for each blocked request in the UI tests; no test reads the console, so nothing fails.
- Task 9, not fixed: the hour slider updates its spoken time 5 times a second, so at a fast day a screen reader on the slider may read each new minute (a fix needs a choice: stop it while the slider has the focus, or speak less often). Not checked: a real screen reader, Firefox and Safari, touch, the edit mode.
- From the task 10 review, older than this branch: `?city=Washington` (and maybe the start place in D.C.) picks Washington, Utah, because `findCities` puts the biggest exact name match first, and D.C. is named "Washington D.C.". So it gets no cherry trees and the wrong city. A searched and picked "Washington D.C." works. Not fixed: a change to the city ranking is outside the task.
- From the task 14 review, not fixed: a visitor who drags or deletes the small birch in the edit mode sees the squirrel climb the old spot (only in that browser; the code notes say so). A fix would pass the birch's place from `autumn.js` to the squirrel; small gain for now. The tour UI test now fails with a timeout, without the status text it read.
- Not built from PLAN Next: the tractor (Needs you 10), the type checks (Needs you 15), the winter hills (Needs you 11), the Japan wires (Needs you 16), more landmarks (Needs you 12), and more or fewer people by place (it needs more people than the 8 there are, part of "many different people").
- From the task 12 review, not fixed: each test page still asks the live weather forecast (about 42 calls a push); the job uses the Chrome of the `ubuntu-latest` image, so a new image without Chrome fails it; a failing UI test saves no screenshot in CI. None failed in the 2 runs so far.
- No stash.

### Ideas

- Globe: desert and steppe colors from the offline climate grid, snow cover in winter, and clouds from the weather. Waits for the climate grid (your CDS account).
