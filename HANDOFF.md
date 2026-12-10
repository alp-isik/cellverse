# Handoff: afk run on Cellverse

Review this branch before new work here. After the merge, remove this file and the "review the `afk` branch" line in `PLAN.md`.

Run: desktop, started 2026-12-10 21:52, closed

## Now

Nothing: the run is closed. Next: Alp reviews the report below, then the merge.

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
5. [x] Close: `/simplify` (daa7224 to 178a9bf), a fresh `/code-review` (no real bug; 2 small fixes below), all checks.
6. [x] Code review fixes: the park fills up one group an hour in the morning; a reduced-motion tour draws at 30 fps.

## Report

Checks at the end: `npm run build` OK, `npm test` 273 pass, `npm run test:ui` 31 pass, screenshots 196 the same as before the layout moves (the review fixes changed the look on purpose, see devlog 51), speed the same.

### Needs you

1. **CLAUDE.md wording** (rule text, so your yes). My pick: yes to all.
   - "Opening the page": drop Live Server. It does not work: the land files give 404, so every place is sea.
   - "No other Real or Now button": write "No other Now button". Real in the day row is a speed, not a jump back.
   - "Weather is separate from the season": add that the weather pick offers only weather that happens in that season (the "Weather that fits the season" plan item).
   - The size table is in `docs/sizes.md`, not in the plan.
   - "Make a new random tree inside `withSeededRandom`": stale. The tree makers seed themselves now. Remove it.
   - "`world/layout.js` loads early": it imports `trees.js`, so it is not a first file. Say that a new import in it can cause "before initialization".
2. **Panel text at 16 px** (`--panel-font-size: 1rem`, for zoom and reading). It may look big on the laptop. My pick: keep it, and you check it on the laptop.
3. **Renames** (the "Alp's call: renames" line in the plan). The files are renamed already. Left: the ids `#demo-panel`, `tab-look`, `look-rows` and the storage keys. My pick: rename the ids (the UI tests cover them), keep the storage keys (a rename must move the saved values, or settings reset).
4. **`tools/resize-chrome-max-detail.ps1`** and its VS Code task do the same as the `/resize-chrome` skill. My pick: keep them, they work without a chat.
5. **Merge** `afk` into `main` after your yes. The first push to `main` runs the deploy with the new per-job rights: I check that it passes.

### What you see now

- The review fixes and the UI fixes: devlog 51 (3134511).
- The plan, README and devlog are reshaped (31e0725).
- Nothing looks different from the 20 layout moves and `/simplify`: the code has one job per file (200ba97 to 178a9bf, devlog 52).
- In the morning the park fills up one group an hour: 1 at 5, 2 at 6, 3 at 7, all 4 at 8. A reduced-motion tour draws 30 frames a second.

### Demo

Run `npm start` and open http://localhost:5173. Then:

- `?season=autumn&hour=12`: the cloud shadows lie behind the trees.
- `?hour=21.5`: 2 groups walk, the kid is home.
- Hover the World and Mode tabs: the other tab turns a bit lighter, not see-through.
- Press T: the tour status line. Open the Keys button.
- Reduced motion on in Windows (Settings, Accessibility, Visual effects, Animation effects off): the tour jumps.

### Decisions I made

- The review fixes and the UI fixes are one commit (3134511): they change the same files.
- The comments that name you stay: they hold your wishes.
- `harbour.js` keeps `starBrightness > 0.5` (`isNight` uses `>= 0.5`): the same check would change the harbour lights at one moment of dusk.
- All 4 groups walk from 8, not 7, so the morning goes up one an hour like the evening goes down.

### Skipped and not checked

- The place half of `city-search.js` stays: `showHome` mixes the place state and UI steps, so a split needs a logic change.
- The season dates stay in `sun.js`: in `season.js` they made a load loop.
- `ui/edit.js` and `ui/edit/` import each other. It works because only `edit.js` is imported from outside. A future import of `saved-edits.js` first would crash with "before initialization".
- `look.js` and `ui/edit/saved-edits.js` read the browser storage directly, not through `core/storage.js`.
- The land grid has 5 km cells. A big city 10 to 15 km inland, where the grid says 6 to 10 km, can get a sea scene. No real city found that hits it.
- Small speed costs, not measured: the weather widget redraws its text each second, `getSunDate` runs twice in the World tab, `prefersLessMotion` asks the browser each frame.
- Some older files fail `prettier --check`. They are not reformatted, to keep the diffs small.
- The deploy rights are checked only on the next push to `main`.
- No stash.
