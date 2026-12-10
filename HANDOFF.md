# Handoff: afk run on Cellverse

Review this branch before new work here. After the merge, remove this file and the "review the `afk` branch" line in `PLAN.md`.

Run: desktop, started 2026-12-10 21:52, running

## Now

Task 5: `/simplify` done (commits daa7224, b73594a, 691c9bb, 8657f88, 6d9c01f, 6d2d39a, 178a9bf): stale comments, reuse of shared helpers, one `isFairWeather`, one `drawMeadowDetails`, one `getPieceSky`. Checks: `npm run build`, `npm test` (271), `npm run test:ui` (31), screenshots `final` vs `simplify` 0 different. Next: a fresh `/code-review` on `main...afk`.

## Tasks

1. [x] The review fixes made in the chat before the run, with tests that failed first (commit 3134511, together with task 2: they share camera.js and demo.js).
2. [x] UI fixes by an agent: city search Enter (1), `?season=` date (4), tour status line (5), place name outline (10), panel grey (11), reduced motion incl. lightning (12), long place names (13), canvas label (14), sliders, tabs and Keys button (15), tab hover, 60 fps while the day runs fast (commit 3134511).
3. [x] Docs fixes by an agent, checked: plan reshape (22), README for a hiring reader (23), README errors (24), Node version (16), license decision (27), devlog and quotes (29).
4. [x] Layout and code shape (17-21) with `/tidy-github cellverse` part C: one commit per item.
   1. [x] Dead code and exact copies: `isCapital`, the `withSeededRandom` wrappers, one `makeGrassTuftModel` and `makeLeafyTreeModel`, exports no other file uses.
   2. [x] One ground drawer: `drawMeadowGround` in `grass.js`.
   3. [x] One shore line: `SHORE_Y` in `canvas.js`.
   4. [x] One picture drawer: `drawColorPicture` in `shapes.js`.
   5. [x] `core/storage.js`: saved JSON and flags.
   6. [x] `core/place-cache.js`: one answer cache for climate and OSM water.
   7. [x] `src/place/`: climate, land, OSM water, geocoding.
   8. [x] `place/place.js`: the place state out of `sun.js`. The place half of `city-search.js` stays: `showHome` mixes the place state and UI steps, so a split needs a logic change.
   9. [x] `world/scenes.js`: the scene list out of `season.js`.
   10. [x] One `getPlaceSunTimes` in `sun.js`, the season tests in `season.test.js`. The season dates stay in `sun.js`: in `season.js` they made a load loop (fixed in item 11).
   11. [x] Water in `drawing/water.js`, `landscape.js` to `mountains.js`.
   12. [x] Split `sky.js`: sky colors, stars, clouds, birds.
   13. [x] Split `animals.js`: water animals, insects, land animals.
   14. [x] Split `summer.js` into `seasons/summer/`.
   15. [x] Split `people.js`: `life/walkers.js`.
   16. [x] Split `weather.js`: the widget and the weather in the scene.
   17. [x] Split `camera.js`: `world/world-view.js`.
   18. [x] Join trees: `world/join-trees.js`.
   19. [x] Split the panel: `ui/panel/`.
   20. [x] Split `edit.js`: `ui/edit/`.
5. [ ] Close: `/simplify`, all checks, a fresh `/code-review`, the report.
